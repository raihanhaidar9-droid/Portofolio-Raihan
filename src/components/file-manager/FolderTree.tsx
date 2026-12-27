import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronRight, Folder as FolderIcon, FolderOpen } from 'lucide-react'
import { useApp } from '../../hooks/useApp'
import { useActions } from '../../hooks/useActions'
import { pathOf } from '../../lib/api'
import { dragProps, dropProps } from './dnd'
import type { Folder } from '../../types'

export function FolderTree({ current, onOpen, canEdit }: { current: string | null; onOpen: (id: string | null) => void; canEdit: boolean }) {
  const { data } = useApp()
  const { move } = useActions()
  const [open, setOpen] = useState<Set<string>>(new Set())
  const active = new Set(pathOf(data.folders, current).map((f) => f.id))

  const node = (f: Folder, depth: number) => {
    const kids = data.folders.filter((x) => x.parent_folder_id === f.id)
    const expanded = open.has(f.id) || (active.has(f.id) && f.id !== current)
    return (
      <li key={f.id}>
        <div className={`flex items-center rounded-xl data-[over=true]:outline-2 data-[over=true]:outline-electric ${current === f.id ? 'bg-electric/20' : ''}`} style={{ paddingLeft: Math.min(depth, 8) * 12 }}
          {...dragProps(canEdit, { kind: 'folder', id: f.id })} {...dropProps(canEdit, (d) => move(d.kind, d.id, f.id))}>
          <button className="icon-btn !size-9" disabled={!kids.length} aria-label={expanded ? 'Tutup' : 'Buka'} aria-expanded={expanded}
            onClick={() => setOpen((s) => { const n = new Set(s); n.has(f.id) ? n.delete(f.id) : n.add(f.id); return n })}>
            <motion.span animate={{ rotate: expanded ? 90 : 0 }}><ChevronRight size={14} /></motion.span>
          </button>
          <button className="flex min-h-10 flex-1 items-center gap-2 truncate text-left text-sm" onClick={() => onOpen(f.id)}>
            {expanded || current === f.id ? <FolderOpen size={16} className="shrink-0 text-gold" /> : <FolderIcon size={16} className="shrink-0 text-gold" />}<span className="truncate">{f.name}</span>
          </button>
        </div>
        <AnimatePresence initial={false}>{expanded && <motion.ul initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">{kids.map((k) => node(k, depth + 1))}</motion.ul>}</AnimatePresence>
      </li>
    )
  }
  return (
    <nav aria-label="Pohon folder">
      <button className={`min-h-10 w-full rounded-xl px-3 text-left font-cond text-xl data-[over=true]:outline-2 data-[over=true]:outline-electric ${current === null ? 'bg-electric/20' : ''}`}
        onClick={() => onOpen(null)} {...dropProps(canEdit, (d) => move(d.kind, d.id, null))}>MY PROJECTS</button>
      <ul>{data.folders.filter((f) => !f.parent_folder_id).map((f) => node(f, 0))}</ul>
    </nav>
  )
}
