import { lazy, Suspense } from 'react'
import { Link, Navigate, NavLink, Route, Routes } from 'react-router-dom'
import { LogOut, Plus } from 'lucide-react'
import { useApp } from '../hooks/useApp'
import { useActions } from '../hooks/useActions'
import { supabase } from '../lib/supabase'
import { Breadcrumb, ErrorState, Skeleton } from '../components/common/ui'
import { FileManager } from '../components/file-manager/FileManager'
import { FolderTree } from '../components/file-manager/FolderTree'
import { ManageProjects } from '../components/dashboard/ManageProjects'
import { ShowcaseManager } from '../components/showcase/ShowcaseManager'
import { ShowcaseGrid } from '../components/showcase/Showcase'
import { ManageProfile, WebsiteSettings } from '../components/dashboard/ProfileSettings'
import { CrudList } from '../components/dashboard/CrudList'
import { SKILL_ICONS, LEVELS } from '../components/common/skillIcons'
import { CountUp } from '../components/animations/motion'
import { formatBytes } from '../lib/filetypes'
import { useState } from 'react'

const AnalyticsView = lazy(() => import('../components/analytics/AnalyticsView'))
const TABS = [['', 'Overview'], ['projects', 'Manage Projects'], ['files', 'File Manager'], ['folders', 'Folder Manager'], ['showcase', 'Manage Showcase'], ['analytics', 'Project Analytics'], ['profile', 'Manage Profile'], ['skills', 'Manage Skills'], ['experience', 'Manage Experience'], ['settings', 'Website Settings']]

function Overview() {
  const { data } = useApp()
  const stats: [string, number, ((n: number) => string)?][] = [['Proyek', data.projects.length], ['Draft', data.projects.filter((p) => p.is_draft).length], ['File', data.files.length], ['Folder', data.folders.length], ['Storage', data.files.reduce((s, f) => s + f.file_size, 0), formatBytes]]
  return (
    <>
      <div className="mb-8 grid gap-4 md:grid-cols-[1.4fr_1fr]">
        <Link to="/admin/projects?new=1" className="showcase-card flex min-h-40 items-end justify-between rounded-3xl bg-navy p-6 text-cream"><span className="font-cond text-5xl">ADD NEW PROJECT</span><Plus size={44} className="text-gold" /></Link>
        <dl className="grid grid-cols-3 gap-x-3">{stats.map(([l, v, f]) => <div key={l} className="border-t border-line py-2"><dt className="text-xs text-mute">{l}</dt><dd className="font-cond text-4xl"><CountUp value={v} format={f} /></dd></div>)}</dl>
      </div>
      <h2 className="mb-4 text-2xl font-bold">Di Dashboard sekarang</h2>
      <ShowcaseGrid items={data.showcase} emptyHint="Aktifkan Show on Dashboard pada proyek, file, atau folder." />
    </>
  )
}

function Folders() {
  const { data } = useApp()
  const act = useActions()
  const [current, setCurrent] = useState<string | null>(null)
  const f = data.folders.find((x) => x.id === current)
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="panel p-3"><FolderTree current={current} onOpen={setCurrent} canEdit /></div>
      <div className="panel h-fit space-y-2 p-4">
        <p className="font-bold">{f?.name ?? 'My Projects (root)'}</p>
        <button className="btn w-full" onClick={() => act.createFolder(f?.id ?? null)}>{f ? 'Create Subfolder' : 'Create New Folder'}</button>
        {f && <>
          <button className="btn w-full" onClick={() => act.renameFolder(f)}>Rename Folder</button>
          <button className="btn w-full" onClick={() => act.toggleShowcase({ folder_id: f.id })}>{act.showcaseOf({ folder_id: f.id }) ? 'Hapus dari Dashboard' : 'Show on Dashboard'}</button>
          <Link className="btn w-full" to={`/admin/files/${f.id}`}>Buka isi / pindahkan</Link>
          <button className="btn btn-danger w-full" onClick={async () => { if (await act.removeFolder(f)) setCurrent(null) }}>Delete Folder</button>
        </>}
        <p className="text-xs text-mute">Seret folder ke folder lain untuk memindahkannya.</p>
      </div>
    </div>
  )
}

export default function Admin() {
  const { session, isAdmin, authReady, data } = useApp()
  if (!authReady) return <Skeleton />
  if (!session) return <Navigate to="/login" replace />
  // Proteksi di sini hanya untuk UI; keamanan sebenarnya ditegakkan RLS di server.
  if (!isAdmin) return <ErrorState message="Akun ini tidak terdaftar sebagai admin." retry={() => supabase.auth.signOut()} />
  return (
    <>
      <div className="flex items-center justify-between gap-3"><Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Admin' }]} /><button className="btn" onClick={() => supabase.auth.signOut()}><LogOut size={16} />Logout</button></div>
      <h1 className="mb-4 text-4xl font-bold">Admin Dashboard</h1>
      <nav className="mb-6 flex gap-1 overflow-x-auto pb-2">{TABS.map(([to, label]) => <NavLink key={to} to={`/admin${to && `/${to}`}`} end={!to} className={({ isActive }) => `btn shrink-0 ${isActive ? 'btn-primary' : ''}`}>{label}</NavLink>)}</nav>
      <Routes>
        <Route index element={<Overview />} />
        <Route path="projects" element={<ManageProjects />} />
        <Route path="files/:folderId?" element={<FileManager base="/admin/files" canEdit />} />
        <Route path="folders" element={<Folders />} />
        <Route path="showcase" element={<ShowcaseManager />} />
        <Route path="analytics" element={<Suspense fallback={<Skeleton />}><AnalyticsView /></Suspense>} />
        <Route path="profile" element={<ManageProfile />} />
        <Route path="skills" element={<CrudList table="skills" rows={data.skills as any} titleKey="name" noun="skill" fields={[
          { key: 'name', label: 'Nama', required: true }, { key: 'description', label: 'Deskripsi', type: 'textarea' },
          { key: 'kind', label: 'Jenis', type: 'select', options: { technical: 'Technical', personal: 'Personal' } },
          { key: 'level', label: 'Status kemampuan', type: 'select', options: LEVELS },
          { key: 'icon', label: 'Ikon', type: 'select', options: Object.fromEntries(Object.keys(SKILL_ICONS).map((k) => [k, k])) },
          { key: 'sort_order', label: 'Urutan', type: 'number' }]} />} />
        <Route path="experience" element={<>
          <h2 className="mb-3 text-xl font-bold">Experience</h2>
          <CrudList table="experiences" rows={data.experiences as any} titleKey="title" noun="pengalaman" fields={[
            { key: 'title', label: 'Judul', required: true }, { key: 'organization', label: 'Organisasi' }, { key: 'period', label: 'Periode' }, { key: 'description', label: 'Deskripsi', type: 'textarea' },
            { key: 'type', label: 'Jenis', type: 'select', options: { project: 'Project', organization: 'Organisasi', work: 'Kerja' } }, { key: 'sort_order', label: 'Urutan', type: 'number' }]} />
          <h2 className="mb-3 text-xl font-bold">Education</h2>
          <CrudList table="education" rows={data.education as any} titleKey="institution" noun="pendidikan" fields={[
            { key: 'institution', label: 'Institusi', required: true }, { key: 'program', label: 'Program studi' }, { key: 'period', label: 'Periode' }, { key: 'description', label: 'Deskripsi', type: 'textarea' }, { key: 'sort_order', label: 'Urutan', type: 'number' }]} />
        </>} />
        <Route path="settings" element={<WebsiteSettings />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </>
  )
}
