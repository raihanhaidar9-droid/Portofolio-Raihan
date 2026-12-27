import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Tooltip, Legend } from 'chart.js'
import { Bar, Line, Doughnut } from 'react-chartjs-2'
import { useReducedMotion } from 'motion/react'
import { useApp } from '../../hooks/useApp'
import { CountUp, Reveal } from '../animations/motion'
import { Empty } from '../common/ui'
import { STATUS, categoryName } from '../projects/ProjectCard'
import { formatBytes, formatDate } from '../../lib/filetypes'
import type { FileRow, Project } from '../../types'

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Tooltip, Legend)

export default function AnalyticsView() {
  const { data, theme, isAdmin } = useApp()
  const reduce = useReducedMotion()
  const [year, setYear] = useState('')
  const projects = data.projects.filter((p) => !p.is_draft)
  // tahun file = tahun proyek induknya; tanpa proyek = tahun upload
  const fileYear = (f: FileRow) => data.projects.find((p) => p.id === f.project_id)?.project_year ?? new Date(f.uploaded_at).getFullYear()
  const projectYear = (p: Project) => (p.project_year ? String(p.project_year) : 'none')
  const years = [...new Set([...projects.flatMap((p) => (p.project_year ? [String(p.project_year)] : [])), ...data.files.map((f) => String(fileYear(f)))])].sort()
  const shown = projects.filter((p) => !year || projectYear(p) === year)
  const files = data.files.filter((f) => !year || String(fileYear(f)) === year)
  const undated = projects.filter((p) => !p.project_year).length

  const ink = theme === 'dark' ? '#AAB5C5' : '#526178'
  const grid = theme === 'dark' ? 'rgba(170,181,197,.15)' : 'rgba(25,56,92,.12)'
  const axes = { x: { ticks: { color: ink }, grid: { display: false } }, y: { beginAtZero: true, ticks: { color: ink, precision: 0 }, grid: { color: grid } } }
  const base = { responsive: true, maintainAspectRatio: false, animation: reduce ? (false as const) : { duration: 900 }, plugins: { legend: { display: false } } }

  const perYear = years.map((y) => projects.filter((p) => projectYear(p) === y).length)
  const running = perYear.reduce<number[]>((a, n) => [...a, (a.at(-1) ?? 0) + n], [])
  const cats = [...data.categories.map((c) => ({ label: c.name, n: shown.filter((p) => p.category === c.id).length })), { label: 'Tanpa kategori', n: shown.filter((p) => !p.category).length }].filter((c) => c.n)
  const statusKeys = Object.keys(STATUS) as (keyof typeof STATUS)[]
  // aktivitas upload per bulan (tanggal upload)
  const months = new Map<string, number>()
  for (const f of [...files].sort((a, b) => a.uploaded_at.localeCompare(b.uploaded_at))) {
    const k = new Date(f.uploaded_at).toLocaleDateString('id-ID', { month: 'short', year: '2-digit' })
    months.set(k, (months.get(k) ?? 0) + 1)
  }

  const stats: [string, number, ((n: number) => string)?][] = [
    ['Total Projects', shown.length], ['Uploaded Files', files.length], ['Folders', data.folders.length],
    ['Storage Used', files.reduce((s, f) => s + f.file_size, 0), formatBytes],
    ['Completed', shown.filter((p) => p.status === 'completed').length], ['In Progress', shown.filter((p) => p.status === 'in_progress').length], ['Archived', shown.filter((p) => p.status === 'archived').length],
  ]
  const card = (title: string, chart: React.ReactNode, empty: boolean, label: string, span = '') => (
    <Reveal className={`panel p-5 ${span}`}>
      <h2 className="mb-3 text-lg font-bold">{title}</h2>
      <div className="h-64" role="img" aria-label={label}>{empty ? <p className="pt-20 text-center text-sm text-mute">Belum ada data.</p> : chart}</div>
    </Reveal>
  )
  const timelineYears = [...new Set(shown.map(projectYear))].sort((a, b) => (a === 'none' ? 1 : b === 'none' ? -1 : b.localeCompare(a)))

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <select className="field !w-auto" value={year} onChange={(e) => setYear(e.target.value)} aria-label="Pilih tahun"><option value="">Semua tahun</option>{years.map((y) => <option key={y}>{y}</option>)}</select>
        <p className="text-xs text-mute">{isAdmin ? 'Angka admin mencakup semua file (draft proyek tidak dihitung).' : 'Angka hanya mencakup materi publik.'} Total folder berlaku untuk semua tahun.</p>
      </div>
      {undated > 0 && <p className="panel mb-4 p-3 text-sm">{undated} proyek belum punya tahun, sehingga tidak muncul di grafik tahunan.{isAdmin && <> <Link className="text-link underline" to="/admin/projects">Lengkapi di Manage Projects</Link>.</>}</p>}
      <dl className="mb-4 grid grid-cols-2 gap-x-4 sm:grid-cols-4 xl:grid-cols-7">
        {stats.map(([label, v, fmt]) => <div key={label} className="border-t border-line py-3"><dt className="text-xs text-mute">{label}</dt><dd className="font-cond text-5xl"><CountUp key={`${year}-${v}`} value={v} format={fmt} /></dd></div>)}
      </dl>
      <div className="grid gap-4 lg:grid-cols-2">
        {card('Proyek per tahun', <Bar data={{ labels: years, datasets: [{ label: 'Proyek', data: perYear, backgroundColor: '#6C9EFF', borderRadius: 8, maxBarThickness: 56 }] }} options={{ ...base, scales: axes }} />, !perYear.some(Boolean), `Proyek per tahun: ${years.map((y, i) => `${y} ${perYear[i]}`).join(', ')}`)}
        {card('Pertumbuhan kumulatif', <Line data={{ labels: years, datasets: [{ label: 'Total proyek', data: running, borderColor: '#D8B56D', backgroundColor: '#D8B56D', tension: 0.3 }] }} options={{ ...base, scales: axes }} />, !perYear.some(Boolean), 'Grafik garis total proyek kumulatif per tahun')}
        {card('Distribusi kategori', <Bar data={{ labels: cats.map((c) => c.label), datasets: [{ label: 'Proyek', data: cats.map((c) => c.n), backgroundColor: '#6C9EFF', borderRadius: 6 }] }} options={{ ...base, indexAxis: 'y', scales: { x: { ...axes.y }, y: { ...axes.x } } }} />, !cats.length, cats.map((c) => `${c.label} ${c.n}`).join(', '))}
        {card('Status proyek', <Doughnut data={{ labels: statusKeys.map((k) => STATUS[k]), datasets: [{ data: statusKeys.map((k) => shown.filter((p) => p.status === k).length), backgroundColor: ['#D8B56D', '#6C9EFF', '#7b879b'], borderWidth: 0 }] }} options={{ ...base, plugins: { legend: { position: 'bottom', labels: { color: ink } } } }} />, !shown.length, 'Distribusi status proyek')}
        {card('Aktivitas upload', <Line data={{ labels: [...months.keys()], datasets: [{ label: 'File diunggah', data: [...months.values()], borderColor: '#6C9EFF', backgroundColor: '#6C9EFF', tension: 0.3 }] }} options={{ ...base, scales: axes }} />, !months.size, 'File diunggah per bulan', 'lg:col-span-2')}
      </div>
      <h2 className="mt-12 mb-4 text-3xl font-bold">Project Timeline</h2>
      {!shown.length && <Empty title="Belum ada proyek pada pilihan ini" />}
      {timelineYears.map((y) => (
        <Reveal key={y} className="grid gap-2 border-t border-line py-5 sm:grid-cols-[10rem_1fr]">
          <p className="font-cond text-5xl text-[var(--hl)]">{y === 'none' ? '—' : y}</p>
          <ul>{shown.filter((p) => projectYear(p) === y).sort((a, b) => (a.project_date ?? '').localeCompare(b.project_date ?? '')).map((p) => (
            <li key={p.id} className="py-1.5"><Link to={`/projects/${p.id}`} className="u-line font-semibold">{p.title}</Link>
              <span className="block text-xs text-mute">{categoryName(data.categories, p.category)} · {STATUS[p.status]}{p.project_date && ` · ${formatDate(p.project_date)}`}{p.technologies.length > 0 && ` · ${p.technologies.join(', ')}`}</span></li>
          ))}</ul>
        </Reveal>
      ))}
    </>
  )
}
