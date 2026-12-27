import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Maximize, Copy, Download, Play, Pause, FileBox } from 'lucide-react'
import { useApp } from '../../hooks/useApp'
import { signedUrl, downloadFile, pathOf } from '../../lib/api'
import { kindOf, languageOf, formatBytes, formatDate } from '../../lib/filetypes'
import { Modal } from '../common/ui'
import { highlight } from './highlight'
import type { FileRow } from '../../types'

const PdfViewer = lazy(() => import('./PdfViewer'))
const MAX_PARSE = 15 * 1024 * 1024
const MAX_TEXT = 1024 * 1024

export function useSigned(file: FileRow | null) {
  const [state, set] = useState<{ id?: string; url?: string; error?: string }>({})
  useEffect(() => {
    if (!file) return
    let stale = false
    signedUrl(file).then((url) => !stale && set({ id: file.id, url }), (e) => !stale && set({ id: file.id, error: e.message }))
    return () => { stale = true }
  }, [file?.id])
  return state.id === file?.id ? state : {}
}

function Code({ text, ext }: { text: string; ext: string }) {
  const { toast } = useApp()
  const lang = languageOf(ext)
  const lines = text.split('\n')
  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-sm text-mute">
        <span>{lang ? `Bahasa: ${ext.toUpperCase()}` : 'Teks biasa'} · {lines.length} baris</span>
        <button className="btn" onClick={() => navigator.clipboard.writeText(text).then(() => toast('Kode disalin'), () => toast('Gagal menyalin', true))}><Copy size={15} />Copy</button>
      </div>
      <div className="flex max-h-[60dvh] overflow-auto rounded-xl border border-line bg-bg font-mono text-[13px] leading-6">
        <pre aria-hidden className="sticky left-0 border-r border-line bg-bg px-3 text-right text-mute select-none">{lines.map((_, i) => i + 1).join('\n')}</pre>
        <pre className="hljs px-4"><code dangerouslySetInnerHTML={{ __html: highlight(text, lang) }} /></pre>
      </div>
    </div>
  )
}

type Parsed = { text?: string; html?: string; rows?: { name: string; cells: string[][] }[]; slides?: string[]; entries?: { name: string; size?: number; dir: boolean }[] }

async function parse(file: FileRow, url: string): Promise<Parsed> {
  const kind = kindOf(file.file_type)
  const res = await fetch(url, kind === 'code' || kind === 'text' ? { headers: { Range: `bytes=0-${MAX_TEXT - 1}` } } : undefined)
  if (!res.ok) throw new Error(`Gagal mengambil file (${res.status})`)
  if (kind === 'code' || kind === 'text') {
    const text = await res.text()
    return { text: file.file_size > MAX_TEXT ? `${text.slice(0, MAX_TEXT)}\n… (dipotong, unduh untuk melihat lengkap)` : text }
  }
  const buf = await res.arrayBuffer()
  if (kind === 'docx') {
    const [mammoth, { default: purify }] = await Promise.all([import('mammoth'), import('dompurify')])
    const { value } = await mammoth.convertToHtml({ arrayBuffer: buf })
    return { html: purify.sanitize(value) }
  }
  if (kind === 'xlsx') {
    const { default: read } = await import('read-excel-file/universal')
    const sheets = await read(buf)
    return { rows: sheets.map((s) => ({ name: s.sheet, cells: s.data.slice(0, 200).map((r) => r.slice(0, 30).map((c) => (c == null ? '' : String(c)))) })) }
  }
  const { default: JSZip } = await import('jszip')
  const zip = await JSZip.loadAsync(buf)
  if (kind === 'pptx') {
    const names = Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => parseInt(a.match(/\d+/)![0]) - parseInt(b.match(/\d+/)![0]))
    const slides = await Promise.all(names.map(async (n) => {
      const xml = new DOMParser().parseFromString(await zip.file(n)!.async('string'), 'application/xml')
      return Array.from(xml.getElementsByTagName('a:p')).map((p) => Array.from(p.getElementsByTagName('a:t')).map((t) => t.textContent).join('')).filter(Boolean).join('\n')
    }))
    return { slides }
  }
  return { entries: Object.values(zip.files).slice(0, 1000).map((f: any) => ({ name: f.name, dir: f.dir, size: f._data?.uncompressedSize })) }
}

