import { useEffect, useRef, useState, type ReactNode } from 'react'
import { NavLink, useLocation, Link, type Location } from 'react-router-dom'
import { motion, useScroll, AnimatePresence } from 'motion/react'
import { House, User, Sparkles, Briefcase, FolderTree, ChartColumn, Mail, Lock, Sun, Moon, Menu, AtSign, Code2, Link2 } from './icons'
import { useApp } from '../../hooks/useApp'
import { Modal, Skeleton, ErrorState } from '../common/ui'
import { configured } from '../../lib/supabase'

const links = [
  { to: '/', label: 'Home', icon: House }, { to: '/about', label: 'About', icon: User }, { to: '/skills', label: 'Skills', icon: Sparkles },
  { to: '/projects', label: 'Projects', icon: Briefcase }, { to: '/explorer', label: 'Explorer', icon: FolderTree },
  { to: '/analytics', label: 'Analytics', icon: ChartColumn }, { to: '/contact', label: 'Contact', icon: Mail },
]

export function Socials() {
  const { data: { profile: p } } = useApp()
  if (!p) return null
  return (
    <div className="flex gap-1">
      {p.instagram && <a className="icon-btn" href={`https://instagram.com/${p.instagram.replace('@', '')}`} target="_blank" rel="noreferrer" aria-label="Instagram" title="Instagram"><AtSign size={18} /></a>}
      {p.email && <a className="icon-btn" href={`mailto:${p.email}`} aria-label="Email" title="Email"><Mail size={18} /></a>}
      {p.github_url && <a className="icon-btn" href={p.github_url} target="_blank" rel="noreferrer" aria-label="GitHub" title="GitHub"><Code2 size={18} /></a>}
      {p.linkedin_url && <a className="icon-btn" href={p.linkedin_url} target="_blank" rel="noreferrer" aria-label="LinkedIn" title="LinkedIn"><Link2 size={18} /></a>}
    </div>
  )
}

function NavItem({ to, label, icon: Icon, onClick }: (typeof links)[number] & { onClick?: () => void }) {
  const { pathname } = useLocation()
  const active = to === '/' ? pathname === '/' : pathname.startsWith(to)
  return (
    <NavLink to={to} onClick={onClick} className={`relative flex min-h-11 items-center gap-3 rounded-full px-4 text-sm font-semibold ${active ? 'text-[#0b1424]' : 'text-mute hover:text-ink'}`}>
      {active && <motion.span layoutId="nav-active" className="absolute inset-0 rounded-full bg-electric" transition={{ type: 'spring', damping: 26, stiffness: 300 }} />}
      <Icon size={17} className="relative" /><span className="relative">{label}</span>
    </NavLink>
  )
}

// Halaman yang sedang keluar harus tetap merender URL lamanya, bukan URL tujuan
function Page({ section, render }: { section: string; render: (location: Location) => ReactNode }) {
  const location = useLocation()
  const own = useRef(location)
  if (location.pathname.split('/')[1] === section) own.current = location
  return render(own.current)
}

export function Layout({ render }: { render: (location: Location) => ReactNode }) {
  const { scrollYProgress } = useScroll()
  const { theme, toggleTheme, loading, error, reload } = useApp()
  const [menu, setMenu] = useState(false)
  const { pathname } = useLocation()
  const section = pathname.split('/')[1]
  useEffect(() => { scrollTo(0, 0) }, [section])
  const ThemeBtn = <button className="icon-btn" onClick={toggleTheme} aria-label="Ganti tema" title="Ganti tema">{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button>

  return (
    <>
      <motion.div className="fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-gold" style={{ scaleX: scrollYProgress }} />
      <aside className="glass fixed top-4 bottom-4 left-4 z-40 hidden w-52 flex-col overflow-y-auto rounded-[2rem] p-3 lg:flex">
        <Link to="/" className="mb-4 px-4 pt-2 font-cond text-4xl tracking-wide">RAIHAN<span className="text-gold">.</span></Link>
        <nav className="flex flex-col gap-0.5">{links.map((l) => <NavItem key={l.to} {...l} />)}</nav>
        <div className="mt-auto pt-3">
          <NavItem to="/admin" label="Admin" icon={Lock} />
          <div className="mt-2 flex flex-wrap items-center border-t border-line pt-2">{ThemeBtn}<Socials /></div>
        </div>
      </aside>
      <header className="glass sticky top-0 z-40 flex items-center justify-between px-4 py-1 lg:hidden">
        <Link to="/" className="font-cond text-3xl">RAIHAN<span className="text-gold">.</span></Link>
        <div className="flex">{ThemeBtn}<button className="icon-btn" onClick={() => setMenu(true)} aria-label="Buka menu"><Menu size={20} /></button></div>
      </header>
      <Modal open={menu} onClose={() => setMenu(false)} title="Menu">
        <nav className="grid gap-1">{[...links, { to: '/admin', label: 'Admin', icon: Lock }].map((l) => <NavItem key={l.to} {...l} onClick={() => setMenu(false)} />)}</nav>
        <div className="mt-3"><Socials /></div>
      </Modal>
      <nav className="glass fixed inset-x-3 bottom-3 z-40 flex justify-around rounded-full p-1 lg:hidden" aria-label="Navigasi bawah">
        {links.filter((l) => ['/', '/projects', '/explorer', '/analytics', '/contact'].includes(l.to)).map((l) => (
          <NavLink key={l.to} to={l.to} end={l.to === '/'} className={({ isActive }) => `grid min-h-12 min-w-14 place-items-center rounded-full text-[11px] ${isActive ? 'bg-electric text-[#0b1424]' : 'text-mute'}`}>
            <l.icon size={18} />{l.label}
          </NavLink>
        ))}
      </nav>
      <main className="mx-auto max-w-[90rem] px-4 pt-8 pb-28 sm:px-8 lg:pb-12 lg:pl-64">
        {!configured && <div role="alert" className="panel mb-6 border-gold p-4 text-sm">Supabase belum dikonfigurasi. Salin <code>.env.example</code> menjadi <code>.env</code>, isi URL dan anon key, lalu jalankan ulang. Panduan lengkap ada di README.</div>}
        {error ? <ErrorState message={`Data gagal dimuat: ${error}`} retry={reload} /> : loading ? <Skeleton /> : (
          <AnimatePresence mode="wait">
            <motion.div key={section} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.25 }}><Page section={section} render={render} /></motion.div>
          </AnimatePresence>
        )}
      </main>
    </>
  )
}
