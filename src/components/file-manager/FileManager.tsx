import { useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Folder, FolderPlus, Upload, LayoutGrid, List, FolderTree as TreeIcon, FileText, FileCode, FileImage, FileVideo, FileAudio, FileArchive, Box, Briefcase, Eye, Star } from 'lucide-react'
import { useApp } from '../../hooks/useApp'
import { useActions } from '../../hooks/useActions'
import { downloadFile, pathOf, subtree, update } from '../../lib/api'
import { ALLOWED, MAX_FILE_BYTES, formatBytes, formatDate, kindOf, previewable } from '../../lib/filetypes'
import { Breadcrumb, Empty, Modal } from '../common/ui'
import { FilePreview } from '../preview/FilePreview'
import { categoryName } from '../projects/ProjectCard'
import { FolderTree } from './FolderTree'
import { FolderSelect } from './FolderSelect'
import { ItemMenu, type Action } from './ItemMenu'
import { useUploader } from './useUploader'
import { dragProps, dropProps, type Dragged } from './dnd'
import type { FileRow } from '../../types'

const ICONS: Record<string, typeof FileText> = { image: FileImage, video: FileVideo, audio: FileAudio, code: FileCode, zip: FileArchive, rar: FileArchive, blend: Box }
type Entry = { kind: 'folder' | 'project' | 'file'; id: string; name: string; date: string; size: number; meta: string; icon: typeof FileText; shown: boolean; open: () => void; actions: Action[] }

const stored = (k: string, d: string) => { try { return localStorage.getItem(k) ?? d } catch { return d } }