function Parsedview({ file, url }: { file: FileRow; url: string }) {
  const [out, setOut] = useState<Parsed | null>(null)
  const [error, setError] = useState('')
  useEffect(() => { parse(file, url).then(setOut, (e) => setError(e.message)) }, [file.id, url])
  if (error) return <p>Preview gagal: {error}. File asli tetap bisa diunduh.</p>
  if (!out) return <div className="skeleton h-48" />
  if (out.text !== undefined) return <Code text={out.text} ext={file.file_type} />
  if (out.html !== undefined) return <div className="max-h-[60dvh] overflow-auto rounded-xl bg-white p-6 text-slate-900 [&_h1]:text-2xl [&_h2]:text-xl [&_li]:ml-5 [&_li]:list-disc [&_p]:my-2 [&_table_td]:border [&_table_td]:p-1" dangerouslySetInnerHTML={{ __html: out.html }} />
  if (out.rows) return <>{out.rows.map((s) => (
    <section key={s.name} className="mb-4"><h3 className="mb-2 font-bold">{s.name}</h3>
      <div className="max-h-[50dvh] overflow-auto"><table className="text-sm"><tbody>{s.cells.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className="border border-line px-2 py-1 whitespace-nowrap">{c}</td>)}</tr>)}</tbody></table></div>
    </section>))}</>
  if (out.slides) return <div className="space-y-3"><p className="text-sm text-mute">Hanya teks slide (tanpa desain). Unduh untuk tampilan asli.</p>{out.slides.map((s, i) => <div key={i} className="panel p-4"><p className="eyebrow">Slide {i + 1}</p><p className="whitespace-pre-wrap">{s || '(tanpa teks)'}</p></div>)}</div>
  return <ul className="max-h-[55dvh] overflow-auto font-mono text-sm">{out.entries!.map((e) => <li key={e.name} className="flex justify-between gap-4 border-b border-line py-1"><span className="break-all">{e.name}</span><span className="shrink-0 text-mute">{e.dir ? 'folder' : e.size != null ? formatBytes(e.size) : ''}</span></li>)}</ul>
}

function Audio({ url }: { url: string }) {
  const ref = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [t, setT] = useState(0)
  const [d, setD] = useState(0)
  const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
  return (
    <div className="flex items-center gap-3 py-8">
      <audio ref={ref} src={url} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onTimeUpdate={(e) => setT(e.currentTarget.currentTime)} onLoadedMetadata={(e) => setD(e.currentTarget.duration)} />
      <button className="btn btn-primary" onClick={() => (playing ? ref.current!.pause() : ref.current!.play())} aria-label={playing ? 'Pause' : 'Play'}>{playing ? <Pause /> : <Play />}</button>
      <input type="range" className="flex-1 accent-electric" min={0} max={d || 0} step="0.1" value={t} onChange={(e) => (ref.current!.currentTime = +e.target.value)} aria-label="Posisi audio" />
      <span className="text-sm tabular-nums">{mmss(t)} / {mmss(d)}</span>
    </div>
  )
}

function Image({ url, name }: { url: string; name: string }) {
  const [zoom, setZoom] = useState(1)
  return (
    <>
      <div className="max-h-[60dvh] overflow-auto rounded-xl bg-black/30">
        <img src={url} alt={name} className="mx-auto max-w-none" style={zoom === 1 ? { maxWidth: '100%', maxHeight: '58dvh' } : { width: `${zoom * 100}%` }} />
      </div>
      <div className="mt-2 flex justify-center">
        <button className="icon-btn" disabled={zoom <= 1} onClick={() => setZoom(zoom - 0.5)} aria-label="Perkecil"><ZoomOut size={18} /></button>
        <button className="icon-btn" disabled={zoom >= 4} onClick={() => setZoom(zoom + 0.5)} aria-label="Perbesar"><ZoomIn size={18} /></button>
      </div>
    </>
  )
}

