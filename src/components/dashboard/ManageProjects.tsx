import { useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { Plus, Pencil, Trash2, Star } from 'lucide-react'
import { useApp } from '../../hooks/useApp'
import { useActions } from '../../hooks/useActions'
import { Modal, Empty } from '../common/ui'
import { ProjectForm } from '../projects/ProjectForm'
import { STATUS, categoryName } from '../projects/ProjectCard'

export function ManageProjects() {
  const { data } = useApp()
  const act = useActions()
  const [params, setParams] = useSearchParams()
  const [busy, setBusy] = useState(false)
  const [q, setQ] = useState(''), [limit, setLimit] = useState(20)
  const editing = data.projects.find((p) => p.id === params.get('edit'))
  const open = params.has('new') || !!editing
  const close = () => setParams({})
  const rows = data.projects.filter((p) => p.title.toLowerCase().includes(q.toLowerCase()))
  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2">
        <button className="btn btn-primary" onClick={() => setParams({ new: '1' })}><Plus size={16} />ADD NEW PROJECT</button>
        <input className="field !w-auto flex-1" type="search" placeholder="Cari proyek" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari proyek" />
      </div>
      {!rows.length && <Empty title="Tidak ada proyek" />}
      <ul className="panel divide-y divide-line">
        {rows.slice(0, limit).map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-2 px-4 py-2">
            <div className="min-w-48 flex-1"><Link className="u-line font-semibold" to={`/projects/${p.id}`}>{p.title}</Link>
              <p className="text-xs text-mute">{categoryName(data.categories, p.category)} · {p.project_year ?? 'tahun belum diisi'} · {STATUS[p.status]}{p.is_draft && ' · Draft'}</p></div>
            <button className={`icon-btn ${act.showcaseOf({ project_id: p.id }) ? 'text-gold' : ''}`} aria-pressed={!!act.showcaseOf({ project_id: p.id })} aria-label="Show on Dashboard" title="Show on Dashboard" onClick={() => act.toggleShowcase({ project_id: p.id })}><Star size={17} /></button>
            <button className="icon-btn" aria-label={`Edit ${p.title}`} title="Edit" onClick={() => setParams({ edit: p.id })}><Pencil size={17} /></button>
            <button className="icon-btn" aria-label={`Hapus ${p.title}`} title="Hapus" onClick={() => act.removeProject(p)}><Trash2 size={17} /></button>
          </li>
        ))}
      </ul>
      {rows.length > limit && <button className="btn mt-4" onClick={() => setLimit(limit + 20)}>Muat lebih banyak</button>}
      <Modal open={open} onClose={() => !busy && close()} title={editing ? 'Edit Project' : 'Add New Project'} wide>
        <ProjectForm key={editing?.id ?? 'new'} project={editing} onDone={close} onBusy={setBusy} />
      </Modal>
    </>
  )
}
