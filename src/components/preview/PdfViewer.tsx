import { useEffect, useRef, useState } from 'react'
import * as pdfjs from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from 'lucide-react'

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

/** thumbnail = hanya render halaman pertama tanpa kontrol */
export default function PdfViewer({ url, thumbnail }: { url: string; thumbnail?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [doc, setDoc] = useState<pdfjs.PDFDocumentProxy | null>(null)
  const [page, setPage] = useState(1)
  const [zoom, setZoom] = useState(1)
  const [error, setError] = useState('')

  useEffect(() => {
    const task = pdfjs.getDocument({ url })
    setDoc(null); setPage(1)
    task.promise.then(setDoc, (e) => { if (!task.destroyed) setError(e.message) })
    return () => { task.destroy() }
  }, [url])

  useEffect(() => {
    if (!doc || !canvas.current) return
    let cancelled = false
    let render: pdfjs.RenderTask | undefined
    doc.getPage(page).then((p) => {
      const el = canvas.current
      if (cancelled || !el) return
      const width = (el.parentElement!.clientWidth || 600) * (thumbnail ? 1 : zoom)
      const viewport = p.getViewport({ scale: width / p.getViewport({ scale: 1 }).width })
      const ratio = Math.min(devicePixelRatio, 2)
      el.width = viewport.width * ratio; el.height = viewport.height * ratio
      el.style.width = `${viewport.width}px`
      render = p.render({ canvas: el, viewport, transform: [ratio, 0, 0, ratio, 0, 0] })
      render.promise.catch(() => { /* dibatalkan */ })
    })
    return () => { cancelled = true; render?.cancel() }
  }, [doc, page, zoom, thumbnail])

  if (error) return <p className="p-4 text-sm">PDF tidak bisa ditampilkan: {error}</p>
  if (thumbnail) return <div className="h-56 overflow-hidden bg-white"><canvas ref={canvas} aria-label="Halaman pertama PDF" /></div>
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-center gap-1">
        <button className="icon-btn" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Halaman sebelumnya"><ChevronLeft /></button>
        <span className="text-sm tabular-nums">Hal. {page} / {doc?.numPages ?? '…'}</span>
        <button className="icon-btn" disabled={!doc || page >= doc.numPages} onClick={() => setPage(page + 1)} aria-label="Halaman berikutnya"><ChevronRight /></button>
        <button className="icon-btn" disabled={zoom <= 0.5} onClick={() => setZoom(zoom - 0.25)} aria-label="Perkecil"><ZoomOut size={18} /></button>
        <span className="text-sm tabular-nums">{Math.round(zoom * 100)}%</span>
        <button className="icon-btn" disabled={zoom >= 3} onClick={() => setZoom(zoom + 0.25)} aria-label="Perbesar"><ZoomIn size={18} /></button>
      </div>
      <div className="max-h-[60dvh] overflow-auto rounded-xl bg-white"><canvas ref={canvas} className="mx-auto" /></div>
    </div>
  )
}
