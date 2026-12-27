import { pathOf } from '../../lib/api'
import type { Folder } from '../../types'

export function FolderSelect({ folders, value, onChange, exclude }: { folders: Folder[]; value: string | null; onChange: (v: string | null) => void; exclude?: Set<string> }) {
  const options = folders.filter((f) => !exclude?.has(f.id))
    .map((f) => ({ id: f.id, label: pathOf(folders, f.id).map((x) => x.name).join(' / ') }))
    .sort((a, b) => a.label.localeCompare(b.label))
  return (
    <select className="field" value={value ?? ''} onChange={(e) => onChange(e.target.value || null)} aria-label="Folder">
      <option value="">My Projects (root)</option>
      {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
    </select>
  )
}
