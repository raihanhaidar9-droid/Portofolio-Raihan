import { useState } from 'react'
import { MoreHorizontal } from 'lucide-react'
import { Modal } from '../common/ui'

export type Action = { label: string; onClick: () => void; danger?: boolean }
export function ItemMenu({ title, actions }: { title: string; actions: Action[] }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button className="icon-btn shrink-0" onClick={() => setOpen(true)} aria-label={`Aksi untuk ${title}`}><MoreHorizontal size={18} /></button>
      <Modal open={open} onClose={() => setOpen(false)} title={title}>
        <div className="grid gap-2">{actions.map((a) => <button key={a.label} className={`btn !justify-start ${a.danger ? 'text-red-500' : ''}`} onClick={() => { setOpen(false); a.onClick() }}>{a.label}</button>)}</div>
      </Modal>
    </>
  )
}