export function FileManager({ base, canEdit }: { base: string; canEdit: boolean }) {
  const { data, run } = useApp()
  const act = useActions()
  const nav = useNavigate()
  const { folderId } = useParams()
  const current = folderId ?? null
  const [view, setView] = useState(() => stored('fm-view', 'grid'))
  const [scope, setScope] = useState<'folder' | 'recent' | 'opened'>('folder')
  const [q, setQ] = useState(''), [cat, setCat] = useState(''), [year, setYear] = useState(''), [sort, setSort] = useState('name')
  const [limit, setLimit] = useState(48)
  const [preview, setPreview] = useState<FileRow | null>(null)
  const [moving, setMoving] = useState<(Dragged & { name: string }) | null>(null)
  const [dest, setDest] = useState<string | null>(null)
  const [showOnUpload, setShowOnUpload] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const { upload, panel } = useUploader()

  const open = (id: string | null) => { setScope('folder'); setQ(''); setLimit(48); nav(id ? `${base}/${id}` : base) }
  const changeView = (v: string) => { setView(v); try { localStorage.setItem('fm-view', v) } catch { /* abaikan */ } }
  const startMove = (kind: Dragged['kind'], id: string, name: string, from: string | null) => { setDest(from); setMoving({ kind, id, name }) }
  const send = (files: File[]) => upload(files, { folder_id: current }, showOnUpload)

  if (current && !data.folders.some((f) => f.id === current)) return <Empty title="Folder tidak ditemukan"><button className="btn" onClick={() => open(null)}>Ke My Projects</button></Empty>

  const fileYear = (f: FileRow) => data.projects.find((p) => p.id === f.project_id)?.project_year ?? new Date(f.uploaded_at).getFullYear()
  const years = [...new Set([...data.projects.flatMap((p) => (p.project_year ? [p.project_year] : [])), ...data.files.map(fileYear)])].sort((a, b) => b - a)
  const searching = Boolean(q || cat || year)
  // pencarian/filter mencakup seluruh subfolder dari folder aktif
  const inScope = current ? subtree(data.folders, current) : null
  const here = (parent: string | null) => scope !== 'folder' || (searching ? !inScope || (parent !== null && inScope.has(parent)) : parent === current)
  const match = (name: string) => name.toLowerCase().includes(q.toLowerCase())
  const mark = (on: boolean) => (on ? 'Hapus dari Dashboard' : 'Show on Dashboard')

  const folders: Entry[] = scope !== 'folder' || cat || year ? [] : data.folders.filter((f) => here(f.parent_folder_id) && match(f.name) && f.id !== current).map((f) => {
    const ids = subtree(data.folders, f.id)
    const inside = data.files.filter((x) => x.folder_id && ids.has(x.folder_id))
    const shown = !!act.showcaseOf({ folder_id: f.id })
    return { kind: 'folder', id: f.id, name: f.name, date: f.created_at, size: inside.reduce((s, x) => s + x.file_size, 0), meta: `${inside.length} file`, icon: Folder, shown, open: () => open(f.id),
      actions: [{ label: 'Buka', onClick: () => open(f.id) }, ...(canEdit ? [
        { label: 'Rename', onClick: () => void act.renameFolder(f) },
        { label: 'Pindahkan…', onClick: () => startMove('folder', f.id, f.name, f.parent_folder_id) },
        { label: mark(shown), onClick: () => void act.toggleShowcase({ folder_id: f.id }) },
        { label: 'Hapus folder', danger: true, onClick: () => void act.removeFolder(f) }] : [])] }
  })

  const projects: Entry[] = scope !== 'folder' ? [] : data.projects
    .filter((p) => here(p.folder_id) && match(p.title) && (!cat || p.category === cat) && (!year || String(p.project_year) === year) && (canEdit || !p.is_draft))
    .map((p) => {
      const shown = !!act.showcaseOf({ project_id: p.id })
      const go = () => nav(`/projects/${p.id}`)
      return { kind: 'project', id: p.id, name: p.title, date: p.project_date ?? p.created_at, size: data.files.filter((f) => f.project_id === p.id).reduce((s, f) => s + f.file_size, 0), meta: `Proyek · ${categoryName(data.categories, p.category)}`, icon: Briefcase, shown, open: go,
        actions: [{ label: 'Buka proyek', onClick: go }, ...(canEdit ? [
          { label: 'Edit proyek', onClick: () => nav(`/admin/projects?edit=${p.id}`) },
          { label: 'Pindahkan…', onClick: () => startMove('project', p.id, p.title, p.folder_id) },
          { label: mark(shown), onClick: () => void act.toggleShowcase({ project_id: p.id }) },
          { label: 'Hapus proyek', danger: true, onClick: () => void act.removeProject(p) }] : [])] }
    })

  let opened: string[] = []
  try { opened = JSON.parse(stored('recent-opened', '[]')) } catch { /* abaikan */ }
  const source = scope === 'recent' ? data.files.slice(0, 20) : scope === 'opened' ? opened.flatMap((id) => data.files.filter((f) => f.id === id)) : data.files.filter((f) => here(f.folder_id))
  const fileRows = source.filter((f) => match(f.file_name) && (!cat || data.projects.find((p) => p.id === f.project_id)?.category === cat) && (!year || String(fileYear(f)) === year))
  const files: Entry[] = fileRows.map((f) => ({
    kind: 'file', id: f.id, name: f.file_name, date: f.uploaded_at, size: f.file_size, icon: ICONS[kindOf(f.file_type)] ?? FileText, shown: f.is_showcase, open: () => setPreview(f),
    meta: `.${f.file_type} · ${formatBytes(f.file_size)} · ${previewable(f.file_type) ? 'preview' : 'unduh saja'}${canEdit && f.is_public ? ' · publik' : ''}${searching || scope !== 'folder' ? ` · ${pathOf(data.folders, f.folder_id).map((x) => x.name).join('/') || 'root'}` : ''}`,
    actions: [{ label: 'Buka', onClick: () => setPreview(f) }, { label: 'Download', onClick: () => void run(() => downloadFile(f)) }, ...(canEdit ? [
      { label: 'Rename', onClick: () => void act.renameFile(f) },
      { label: 'Pindahkan…', onClick: () => startMove('file', f.id, f.file_name, f.folder_id) },
      { label: f.is_public ? 'Jadikan privat' : 'Jadikan publik', onClick: () => void run(() => update('files', f.id, { is_public: !f.is_public }), 'Akses diperbarui') },
      { label: mark(f.is_showcase), onClick: () => void act.toggleShowcase({ file_id: f.id }) },
      { label: 'Hapus file', danger: true, onClick: () => void act.removeFile(f) }] : [])],
  }))

  const sorter = (a: Entry, b: Entry) => sort === 'name' ? a.name.localeCompare(b.name, undefined, { numeric: true }) : sort === 'date' ? b.date.localeCompare(a.date) : b.size - a.size
  const ordered = scope === 'folder' ? [...folders.sort(sorter), ...projects.sort(sorter), ...files.sort(sorter)] : files
  const grid = view === 'grid'

  return (
    <div className={view === 'tree' ? 'grid gap-4 md:grid-cols-[16rem_1fr]' : ''}>
      {view === 'tree' && <div className="panel max-h-[70dvh] overflow-auto p-2"><FolderTree current={current} onOpen={open} canEdit={canEdit} /></div>}
      <div className="min-w-0 rounded-3xl data-[over=true]:outline-2 data-[over=true]:outline-dashed data-[over=true]:outline-electric" {...dropProps(canEdit, (d) => act.move(d.kind, d.id, current), send)}>
        <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'My Projects', to: base }, ...pathOf(data.folders, current).map((f) => ({ label: f.name, to: `${base}/${f.id}` }))]} />
        {canEdit && current && <button className="btn mb-3 data-[over=true]:!border-electric" onClick={() => open(data.folders.find((f) => f.id === current)!.parent_folder_id)}
          {...dropProps(true, (d) => act.move(d.kind, d.id, data.folders.find((f) => f.id === current)!.parent_folder_id))}>↑ Folder induk</button>}
        <div className="mb-3 flex flex-wrap gap-2">
          {canEdit && <>
            <button className="btn" onClick={() => act.createFolder(current)}><FolderPlus size={16} />{current ? 'Create Subfolder' : 'Create New Folder'}</button>
            <button className="btn btn-primary" onClick={() => input.current?.click()}><Upload size={16} />Upload File</button>
            <input ref={input} type="file" multiple hidden accept={ALLOWED.map((e) => `.${e}`).join(',')} onChange={(e) => { send(Array.from(e.target.files ?? [])); e.target.value = '' }} />
            <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={showOnUpload} onChange={(e) => setShowOnUpload(e.target.checked)} />Show on Dashboard</label>
          </>}
          <div className="ml-auto flex">
            {([['grid', LayoutGrid, 'Grid View'], ['list', List, 'List View'], ['tree', TreeIcon, 'Folder View']] as const).map(([v, Icon, label]) => <button key={v} className={`icon-btn ${view === v ? 'bg-electric/25' : ''}`} onClick={() => changeView(v)} aria-label={label} aria-pressed={view === v} title={label}><Icon size={18} /></button>)}
          </div>
        </div>
        {canEdit && <p className="mb-3 text-xs text-mute">Seret file dari komputer ke sini untuk upload (maks. {formatBytes(MAX_FILE_BYTES)} per file), atau seret item ke folder untuk memindahkan. Di layar sentuh gunakan menu ⋯.</p>}
        <div className="mb-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          <input className="field" type="search" placeholder="Cari file, folder, proyek" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari" />
          <select className="field" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Filter kategori"><option value="">Semua kategori</option>{data.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <select className="field" value={year} onChange={(e) => setYear(e.target.value)} aria-label="Filter tahun"><option value="">Semua tahun</option>{years.map((y) => <option key={y}>{y}</option>)}</select>
          <select className="field" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Urutkan"><option value="name">Sort by Name</option><option value="date">Sort by Date</option><option value="size">Sort by File Size</option></select>
        </div>
        <div className="mb-4 flex flex-wrap gap-2">
          {([['folder', 'Semua'], ['recent', 'Recent Uploads'], ['opened', 'Recently Opened']] as const).map(([k, l]) => <button key={k} className={`btn ${scope === k ? 'btn-primary' : ''}`} onClick={() => setScope(k)}>{l}</button>)}
        </div>
        {panel}
        {!ordered.length ? <Empty title={searching ? 'Tidak ada hasil' : 'Belum ada isi'} hint={canEdit ? 'Buat folder atau upload file.' : 'Belum ada materi publik di sini.'} /> : (
          <AnimatePresence mode="wait">
            <motion.div key={`${current}-${scope}-${view}`} initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}
              className={grid ? 'grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-4' : 'panel divide-y divide-line'}>
              <AnimatePresence>
                {ordered.slice(0, limit).map((e) => (
                  <motion.div layout key={e.id} exit={{ opacity: 0, scale: 0.8 }} className="min-w-0">
                    <div className={`group flex min-w-0 rounded-2xl data-[over=true]:outline-2 data-[over=true]:outline-electric ${grid ? 'panel h-full flex-col p-3' : 'items-center gap-2 px-3 py-1'}`}
                      {...dragProps(canEdit, { kind: e.kind, id: e.id })} {...(e.kind === 'folder' ? dropProps(canEdit, (d) => act.move(d.kind, d.id, e.id), (f) => upload(f, { folder_id: e.id }, showOnUpload)) : {})}>
                      <div className={grid ? 'flex items-start justify-between' : 'contents'}>
                        <e.icon size={grid ? 36 : 20} className={`shrink-0 transition-transform group-hover:-translate-y-0.5 ${e.kind === 'folder' ? 'text-gold' : 'text-link'}`} />
                        {grid && <ItemMenu title={e.name} actions={e.actions} />}
                      </div>
                      <button className="min-h-11 min-w-0 flex-1 text-left" onClick={e.open}>
                        <span className={`block font-semibold ${grid ? 'mt-3 line-clamp-2 break-all' : 'truncate'}`}>{e.name}</span>
                        <span className="block truncate text-xs text-mute">{e.meta} · {formatDate(e.date)}</span>
                      </button>
                      {e.shown && <span title="Tampil di Dashboard" className="text-gold">{canEdit ? <Star size={14} /> : <Eye size={14} />}</span>}
                      {!grid && <ItemMenu title={e.name} actions={e.actions} />}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          </AnimatePresence>
        )}
        {ordered.length > limit && <button className="btn mt-4" onClick={() => setLimit(limit + 48)}>Muat lebih banyak</button>}
      </div>
      <FilePreview file={preview} files={fileRows} onClose={() => setPreview(null)} onSelect={setPreview} />
      <Modal open={!!moving} onClose={() => setMoving(null)} title={`Pindahkan: ${moving?.name}`}>
        <FolderSelect folders={data.folders} value={dest} onChange={setDest} exclude={moving?.kind === 'folder' ? subtree(data.folders, moving.id) : undefined} />
        <button className="btn btn-primary mt-4" onClick={() => { act.move(moving!.kind, moving!.id, dest); setMoving(null) }}>Pindahkan</button>
      </Modal>
    </div>
  )
}
