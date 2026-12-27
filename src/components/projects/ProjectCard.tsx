import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowUpRight } from 'lucide-react'
import { useApp } from '../../hooks/useApp'
import { Tilt } from '../animations/motion'
import type { Project } from '../../types'

export const STATUS = { in_progress: 'In Progress', completed: 'Completed', archived: 'Archived' } as const
export const categoryName = (cats: { id: string; name: string }[], id: string | null) => cats.find((c) => c.id === id)?.name ?? 'Tanpa kategori'

export function Cover({ project, large }: { project: Project; large?: boolean }) {
  const src = (large ? project.cover_url || project.thumbnail_url : project.thumbnail_url || project.cover_url) ?? null
  return (
    <motion.div layoutId={`cover-${project.id}`} className={`overflow-hidden rounded-2xl bg-navy ${large ? 'aspect-[16/8]' : 'aspect-[4/3]'}`}>
      {src ? <img src={src} alt={`Thumbnail ${project.title}`} loading="lazy" className="h-full w-full object-cover" />
        : <div className="flex h-full items-end p-4 font-cond text-4xl leading-none text-cream/80">{project.title}</div>}
    </motion.div>
  )
}

export function ProjectCard({ project }: { project: Project }) {
  const { data } = useApp()
  return (
    <Tilt className="h-full">
      <Link to={`/projects/${project.id}`} className="panel showcase-card flex h-full flex-col p-3">
        <Cover project={project} />
        <div className="flex flex-1 flex-col p-2 pt-4">
          <p className="text-xs text-mute">{categoryName(data.categories, project.category)} · {project.project_year ?? 'Tahun belum diisi'}</p>
          <h3 className="mt-1 flex items-start justify-between gap-2 text-xl font-bold">{project.title}<ArrowUpRight className="shrink-0 text-electric" size={20} /></h3>
          <div className="mt-auto flex flex-wrap gap-1 pt-3">
            {project.is_draft && <span className="chip !text-gold">Draft</span>}
            <span className="chip">{STATUS[project.status]}</span>
            {project.technologies.slice(0, 3).map((t) => <span key={t} className="chip">{t}</span>)}
          </div>
        </div>
      </Link>
    </Tilt>
  )
}