/** files = daftar tetangga untuk navigasi/slideshow gambar */
export function FilePreview({ file, files, onClose, onSelect }: { file: FileRow | null; files: FileRow[]; onClose: () => void; onSelect: (f: FileRow) => void }) {
  const { data } = useApp()
  const { url, error } = useSigned(file)
  const stage = useRef<HTMLDivElement>(null)
  const [slideshow, setSlideshow] = useState(false)
  const kind = file ? kindOf(file.file_type) : null
  const images = files.filter((f) => kindOf(f.file_type) === 'image')
  const step = (n: number) => file && images.length && onSelect(images[(images.findIndex((f) => f.id === file.id) + n + images.length) % images.length])

  useEffect(() => {
    if (!file) return
    try {
      const old: string[] = JSON.parse(localStorage.getItem('recent-opened') ?? '[]')
      localStorage.setItem('recent-opened', JSON.stringify([file.id, ...old.filter((i) => i !== file.id)].slice(0, 12)))
    } catch { /* penyimpanan diblokir */ }
  }, [file?.id])
  useEffect(() => { if (!file) setSlideshow(false) }, [file])
  useEffect(() => {
    if (!slideshow) return
    const t = setTimeout(() => step(1), 3000)
    return () => clearTimeout(t)
  }, [slideshow, file?.id])

  const tooBig = file && ['docx', 'xlsx', 'pptx', 'zip'].includes(kind!) && file.file_size > MAX_PARSE
  const info = !file ? null : [['Nama', file.file_name], ['Ekstensi', `.${file.file_type}`], ['Ukuran', formatBytes(file.file_size)], ['Diunggah', formatDate(file.uploaded_at)], ['Lokasi', ['My Projects', ...pathOf(data.folders, file.folder_id).map((f) => f.name)].join(' / ')]]

  return (
    <Modal open={!!file} onClose={onClose} title={file?.file_name ?? ''} wide>
      {file && (
        <>
          <div ref={(el) => { if (el) stage.current = el }} className="overflow-auto bg-surface [&:fullscreen]:p-6">
            {error ? <p>Tidak bisa membuka file: {error}</p> : !url ? <div className="skeleton h-64" /> :
              tooBig ? <p>File terlalu besar untuk dipratinjau di browser. Silakan unduh.</p> :
              kind === 'image' ? <Image key={file.id} url={url} name={file.file_name} /> :
              kind === 'pdf' ? <Suspense fallback={<div className="skeleton h-64" />}><PdfViewer url={url} /></Suspense> :
              kind === 'video' ? <video src={url} controls playsInline className="max-h-[60dvh] w-full rounded-xl bg-black" /> :
              kind === 'audio' ? <Audio key={file.id} url={url} /> :
              kind === 'rar' || kind === 'blend' ? <div className="py-10 text-center"><FileBox size={48} className="mx-auto mb-3 text-gold" /><p>Format .{file.file_type} tidak bisa dirender di browser.{kind === 'blend' && ' Unggah render PNG/JPG sebagai thumbnail proyek untuk menampilkannya.'} Unduh file asli untuk membukanya.</p></div> :
              <Parsedview key={file.id} file={file} url={url} />}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button className="btn btn-primary" onClick={() => downloadFile(file)}><Download size={16} />Download</button>
            {(kind === 'image' || kind === 'pdf' || kind === 'video') && <button className="btn" onClick={() => stage.current?.requestFullscreen?.()}><Maximize size={16} />Fullscreen</button>}
            {kind === 'image' && images.length > 1 && <>
              <button className="icon-btn" onClick={() => step(-1)} aria-label="Gambar sebelumnya"><ChevronLeft /></button>
              <button className="icon-btn" onClick={() => step(1)} aria-label="Gambar berikutnya"><ChevronRight /></button>
              <button className="btn" onClick={() => setSlideshow(!slideshow)}>{slideshow ? <Pause size={16} /> : <Play size={16} />}Slideshow</button>
            </>}
          </div>
          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">{info!.map(([k, v]) => <div key={k} className="contents"><dt className="text-mute">{k}</dt><dd className="break-all">{v}</dd></div>)}</dl>
        </>
      )}
    </Modal>
  )
}
