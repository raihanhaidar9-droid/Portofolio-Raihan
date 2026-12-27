import { useApp } from './useApp'
import { useDialog } from '../components/common/ui'
import { insert, update, remove, deleteFiles, deleteFolder, subtree, removeMedia } from '../lib/api'
import { extOf } from '../lib/filetypes'
import type { FileRow, Folder, Project } from '../types'

export type Target = { project_id: string } | { file_id: string } | { folder_id: string }

export function useActions() {
  const { data, run, toast } = useApp()
  const ask = useDialog()

  const showcaseOf = (t: Target) => data.showcase.find((s) => Object.entries(t).every(([k, v]) => s[k as keyof typeof s] === v))
  const addShowcase = (t: Target) => insert('showcase_items', { ...t, sort_order: Math.max(0, ...data.showcase.map((s) => s.sort_order)) + 1 })

  return {
    showcaseOf, addShowcase,
    async toggleShowcase(t: Target) {
      const existing = showcaseOf(t)
      if (existing) return run(() => remove('showcase_items', existing.id), 'Dihapus dari Dashboard')
      if ('folder_id' in t && !(await ask({ title: 'Pamerkan folder?', message: 'Semua file di folder ini dan subfoldernya, termasuk yang diunggah nanti, akan bisa dilihat dan diunduh publik.', confirm: 'Pamerkan' }))) return false
      return run(() => addShowcase(t), 'Ditampilkan di Dashboard (terlihat publik)')
    },
    async createFolder(parent: string | null) {
      const name = await ask({ title: 'Folder baru', message: 'Nama folder', input: '' })
      if (name) await run(() => insert('folders', { name, parent_folder_id: parent }), 'Folder dibuat')
    },
    async renameFolder(f: Folder) {
      const name = await ask({ title: 'Ganti nama folder', message: 'Nama baru', input: f.name })
      if (name) await run(() => update('folders', f.id, { name }), 'Nama folder diubah')
    },
    async removeFolder(f: Folder) {
      const ids = subtree(data.folders, f.id)
      const count = data.files.filter((x) => x.folder_id && ids.has(x.folder_id)).length
      if (!(await ask({ title: 'Hapus folder?', message: `"${f.name}", ${ids.size - 1} subfolder, dan ${count} file di dalamnya akan dihapus permanen. Proyek tidak ikut terhapus.`, confirm: 'Hapus' }))) return false
      return run(() => deleteFolder(data, f.id), 'Folder dihapus')
    },
    async renameFile(f: FileRow) {
      let name = await ask({ title: 'Ganti nama file', message: `Nama baru (ekstensi .${f.file_type} dipertahankan)`, input: f.file_name })
      if (!name) return
      if (extOf(name) !== f.file_type) name = `${name}.${f.file_type}`
      await run(() => update('files', f.id, { file_name: name }), 'Nama file diubah')
    },
    async removeFile(f: FileRow) {
      if (!(await ask({ title: 'Hapus file?', message: `"${f.file_name}" akan dihapus permanen.`, confirm: 'Hapus' }))) return
      await run(() => deleteFiles([f]), 'File dihapus')
    },
    async removeProject(p: Project) {
      if (!(await ask({ title: 'Hapus proyek?', message: `"${p.title}" akan dihapus. File yang terlampir tetap ada di File Manager.`, confirm: 'Hapus' }))) return
      await run(async () => { await remove('projects', p.id); await removeMedia([p.thumbnail_url, p.cover_url, p.preview_url]) }, 'Proyek dihapus')
    },
    async move(kind: 'file' | 'folder' | 'project', id: string, folder: string | null) {
      if (kind === 'folder' && folder && subtree(data.folders, id).has(folder)) return toast('Tidak bisa memindahkan folder ke dalam dirinya sendiri', true)
      const table = { file: 'files', folder: 'folders', project: 'projects' }[kind]
      await run(() => update(table, id, kind === 'folder' ? { parent_folder_id: folder } : { folder_id: folder }), 'Dipindahkan')
    },
  }
}
