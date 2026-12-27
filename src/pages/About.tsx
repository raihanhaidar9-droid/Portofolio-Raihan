import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Plus } from 'lucide-react'
import { useApp } from '../hooks/useApp'
import { PageHead, Empty } from '../components/common/ui'
import { Reveal } from '../components/animations/motion'
import { SkillList } from './Skills'

function Timeline({ rows }: { rows: { id: string; title: string; sub: string; body: string }[] }) {
  const [open, setOpen] = useState<string | null>(null)
  if (!rows.length) return <Empty title="Belum ada data" />
  return (
    <ol className="ml-2 border-l border-line">
      {rows.map((r) => (
        <li key={r.id} className="relative pb-6 pl-6">
          <span className="absolute top-4 -left-[7px] size-3 rounded-full bg-gold" />
          <button className="flex min-h-11 w-full items-center justify-between gap-3 text-left" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)}>
            <span><span className="block font-head text-xl font-bold">{r.title}</span><span className="text-sm text-mute">{r.sub}</span></span>
            <motion.span animate={{ rotate: open === r.id ? 45 : 0 }}><Plus size={18} /></motion.span>
          </button>
          <AnimatePresence>{open === r.id && <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden whitespace-pre-line text-mute">{r.body || 'Deskripsi belum diisi.'}</motion.p>}</AnimatePresence>
        </li>
      ))}
    </ol>
  )
}

export default function About() {
  const { data } = useApp()
  const p = data.profile
  const orgs = data.experiences.filter((e) => e.type === 'organization')
  const journey = data.experiences.filter((e) => e.type !== 'organization')
  return (
    <>
      <PageHead eyebrow="About Me" title="Belajar lewat setiap proyek." />
      <div className="grid gap-12 lg:grid-cols-[1.3fr_1fr]">
        <Reveal><p className="whitespace-pre-line text-lg leading-8">{p?.bio}</p></Reveal>
        <Reveal delay={0.1} className="panel h-fit p-6">
          <h2 className="mb-3 text-xl font-bold">Personal Strengths</h2>
          {p?.strengths.map((s, i) => <p key={s} className="flex items-baseline gap-4 border-t border-line py-3"><span className="font-cond text-2xl text-[var(--hl)]">{String(i + 1).padStart(2, '0')}</span>{s}</p>)}
        </Reveal>
      </div>
      <div className="mt-16 grid gap-12 md:grid-cols-2">
        <section><h2 className="mb-6 text-3xl font-bold">Education</h2><Timeline rows={data.education.map((e) => ({ id: e.id, title: e.institution, sub: [e.program, e.period].filter(Boolean).join(' · '), body: e.description }))} /></section>
        <section><h2 className="mb-6 text-3xl font-bold">Organization</h2><Timeline rows={orgs.map((e) => ({ id: e.id, title: e.title, sub: [e.organization, e.period].filter(Boolean).join(' · '), body: e.description }))} /></section>
      </div>
      <section className="mt-12"><h2 className="mb-6 text-3xl font-bold">Learning Journey</h2><Timeline rows={journey.map((e) => ({ id: e.id, title: e.title, sub: [e.organization, e.period].filter(Boolean).join(' · '), body: e.description }))} /></section>
      <section className="mt-12"><h2 className="mb-6 text-3xl font-bold">Technical Skills</h2><SkillList kind="technical" /></section>
      <section className="mt-12"><h2 className="mb-6 text-3xl font-bold">Personal Skills</h2><SkillList kind="personal" /></section>
    </>
  )
}
