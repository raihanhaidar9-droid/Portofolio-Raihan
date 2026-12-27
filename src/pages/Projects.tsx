import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useApp } from '../hooks/useApp'
import { PageHead, Empty } from '../components/common/ui'
import { ProjectCard, STATUS, categoryName } from '../components/projects/ProjectCard'

export default function Projects() {
  const { data } = useApp()
  const [q, setQ] = useState(''), [cat, setCat] = useState(''), [year, setYear] = useState(''), [status, setStatus] = useState('')
  const [sort, setSort] = useState('new'), [limit, setLimit] = useState(9)
  const years = [...new Set(data.projects.flatMap((p) => (p.project_year ? [p.project_year] : [])))].sort((a, b) => b - a)
  const list = data.projects
    .filter((p) => !p.is_draft && (!cat || p.category === cat) && (!year || String(p.project_year) === year) && (!status || p.status === status))
    .filter((p) => [p.title, p.description, categoryName(data.categories, p.category), ...p.tags, ...p.technologies].join(' ').toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => sort === 'name' ? a.title.localeCompare(b.title) : (b.project_date ?? String(b.project_year ?? '')).localeCompare(a.project_date ?? String(a.project_year ?? '')))
  return (
    <>
      <PageHead eyebrow="Projects" title="Arsip karya dan tugas." />
      <div className="mb-6 grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
        <input className="field" type="search" placeholder="Cari proyek, tag, teknologi" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari proyek" />
        <select className="field" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Kategori"><option value="">Semua kategori</option>{data.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <select className="field" value={year} onChange={(e) => setYear(e.target.value)} aria-label="Tahun"><option value="">Semua tahun</option>{years.map((y) => <option key={y}>{y}</option>)}</select>
        <select className="field" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status"><option value="">Semua status</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <select className="field" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Urutkan"><option value="new">Terbaru</option><option value="name">Nama A–Z</option></select>
      </div>
      {!list.length ? <Empty title="Tidak ada proyek yang cocok" hint="Ubah kata kunci atau filter." /> : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {list.slice(0, limit).map((p) => <motion.div layout key={p.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9 }}><ProjectCard project={p} /></motion.div>)}
          </AnimatePresence>
        </div>
      )}
      {list.length > limit && <div className="mt-6 text-center"><button className="btn" onClick={() => setLimit(limit + 9)}>Muat lebih banyak</button></div>}
    </>
  )
}
