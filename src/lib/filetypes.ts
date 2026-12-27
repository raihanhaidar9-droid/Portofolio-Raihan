export const MAX_FILE_BYTES = 50 * 1024 * 1024 // samakan dengan 001_schema.sql & 002_security.sql
export const MAX_MEDIA_BYTES = 5 * 1024 * 1024

export type Kind = 'image' | 'pdf' | 'video' | 'audio' | 'code' | 'text' | 'docx' | 'xlsx' | 'pptx' | 'zip' | 'rar' | 'blend'

const CODE: Record<string, string> = { html: 'xml', htm: 'xml', xml: 'xml', css: 'css', js: 'javascript', jsx: 'javascript', ts: 'typescript', tsx: 'typescript', py: 'python', php: 'php', java: 'java', c: 'c', h: 'c', cpp: 'cpp', hpp: 'cpp', cc: 'cpp', dart: 'dart', sql: 'sql', json: 'json' }
const MIME: Record<string, string> = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml', mp4: 'video/mp4', mp3: 'audio/mpeg', zip: 'application/zip', rar: 'application/vnd.rar', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' }

export const ALLOWED = [...Object.keys(CODE), 'txt', 'md', ...Object.keys(MIME), 'blend']
export const extOf = (name: string) => (name.includes('.') ? name.split('.').pop()!.toLowerCase() : '')
export const languageOf = (ext: string) => CODE[ext]
// HTML/SVG/kode disimpan sebagai text/plain supaya tidak dieksekusi saat URL file dibuka langsung
export const mimeOf = (ext: string) => MIME[ext] ?? (ext in CODE || ext === 'txt' || ext === 'md' ? 'text/plain;charset=utf-8' : 'application/octet-stream')

export function kindOf(ext: string): Kind {
  if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(ext)) return 'image'
  if (ext in CODE) return 'code'
  if (ext === 'txt' || ext === 'md') return 'text'
  if (ext === 'mp4') return 'video'
  if (ext === 'mp3') return 'audio'
  return ext as Kind
}
export const previewable = (ext: string) => !['rar', 'blend'].includes(ext)

export function validateFile(file: { name: string; size: number }): string | null {
  if (!ALLOWED.includes(extOf(file.name))) return `Tipe file .${extOf(file.name) || '?'} tidak didukung`
  if (file.size > MAX_FILE_BYTES) return `Ukuran melebihi ${formatBytes(MAX_FILE_BYTES)}`
  if (/[/\\]/.test(file.name) || file.name.length > 255) return 'Nama file tidak valid'
  return null
}
export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`
  const u = ['KB', 'MB', 'GB']; let i = -1
  do { n /= 1024; i++ } while (n >= 1024 && i < u.length - 1)
  return `${n.toFixed(n < 10 ? 1 : 0)} ${u[i]}`
}
export const formatDate = (s: string | null) => (s ? new Date(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '—')
