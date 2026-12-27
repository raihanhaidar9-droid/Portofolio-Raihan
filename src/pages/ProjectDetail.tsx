import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ExternalLink, Code2, File } from 'lucide-react'
import { useApp } from '../hooks/useApp'
import { Breadcrumb, Empty } from '../components/common/ui'
import { Cover, STATUS, categoryName } from '../components/projects/ProjectCard'
import { FilePreview } from '../components/preview/FilePreview'
import { formatBytes, formatDate } from '../lib/filetypes'
import type { FileRow } from '../types'

export default function ProjectDetail() {
  const { id } = useParams()
  const { data, isAdmin } = useApp()
  const [open, setOpen] = useState<FileRow | null>(null)
  const p = data.projects.find((x) => x.id === id)
  if (!p) return <Empty title="Proyek tidak ditemukan"><Link className="btn" to="/projects">Kembali ke Projects</Link></Empty>
  const files = data.files.filter((f) => f.project_id === p.id)
  return (
    <article>
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Projects', to: '/projects' }, { label: p.title }]} />
      <Cover project={p} large />
      <div className="mt-8 grid gap-10 lg:grid-cols-[2fr_1fr]">
        <div>
          <h1 className="text-4xl font-bold sm:text-6xl">{p.title}</h1>
          <p className="mt-4 text-lg whitespace-pre-line">{p.description || <span className="text-mute">Deskripsi belum diisi.</span>}</p>
          {p.preview_url && <><h2 className="mt-8 mb-3 text-xl font-bold">Preview</h2>{p.preview_url.endsWith('.mp4') ? <video src={p.preview_url} controls className="w-full rounded-2xl" /> : <img src={p.preview_url} alt={`Preview ${p.title}`} loading="lazy" className="w-full rounded-2xl" />}</>}
          <h2 className="mt-8 mb-3 text-xl font-bold">Files</h2>
          {!files.length && <p className="text-mute">Belum ada file {isAdmin ? '' : 'publik '}untuk proyek ini.</p>}
          {files.map((f) => <button key={f.id} onClick={() => setOpen(f)} className="flex min-h-12 w-full items-center gap-3 border-t border-line py-2 text-left hover:text-link"><File size={18} /><span className="flex-1 break-all">{f.file_name}</span><span className="text-sm text-mute">{formatBytes(f.file_size)}</span></button>)}
        </div>
        <aside className="panel h-fit space-y-4 p-6 text-sm">
          {[['Kategori', categoryName(data.categories, p.category)], ['Status', STATUS[p.status] + (p.is_draft ? ' (Draft)' : '')], ['Tahun', p.project_year ?? 'Belum diisi'], ['Tanggal', formatDate(p.project_date)]].map(([k, v]) => <div key={k as string}><p className="text-mute">{k}</p><p className="font-semibold">{v}</p></div>)}
          {p.technologies.length > 0 && <div><p className="mb-1 text-mute">Technology / Tools</p><div className="flex flex-wrap gap-1">{p.technologies.map((t) => <span className="chip" key={t}>{t}</span>)}</div></div>}
          {p.tags.length > 0 && <div><p className="mb-1 text-mute">Tags</p><div className="flex flex-wrap gap-1">{p.tags.map((t) => <span className="chip" key={t}>#{t}</span>)}</div></div>}
          <div className="flex flex-wrap gap-2">
            {p.live_url && <a className="btn btn-primary" href={p.live_url} target="_blank" rel="noreferrer"><ExternalLink size={16} />Live</a>}
            {p.github_url && <a className="btn" href={p.github_url} target="_blank" rel="noreferrer"><Code2 size={16} />GitHub</a>}
            {isAdmin && <Link className="btn" to={`/admin/projects?edit=${p.id}`}>Edit</Link>}
          </div>
        </aside>
      </div>
      <FilePreview file={open} files={files} onClose={() => setOpen(null)} onSelect={setOpen} />
    </article>
  )
}
