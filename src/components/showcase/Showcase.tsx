import { lazy, Suspense, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { FolderOpen, FileText, Play } from 'lucide-react'
import { useApp } from '../../hooks/useApp'
import { kindOf, languageOf, formatBytes } from '../../lib/filetypes'
import { subtree } from '../../lib/api'
import { useSigned, FilePreview } from '../preview/FilePreview'
import { highlight } from '../preview/highlight'
import { Cover } from '../projects/ProjectCard'
import { Empty } from '../common/ui'
import type { FileRow, ShowcaseItem } from '../../types'

const PdfViewer = lazy(() => import('../preview/PdfViewer'))

export function resolveItem(data: ReturnType<typeof useApp>['data'], item: ShowcaseItem) {
  const project = data.projects.find((p) => p.id === item.project_id)
  const file = data.files.find((f) => f.id === item.file_id)
  const folder = data.folders.find((f) => f.id === item.folder_id)
  const title = item.title || project?.title || file?.file_name || folder?.name
  if (!title) return null
  return { item, project, file, folder, title, description: item.description || project?.description || '', type: project ? 'Project' : folder ? 'Collection' : kindOf(file!.file_type) }
}

function Snippet({ url, ext }: { url: string; ext: string }) {
  const [code, setCode] = useState('')
  useEffect(() => { fetch(url, { headers: { Range: 'bytes=0-1200' } }).then((r) => (r.ok ? r.text() : '')).then((t) => setCode(t.split('\n').slice(0, 9).join('\n')), () => {}) }, [url])
  return <pre className="hljs h-56 overflow-hidden bg-bg p-4 font-mono text-xs leading-5"><code dangerouslySetInnerHTML={{ __html: highlight(code, languageOf(ext)) }} /></pre>
}

function FileMedia({ file }: { file: FileRow }) {
  const kind = kindOf(file.file_type)
  const { url } = useSigned(['image', 'video', 'pdf', 'code', 'text'].includes(kind) ? file : null)
  if (url && kind === 'image') return <img src={url} alt="" loading="lazy" className="h-56 w-full object-cover" />
  if (url && kind === 'video') return <div className="relative h-56 bg-black"><video src={`${url}#t=0.1`} preload="metadata" muted playsInline className="h-full w-full object-cover" /><Play className="absolute inset-0 m-auto text-white" size={44} /></div>
  if (url && kind === 'pdf' && file.file_size < 10e6) return <Suspense fallback={<div className="skeleton h-56" />}><PdfViewer url={url} thumbnail /></Suspense>
  if (url && (kind === 'code' || kind === 'text')) return <Snippet url={url} ext={file.file_type} />
  return <div className="grid h-56 place-items-center bg-navy text-cream"><div className="text-center"><FileText className="mx-auto mb-2" size={36} /><p className="font-cond text-2xl">.{file.file_type}</p><p className="text-xs">{formatBytes(file.file_size)}</p></div></div>
}

export function ShowcaseGrid({ items, emptyHint }: { items: ShowcaseItem[]; emptyHint?: string }) {
  const { data } = useApp()
  const [open, setOpen] = useState<FileRow | null>(null)
  const [folder, setFolder] = useState<string | null>(null)
  const list = items.map((i) => resolveItem(data, i)).filter((x) => x !== null)
  if (!list.length) return <Empty title="Showcase masih kosong" hint={emptyHint ?? 'Karya pilihan akan tampil di sini.'} />
  const shown = list.flatMap((x) => (x.file ? [x.file] : []))
  const inFolder = folder ? data.files.filter((f) => f.folder_id && subtree(data.folders, folder).has(f.folder_id)) : []

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {list.map(({ item, project, file, folder: dir, title, description, type }, i) => {
            const body = (
              <>
                <div className="overflow-hidden rounded-2xl">
                  {project ? <Cover project={project} /> : file ? <FileMedia file={file} /> :
                    <div className="grid h-56 place-items-center bg-navy text-cream"><div className="text-center"><FolderOpen size={44} className="mx-auto mb-2" /><p>{data.files.filter((f) => f.folder_id && subtree(data.folders, dir!.id).has(f.folder_id)).length} file</p></div></div>}
                </div>
                <div className="p-3 pt-4 text-left">
                  <p className="text-xs font-semibold text-link capitalize">{type}</p>
                  <h3 className="text-lg font-bold break-words">{title}</h3>
                  {description && <p className="mt-1 line-clamp-2 text-sm text-mute">{description}</p>}
                </div>
              </>
            )
            const cls = 'panel showcase-card block h-full w-full p-3'
            return (
              <motion.div key={item.id} layout initial={{ opacity: 0, y: 30, scale: 0.95 }} whileInView={{ opacity: 1, y: 0, scale: 1 }} viewport={{ once: true }}
                exit={{ opacity: 0, scale: 0.85 }} whileHover={{ y: -6 }} transition={{ delay: (i % 3) * 0.08 }}>
                {project ? <Link to={`/projects/${project.id}`} className={cls}>{body}</Link>
                  : <button className={cls} onClick={() => (file ? setOpen(file) : setFolder(dir!.id))}>{body}</button>}
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
      {folder && (
        <div className="panel mt-4 p-4">
          <div className="mb-2 flex justify-between gap-2"><h3 className="font-bold">Isi koleksi</h3><button className="btn" onClick={() => setFolder(null)}>Tutup</button></div>
          {inFolder.length === 0 && <p className="text-mute">Koleksi ini belum berisi file.</p>}
          {inFolder.map((f) => <button key={f.id} className="flex min-h-11 w-full justify-between gap-3 border-b border-line py-2 text-left" onClick={() => setOpen(f)}><span className="break-all">{f.file_name}</span><span className="text-mute">{formatBytes(f.file_size)}</span></button>)}
        </div>
      )}
      <FilePreview file={open} files={folder && inFolder.some((f) => f.id === open?.id) ? inFolder : shown} onClose={() => setOpen(null)} onSelect={setOpen} />
    </>
  )
}
