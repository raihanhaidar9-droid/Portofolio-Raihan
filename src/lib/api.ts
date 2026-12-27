import { supabase, SUPABASE_URL, SUPABASE_KEY } from './supabase'
import { MAX_MEDIA_BYTES, extOf, mimeOf, validateFile } from './filetypes'
import type { FileRow, Folder, SiteData } from '../types'

export function fail(error: { message: string; code?: string } | null) {
  if (!error) return
  if (error.code === '23505') throw new Error('Nama tersebut sudah digunakan')
  throw new Error(error.message)
}

// PostgREST membatasi jumlah baris per request, jadi ambil per halaman
async function all<T>(table: string, order: string, ascending = true): Promise<T[]> {
  const rows: T[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from(table).select('*').order(order, { ascending }).order('id').range(from, from + 999)
    fail(error)
    rows.push(...(data as T[]))
    if (data!.length < 1000) return rows
  }
}

export async function loadAll(): Promise<SiteData> {
  const [profiles, settings, categories, folders, projects, files, showcase, skills, experiences, education] = await Promise.all([
    all('profiles', 'full_name'), all('site_settings', 'id'), all('project_categories', 'sort_order'), all('folders', 'name'),
    all('projects', 'created_at', false), all('files', 'uploaded_at', false), all('showcase_items', 'sort_order'),
    all('skills', 'sort_order'), all('experiences', 'sort_order'), all('education', 'sort_order'),
  ])
  return { profile: profiles[0] ?? null, settings: settings[0] ?? null, categories, folders, projects, files, showcase, skills, experiences, education } as SiteData
}

export async function insert<T = any>(table: string, row: object): Promise<T> {
  const { data, error } = await supabase.from(table).insert(row).select().single(); fail(error); return data as T
}
export async function update(table: string, id: string | number, patch: object) {
  const { data, error } = await supabase.from(table).update(patch).eq('id', id).select('id'); fail(error)
  if (!data?.length) throw new Error('Perubahan ditolak: sesi admin tidak valid atau data sudah dihapus')
}
export async function remove(table: string, id: string) {
  const { data, error } = await supabase.from(table).delete().eq('id', id).select('id'); fail(error)
  if (!data?.length) throw new Error('Gagal menghapus: sesi admin tidak valid atau data sudah dihapus')
}

/** Upload dengan progress (XHR ke Storage REST API). */
async function xhrUpload(bucket: string, path: string, file: Blob, type: string, onProgress?: (p: number) => void) {
  const { data } = await supabase.auth.getSession()
  if (!data.session) throw new Error('Sesi berakhir, silakan login lagi')
  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${SUPABASE_URL}/storage/v1/object/${bucket}/${path}`)
    xhr.setRequestHeader('Authorization', `Bearer ${data.session!.access_token}`)
    xhr.setRequestHeader('apikey', SUPABASE_KEY!)
    xhr.setRequestHeader('Content-Type', type)
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total)
    xhr.onload = () => {
      if (xhr.status < 300) return resolve()
      let msg = `Upload gagal (${xhr.status})`
      try { msg = JSON.parse(xhr.responseText).message ?? msg } catch { /* bukan JSON */ }
      reject(new Error(msg))
    }
    xhr.onerror = () => reject(new Error('Koneksi terputus saat upload'))
    xhr.send(file)
  })
}

export async function uploadFile(file: File, target: { folder_id: string | null; project_id?: string | null }, onProgress?: (p: number) => void) {
  const problem = validateFile(file)
  if (problem) throw new Error(problem)
  const ext = extOf(file.name)
  const path = `${crypto.randomUUID()}.${ext}`
  await xhrUpload('project-files', path, file, mimeOf(ext), onProgress)
  try {
    return await insert<FileRow>('files', { ...target, file_name: file.name, file_type: ext, mime_type: mimeOf(ext), file_size: file.size, storage_path: path })
  } catch (e) {
    await supabase.storage.from('project-files').remove([path]) // jangan tinggalkan file yatim
    throw e
  }
}

/** Gambar publik (avatar, thumbnail, cover). Gambar besar diperkecil ke WebP. */
export async function uploadMedia(file: File, onProgress?: (p: number) => void) {
  let blob: Blob = file
  let ext = extOf(file.name)
  if (!['png', 'jpg', 'jpeg', 'webp', 'gif', 'mp4'].includes(ext)) throw new Error('Gunakan PNG, JPG, WEBP, GIF, atau MP4')
  if (['png', 'jpg', 'jpeg', 'webp'].includes(ext)) {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bmp.width * scale); canvas.height = Math.round(bmp.height * scale)
    canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height)
    const out = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/webp', 0.85))
    if (out && out.type === 'image/webp') { blob = out; ext = 'webp' }
  }
  if (blob.size > MAX_MEDIA_BYTES) throw new Error('Gambar/preview maksimal 5 MB')
  const path = `${crypto.randomUUID()}.${ext}`
  await xhrUpload('public-media', path, blob, mimeOf(ext), onProgress)
  return supabase.storage.from('public-media').getPublicUrl(path).data.publicUrl
}

/** Hapus objek media publik lama (abaikan kegagalan: hanya pembersihan). */
export async function removeMedia(urls: (string | null | undefined)[]) {
  const paths = urls.flatMap((u) => (u?.includes('/public-media/') ? [u.split('/public-media/')[1]] : []))
  if (paths.length) await supabase.storage.from('public-media').remove(paths)
}

export async function signedUrl(f: FileRow, download = false) {
  const { data, error } = await supabase.storage.from('project-files').createSignedUrl(f.storage_path, 3600, download ? { download: f.file_name } : undefined)
  fail(error)
  return data!.signedUrl
}
export async function downloadFile(f: FileRow) {
  const a = document.createElement('a'); a.href = await signedUrl(f, true); a.click()
}

export async function deleteFiles(files: FileRow[]) {
  if (!files.length) return
  for (let i = 0; i < files.length; i += 100) {
    const chunk = files.slice(i, i + 100)
    const { error } = await supabase.from('files').delete().in('id', chunk.map((f) => f.id)); fail(error)
    const res = await supabase.storage.from('project-files').remove(chunk.map((f) => f.storage_path)); fail(res.error)
  }
}

export function subtree(folders: Folder[], id: string): Set<string> {
  const ids = new Set([id])
  for (let grew = true; grew; ) {
    grew = false
    for (const f of folders) if (f.parent_folder_id && ids.has(f.parent_folder_id) && !ids.has(f.id)) { ids.add(f.id); grew = true }
  }
  return ids
}
export function pathOf(folders: Folder[], id: string | null): Folder[] {
  const out: Folder[] = []
  const seen = new Set<string>()
  while (id && !seen.has(id)) {
    seen.add(id)
    const f = folders.find((x) => x.id === id)
    if (!f) break
    out.unshift(f); id = f.parent_folder_id
  }
  return out
}
export async function deleteFolder(data: SiteData, id: string) {
  const ids = subtree(data.folders, id)
  // ambil daftar terbaru dari server agar tidak ada objek storage yang tertinggal
  const fresh = await loadAll()
  await deleteFiles(fresh.files.filter((f) => f.folder_id && subtree(fresh.folders, id).has(f.folder_id)))
  if (ids.size) await remove('folders', id)
}
