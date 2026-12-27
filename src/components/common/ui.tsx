import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { X, Inbox, TriangleAlert, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const close = useRef(onClose); close.current = onClose
  // setiap kali dibuka = instance baru, supaya form lama yang sedang animasi keluar tidak dipakai ulang
  const opened = useRef({ count: 0, open: false })
  if (open && !opened.current.open) opened.current.count++
  opened.current.open = open
  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    const key = (e: KeyboardEvent) => {
      const dialogs = document.querySelectorAll('[role=dialog]')
      if (e.key === 'Escape' && dialogs[dialogs.length - 1] === ref.current) close.current()
    }
    addEventListener('keydown', key)
    document.body.style.overflow = 'hidden'
    ref.current?.focus()
    return () => { removeEventListener('keydown', key); document.body.style.overflow = ''; previous?.focus() }
  }, [open])
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div key={opened.current.count} className="fixed inset-0 z-[70] grid place-items-center bg-black/60 p-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
          <motion.div ref={(el) => { if (el) ref.current = el }} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title}
            initial={{ y: 30, scale: 0.97 }} animate={{ y: 0, scale: 1 }} exit={{ y: 20, scale: 0.97 }}
            className={`panel flex max-h-[92dvh] !outline-none w-full flex-col overflow-hidden ${wide ? 'max-w-5xl' : 'max-w-lg'}`}>
            <header className="flex items-center justify-between gap-3 border-b border-line py-2 pr-2 pl-5">
              <h2 className="truncate text-lg font-bold">{title}</h2>
              <button className="icon-btn" onClick={onClose} aria-label="Tutup"><X size={18} /></button>
            </header>
            <div className="overflow-y-auto p-5">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>, document.body)
}

type Ask = { title: string; message: string; confirm?: string; input?: string }
const DialogCtx = createContext<(a: Ask) => Promise<string | null>>(null!)
/** ask() mengembalikan null bila dibatalkan; string (isi input, atau "ok") bila disetujui */
export const useDialog = () => useContext(DialogCtx)

export function DialogProvider({ children }: { children: ReactNode }) {
  const [ask, setAsk] = useState<(Ask & { done: (v: string | null) => void }) | null>(null)
  const [value, setValue] = useState('')
  const open = useCallback((a: Ask) => new Promise<string | null>((done) => { setValue(a.input ?? ''); setAsk({ ...a, done }) }), [])
  const finish = (v: string | null) => { ask?.done(v); setAsk(null) }
  return (
    <DialogCtx.Provider value={open}>
      {children}
      <Modal open={!!ask} onClose={() => finish(null)} title={ask?.title ?? ''}>
        <form onSubmit={(e) => { e.preventDefault(); const v = ask?.input !== undefined ? value.trim() : 'ok'; if (v) finish(v) }}>
          <p className="mb-4 text-mute">{ask?.message}</p>
          {ask?.input !== undefined && <input autoFocus className="field mb-4" value={value} onChange={(e) => setValue(e.target.value)} aria-label={ask.message} />}
          <div className="flex justify-end gap-2">
            <button type="button" className="btn" onClick={() => finish(null)}>Batal</button>
            <button className={`btn ${ask?.input === undefined ? 'btn-danger' : 'btn-primary'}`}>{ask?.confirm ?? 'Simpan'}</button>
          </div>
        </form>
      </Modal>
    </DialogCtx.Provider>
  )
}

export const Empty = ({ title, hint, children }: { title: string; hint?: string; children?: ReactNode }) => (
  <div className="rounded-3xl border border-dashed border-line px-6 py-14 text-center">
    <Inbox className="mx-auto mb-3 text-mute" />
    <p className="font-head text-lg font-bold">{title}</p>
    {hint && <p className="mt-1 text-sm text-mute">{hint}</p>}
    {children && <div className="mt-4">{children}</div>}
  </div>
)
export const ErrorState = ({ message, retry }: { message: string; retry?: () => void }) => (
  <div role="alert" className="panel mx-auto max-w-xl p-8 text-center">
    <TriangleAlert className="mx-auto mb-3 text-gold" />
    <p className="mb-4">{message}</p>
    {retry && <button className="btn" onClick={retry}>Coba lagi</button>}
  </div>
)
export const Skeleton = () => (
  <div className="grid gap-4 md:grid-cols-3" aria-label="Memuat">
    <div className="skeleton h-64 md:col-span-2" /><div className="skeleton h-64" />
    <div className="skeleton h-40" /><div className="skeleton h-40" /><div className="skeleton h-40" />
  </div>
)
export const Breadcrumb = ({ items }: { items: { label: string; to?: string }[] }) => (
  <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1 text-sm text-mute">
    {items.map((it, i) => (
      <span key={i} className="flex items-center gap-1">
        {i > 0 && <ChevronRight size={14} />}
        {it.to ? <Link className="u-line" to={it.to}>{it.label}</Link> : <span className="text-ink">{it.label}</span>}
      </span>
    ))}
  </nav>
)
export function PageHead({ eyebrow, title, children, crumb }: { eyebrow: string; title: string; children?: ReactNode; crumb?: string }) {
  return (
    <header className="mb-10">
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: crumb ?? eyebrow }]} />
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="max-w-4xl text-4xl font-bold sm:text-6xl">{title}</h1>
      {children && <div className="mt-4 max-w-2xl text-mute">{children}</div>}
    </header>
  )
}
