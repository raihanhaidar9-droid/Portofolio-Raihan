import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { GripVertical, ArrowUp, ArrowDown, Pin, Crown, Pencil, X } from 'lucide-react'
import { useApp } from '../../hooks/useApp'
import { useActions, type Target } from '../../hooks/useActions'
import { update, remove } from '../../lib/api'
import { resolveItem } from './Showcase'
import { Modal, Empty } from '../common/ui'
import type { ShowcaseItem } from '../../types'

export function ShowcaseManager() {
  const { data, run } = useApp()
  const act = useActions()
  const [drag, setDrag] = useState<string | null>(null)
  const [edit, setEdit] = useState<ShowcaseItem | null>(null)
  const items = data.showcase

  const reorder = (from: number, to: number) => {
    if (from < 0 || to < 0 || to >= items.length || from === to) return
    const next = [...items]; next.splice(to, 0, ...next.splice(from, 1))
    run(async () => { for (const [i, s] of next.entries()) if (s.sort_order !== i + 1) await update('showcase_items', s.id, { sort_order: i + 1 }) }, 'Urutan disimpan')
  }
  const hero = (s: ShowcaseItem) => run(async () => {
    const old = items.find((x) => x.is_hero)
    if (old) await update('showcase_items', old.id, { is_hero: false })
    if (old?.id !== s.id) await update('showcase_items', s.id, { is_hero: true })
  }, 'Hero project diperbarui')

  const options: { label: string; group: string; target: Target }[] = [
    ...data.projects.map((p) => ({ group: 'Proyek', label: p.title + (p.is_draft ? ' (draft: tersembunyi dari publik)' : ''), target: { project_id: p.id } })),
    ...data.folders.map((f) => ({ group: 'Folder', label: f.name, target: { folder_id: f.id } })),
    ...data.files.map((f) => ({ group: 'File', label: f.file_name, target: { file_id: f.id } })),
  ].filter((o) => !act.showcaseOf(o.target))

  return (
    <>
      <select className="field mb-4" value="" aria-label="Tambah ke showcase" onChange={(e) => e.target.value && act.toggleShowcase(options[+e.target.value].target)}>
        <option value="">+ Tambahkan proyek, folder, atau file ke Dashboard…</option>
        {['Proyek', 'Folder', 'File'].map((g) => <optgroup key={g} label={g}>{options.map((o, i) => o.group === g && <option key={i} value={i}>{o.label}</option>)}</optgroup>)}
      </select>
      {!items.length && <Empty title="Belum ada item showcase" />}
      <ul className="space-y-2">
        <AnimatePresence>
          {items.map((s, i) => {
            const info = resolveItem(data, s)
            if (!info) return null
            return (
              <motion.li layout key={s.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }}>
                <div draggable onDragStart={(e) => { setDrag(s.id); e.dataTransfer.setData('text/plain', s.id) }} onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => { e.preventDefault(); reorder(items.findIndex((x) => x.id === drag), i); setDrag(null) }}
                  className={`panel flex flex-wrap items-center gap-1 p-2 ${drag === s.id ? 'opacity-50' : ''}`}>
                  <GripVertical size={18} className="cursor-grab text-mute" />
                  <div className="min-w-40 flex-1"><p className="font-semibold break-all">{info.title}</p><p className="text-xs text-mute capitalize">{info.type}{s.is_featured && ' · Featured'}{s.is_hero && ' · Hero'}</p></div>
                  <button className="icon-btn" disabled={i === 0} onClick={() => reorder(i, i - 1)} aria-label="Naikkan"><ArrowUp size={16} /></button>
                  <button className="icon-btn" disabled={i === items.length - 1} onClick={() => reorder(i, i + 1)} aria-label="Turunkan"><ArrowDown size={16} /></button>
                  <button className={`icon-btn ${s.is_featured ? 'text-gold' : ''}`} aria-pressed={s.is_featured} aria-label="Pin to Featured" title="Pin to Featured" onClick={() => run(() => update('showcase_items', s.id, { is_featured: !s.is_featured }), 'Featured diperbarui')}><Pin size={16} /></button>
                  {s.project_id && <button className={`icon-btn ${s.is_hero ? 'text-gold' : ''}`} aria-pressed={s.is_hero} aria-label="Set as Hero Project" title="Set as Hero Project" onClick={() => hero(s)}><Crown size={16} /></button>}
                  <button className="icon-btn" aria-label="Edit judul dan deskripsi" title="Edit Showcase" onClick={() => setEdit(s)}><Pencil size={16} /></button>
                  <button className="icon-btn" aria-label="Remove from Dashboard" title="Remove from Dashboard" onClick={() => run(() => remove('showcase_items', s.id), 'Dihapus dari Dashboard')}><X size={16} /></button>
                </div>
              </motion.li>
            )
          })}
        </AnimatePresence>
      </ul>
      <Modal open={!!edit} onClose={() => setEdit(null)} title="Edit Showcase">
        {edit && <form onSubmit={(e) => {
          e.preventDefault()
          const f = new FormData(e.currentTarget)
          run(() => update('showcase_items', edit.id, { title: String(f.get('title')).trim() || null, description: String(f.get('description')).trim() || null }), 'Disimpan').then((ok) => ok && setEdit(null))
        }}>
          <label className="mb-3 block"><span className="label">Showcase Title (kosong = judul asli)</span><input name="title" className="field" defaultValue={edit.title ?? ''} maxLength={160} /></label>
          <label className="mb-4 block"><span className="label">Showcase Description</span><textarea name="description" className="field" rows={4} defaultValue={edit.description ?? ''} maxLength={1000} /></label>
          <button className="btn btn-primary">Simpan</button>
        </form>}
      </Modal>
    </>
  )
}
