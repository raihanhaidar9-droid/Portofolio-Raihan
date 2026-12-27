import type { DragEvent } from 'react'
export const DND = 'application/x-raihan-item'
export type Dragged = { kind: 'file' | 'folder' | 'project'; id: string }
export const dragProps = (enabled: boolean, item: Dragged) => enabled
  ? { draggable: true, onDragStart: (e: DragEvent) => { e.stopPropagation(); e.dataTransfer.setData(DND, JSON.stringify(item)) } }
  : {}
export function dropProps(enabled: boolean, onItem: (d: Dragged) => void, onFiles?: (f: File[]) => void) {
  if (!enabled) return {}
  const accepts = (e: DragEvent) => e.dataTransfer.types.includes(DND) || (!!onFiles && e.dataTransfer.types.includes('Files'))
  return {
    onDragOver: (e: DragEvent<HTMLElement>) => { if (!accepts(e)) return; e.preventDefault(); e.stopPropagation(); e.currentTarget.dataset.over = 'true' },
    onDragLeave: (e: DragEvent<HTMLElement>) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) delete e.currentTarget.dataset.over },
    onDrop: (e: DragEvent<HTMLElement>) => {
      if (!accepts(e)) return
      e.preventDefault(); e.stopPropagation(); delete e.currentTarget.dataset.over
      const raw = e.dataTransfer.getData(DND)
      if (raw) onItem(JSON.parse(raw)); else onFiles?.(Array.from(e.dataTransfer.files))
    },
  }
}
