import { useState } from 'react'
import { Pencil, Trash2, Plus } from 'lucide-react'
import { useApp } from '../../hooks/useApp'
import { insert, update, remove } from '../../lib/api'
import { Modal, Empty, useDialog } from '../common/ui'

export type Field = { key: string; label: string; type?: 'textarea' | 'number' | 'select'; options?: Record<string, string>; required?: boolean }
type Row = { id: string; [k: string]: any }

export function CrudList({ table, rows, fields, titleKey, noun }: { table: string; rows: Row[]; fields: Field[]; titleKey: string; noun: string }) {
  const { run } = useApp()
  const ask = useDialog()
  const [edit, setEdit] = useState<Partial<Row> | null>(null)
  return (
    <section className="mb-10">
      <button className="btn mb-3" onClick={() => setEdit({})}><Plus size={16} />Tambah {noun}</button>
      {!rows.length && <Empty title={`Belum ada ${noun}`} />}
      <ul className="panel divide-y divide-line">
        {rows.map((r) => (
          <li key={r.id} className="flex items-center gap-2 px-4 py-1">
            <span className="flex-1">{r[titleKey]}</span>
            <button className="icon-btn" aria-label={`Edit ${r[titleKey]}`} onClick={() => setEdit(r)}><Pencil size={16} /></button>
            <button className="icon-btn" aria-label={`Hapus ${r[titleKey]}`} onClick={async () => { if (await ask({ title: `Hapus ${noun}?`, message: `"${r[titleKey]}" akan dihapus permanen.`, confirm: 'Hapus' })) run(() => remove(table, r.id), 'Dihapus') }}><Trash2 size={16} /></button>
          </li>
        ))}
      </ul>
      <Modal open={!!edit} onClose={() => setEdit(null)} title={`${edit?.id ? 'Edit' : 'Tambah'} ${noun}`}>
        {edit && <form className="space-y-3" onSubmit={(e) => {
          e.preventDefault()
          const form = new FormData(e.currentTarget)
          const row = Object.fromEntries(fields.map((f) => [f.key, f.type === 'number' ? Number(form.get(f.key)) || 0 : String(form.get(f.key)).trim()]))
          run(() => (edit.id ? update(table, edit.id, row) : insert(table, row)), 'Disimpan').then((ok) => ok && setEdit(null))
        }}>
          {fields.map((f) => <label key={f.key} className="block"><span className="label">{f.label}</span>
            {f.type === 'textarea' ? <textarea name={f.key} className="field" rows={3} defaultValue={edit[f.key] ?? ''} />
              : f.type === 'select' ? <select name={f.key} className="field" defaultValue={edit[f.key] ?? Object.keys(f.options!)[0]}>{Object.entries(f.options!).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
              : <input name={f.key} type={f.type ?? 'text'} className="field" required={f.required} defaultValue={edit[f.key] ?? (f.type === 'number' ? rows.length + 1 : '')} />}
          </label>)}
          <button className="btn btn-primary">Simpan</button>
        </form>}
      </Modal>
    </section>
  )
}
