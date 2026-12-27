import { useState } from 'react'
import { useApp } from '../../hooks/useApp'
import { useActions } from '../../hooks/useActions'
import { insert, update, remove, uploadMedia, removeMedia } from '../../lib/api'
import { ALLOWED, formatBytes, validateFile } from '../../lib/filetypes'
import { FolderSelect } from '../file-manager/FolderSelect'
import { useUploader } from '../file-manager/useUploader'
import { STATUS } from './ProjectCard'
import type { Project, Status } from '../../types'

const list = (s: string) => [...new Set(s.split(',').map((x) => x.trim()).filter(Boolean))]
const MEDIA = [['thumbnail_url', 'Project Thumbnail'], ['cover_url', 'Project Cover'], ['preview_url', 'Project Preview (gambar/MP4)']] as const

export function ProjectForm({ project, onDone, onBusy }: { project?: Project; onDone: () => void; onBusy: (b: boolean) => void }) {
  const { data, toast, reload } = useApp()
  const { showcaseOf, addShowcase } = useActions()
  const { upload, panel } = useUploader()
  const [v, setV] = useState({
    title: project?.title ?? '', description: project?.description ?? '', category: project?.category ?? '', project_year: project?.project_year?.toString() ?? '',
    project_date: project?.project_date ?? '', technologies: project?.technologies.join(', ') ?? '', status: project?.status ?? ('in_progress' as Status),
    live_url: project?.live_url ?? '', github_url: project?.github_url ?? '', tags: project?.tags.join(', ') ?? '',
  })
  const [folder, setFolder] = useState(project?.folder_id ?? null)
  const [media, setMedia] = useState<Record<string, File | null>>({})
  const [clear, setClear] = useState<Record<string, boolean>>({})
  const [files, setFiles] = useState<File[]>([])
  const [show, setShow] = useState(project ? !!showcaseOf({ project_id: project.id }) : false)
  const [busy, setBusy] = useState(false)
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV((s) => ({ ...s, [k]: e.target.value, ...(k === 'project_date' && e.target.value ? { project_year: e.target.value.slice(0, 4) } : {}) }))

  async function save(draft: boolean) {
    const bad = files.map(validateFile).find(Boolean)
    if (bad) return toast(bad, true)
    setBusy(true); onBusy(true)
    const uploaded: string[] = []
    try {
      const urls: Record<string, string | null> = {}
      for (const [key] of MEDIA) {
        if (media[key]) { urls[key] = await uploadMedia(media[key]!); uploaded.push(urls[key]!) }
        else if (clear[key]) urls[key] = null
      }
      const row = {
        ...urls, title: v.title.trim(), description: v.description.trim(), category: v.category || null, status: v.status, is_draft: draft,
        project_date: v.project_date || null, project_year: v.project_year ? Number(v.project_year) : null,
        technologies: list(v.technologies), tags: list(v.tags), live_url: v.live_url.trim() || null, github_url: v.github_url.trim() || null, folder_id: folder,
      }
      let id = project?.id
      if (id) await update('projects', id, row)
      else id = (await insert<Project>('projects', row)).id
      uploaded.length = 0 // sudah tercatat di database
      await removeMedia(MEDIA.filter(([k]) => k in urls).map(([k]) => project?.[k]))
      const item = project && showcaseOf({ project_id: project.id })
      if (show && !item) await addShowcase({ project_id: id })
      if (!show && item) await remove('showcase_items', item.id)
      const failed = files.length ? await upload(files, { project_id: id, folder_id: folder }) : 0
      await reload()
      toast(failed ? `Proyek tersimpan, tetapi ${failed} file gagal diunggah. Unggah ulang lewat Edit.` : draft ? 'Draft tersimpan' : 'Proyek tersimpan', failed > 0)
      onDone()
    } catch (e) {
      await removeMedia(uploaded)
      toast((e as Error).message, true)
    } finally { setBusy(false); onBusy(false) }
  }

  const field = (label: string, el: React.ReactNode, wide = false) => <label className={`block ${wide ? 'sm:col-span-2' : ''}`}><span className="label">{label}</span>{el}</label>
  return (
    <form onSubmit={(e) => { e.preventDefault(); save(false) }}>
      <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
        {field('Project Name *', <input className="field" required maxLength={160} value={v.title} onChange={set('title')} />, true)}
        {field('Project Description', <textarea className="field" rows={5} maxLength={10000} value={v.description} onChange={set('description')} />, true)}
        {field('Project Category', <select className="field" value={v.category} onChange={set('category')}><option value="">Tanpa kategori</option>{data.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>)}
        {field('Project Status', <select className="field" value={v.status} onChange={set('status')}>{Object.entries(STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>)}
        {field('Project Year', <input className="field" type="number" min={1990} max={2100} value={v.project_year} onChange={set('project_year')} disabled={!!v.project_date} />)}
        {field('Project Date', <input className="field" type="date" min="1990-01-01" max="2100-12-31" value={v.project_date} onChange={set('project_date')} />)}
        {field('Technology / Tools (pisahkan dengan koma)', <input className="field" value={v.technologies} onChange={set('technologies')} />)}
        {field('Project Tags (pisahkan dengan koma)', <input className="field" value={v.tags} onChange={set('tags')} />)}
        {field('External Project URL', <input className="field" type="url" pattern="https?://.+" placeholder="https://" value={v.live_url} onChange={set('live_url')} />)}
        {field('GitHub Repository URL', <input className="field" type="url" pattern="https?://.+" placeholder="https://github.com/…" value={v.github_url} onChange={set('github_url')} />)}
        {MEDIA.map(([key, label]) => (
          <div key={key}>
            {field(label, <input className="field" type="file" accept={key === 'preview_url' ? 'image/*,video/mp4' : 'image/*'} onChange={(e) => setMedia((m) => ({ ...m, [key]: e.target.files?.[0] ?? null }))} />)}
            {project?.[key] && <label className="mt-1 flex items-center gap-2 text-xs text-mute"><input type="checkbox" checked={!!clear[key]} onChange={(e) => setClear((c) => ({ ...c, [key]: e.target.checked }))} />Hapus gambar saat ini</label>}
          </div>
        ))}
        {field('Folder', <FolderSelect folders={data.folders} value={folder} onChange={setFolder} />)}
        <div className="sm:col-span-2 rounded-2xl border border-dashed border-line p-4" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const dropped = Array.from(e.dataTransfer.files); if (!busy) setFiles((f) => [...f, ...dropped]) }}>
          {field('Project Files (pilih atau seret ke sini; privat sampai dipublikasikan)', <input className="field" type="file" multiple accept={ALLOWED.map((x) => `.${x}`).join(',')} onChange={(e) => { const picked = Array.from(e.target.files ?? []); e.target.value = ''; setFiles((f) => [...f, ...picked]) }} />)}
          {files.map((f, i) => <p key={i} className="mt-1 flex items-center justify-between gap-2 text-sm"><span className="break-all">{f.name} · {formatBytes(f.size)} {validateFile(f) && <b className="text-red-500">— {validateFile(f)}</b>}</span><button type="button" className="btn !min-h-9" onClick={() => setFiles(files.filter((_, n) => n !== i))}>Batal</button></p>)}
        </div>
        <label className="flex items-center gap-2 sm:col-span-2"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />Show on Dashboard</label>
      </fieldset>
      <div className="mt-4">{panel}</div>
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" className="btn" disabled={busy} onClick={onDone}>Cancel</button>
        <button type="button" className="btn" disabled={busy} onClick={(e) => e.currentTarget.form!.reportValidity() && save(true)}>Save as Draft</button>
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Menyimpan…' : 'Save Project'}</button>
      </div>
    </form>
  )
}
