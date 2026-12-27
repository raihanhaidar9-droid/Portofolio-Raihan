import { useState } from 'react'
import { CircleCheck, CircleAlert, X } from 'lucide-react'
import { uploadFile, insert } from '../../lib/api'
import { formatBytes, validateFile } from '../../lib/filetypes'
import { useApp } from '../../hooks/useApp'

type Item = { key: string; name: string; size: number; progress: number; error?: string; done?: boolean }

export function useUploader() {
  const { reload, data } = useApp()
  const [queue, setQueue] = useState<Item[]>([])
  const patch = (key: string, p: Partial<Item>) => setQueue((q) => q.map((i) => (i.key === key ? { ...i, ...p } : i)))

  async function upload(files: File[], target: { folder_id: string | null; project_id?: string | null }, showcase = false) {
    const batch = files.map((file) => ({ file, key: crypto.randomUUID() }))
    setQueue((q) => [...q, ...batch.map(({ file, key }) => ({ key, name: file.name, size: file.size, progress: 0, error: validateFile(file) ?? undefined }))])
    let order = Math.max(0, ...data.showcase.map((s) => s.sort_order))
    let failed = 0
    for (const { file, key } of batch) {
      if (validateFile(file)) { failed++; continue }
      try {
        const row = await uploadFile(file, target, (progress) => patch(key, { progress }))
        if (showcase) await insert('showcase_items', { file_id: row.id, sort_order: ++order })
        patch(key, { progress: 1, done: true })
      } catch (e) { failed++; patch(key, { error: (e as Error).message }) }
    }
    await reload()
    return failed
  }

  const panel = queue.length > 0 && (
    <div className="panel mb-4 p-4" aria-live="polite">
      <div className="mb-2 flex items-center justify-between"><h3 className="font-bold">Upload</h3><button type="button" className="icon-btn" aria-label="Bersihkan daftar" onClick={() => setQueue((q) => q.filter((i) => !i.done && !i.error))}><X size={16} /></button></div>
      {queue.map((i) => (
        <div key={i.key} className="border-t border-line py-2 text-sm">
          <div className="flex items-center gap-2">
            {i.done && <CircleCheck size={15} className="text-electric" />}{i.error && <CircleAlert size={15} className="text-red-500" />}
            <span className="flex-1 break-all">{i.name}</span><span className="text-mute">{formatBytes(i.size)} · {i.error ? 'gagal' : `${Math.round(i.progress * 100)}%`}</span>
          </div>
          {i.error ? <p className="text-red-500">{i.error}</p> : <div className="mt-1 h-1.5 rounded-full bg-line"><div className="h-full rounded-full bg-electric transition-all" style={{ width: `${i.progress * 100}%` }} /></div>}
        </div>
      ))}
    </div>
  )
  return { upload, panel }
}
