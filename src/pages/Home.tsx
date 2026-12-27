import { Link } from 'react-router-dom'
import { motion, useMotionValue, useScroll, useSpring, useTransform, useReducedMotion } from 'motion/react'
import { ArrowDown, ArrowRight } from 'lucide-react'
import { useApp } from '../hooks/useApp'
import { Magnetic, Reveal, SplitText } from '../components/animations/motion'
import { ShowcaseGrid, resolveItem } from '../components/showcase/Showcase'
import { Cover } from '../components/projects/ProjectCard'
import { Socials } from '../components/layout/Layout'
import { Empty } from '../components/common/ui'

export default function Home() {
  const { data } = useApp()
  const p = data.profile
  const reduce = useReducedMotion()
  const mx = useSpring(useMotionValue(0), { stiffness: 60, damping: 20 })
  const my = useSpring(useMotionValue(0), { stiffness: 60, damping: 20 })
  const mx2 = useTransform(mx, (v) => -v * 1.6), my2 = useTransform(my, (v) => -v * 1.6)
  const { scrollY } = useScroll()
  const parallax = useTransform(scrollY, [0, 700], [0, reduce ? 0 : 90])
  if (!p) return <Empty title="Profil belum tersedia" hint="Jalankan 003_seed.sql di Supabase, atau isi lewat Admin." />

  const hero = data.showcase.find((s) => s.is_hero)
  const heroProject = data.projects.find((x) => x.id === hero?.project_id)
  const featured = data.showcase.filter((s) => s.is_featured && !s.is_hero).map((s) => resolveItem(data, s)).filter((x) => x !== null)
  const rest = data.showcase.filter((s) => !s.is_featured && !s.is_hero)
  const [first, ...others] = p.full_name.split(' ')

  return (
    <>
      <section className="relative isolate grid min-h-[calc(100dvh-9rem)] items-center gap-8 lg:grid-cols-[1.5fr_1fr]"
        onPointerMove={(e) => { if (reduce || e.pointerType !== 'mouse') return; mx.set((e.clientX / innerWidth - 0.5) * 24); my.set((e.clientY / innerHeight - 0.5) * 24) }}>
        <div className="aurora -z-10 top-0 left-0 size-72 bg-electric" />
        <div className="aurora -z-10 right-0 bottom-0 size-80 bg-navy !opacity-70" style={{ animationDelay: '-7s' }} />
        <div>
          <p className="chip mb-5 inline-flex items-center gap-2"><span className="size-2 rounded-full bg-gold" />{p.status_text}</p>
          <h1 className="font-cond !tracking-normal">
            <SplitText text={first} className="block text-[clamp(5rem,17vw,13rem)] leading-[.9]" />
            <SplitText text={others.join(' ')} delay={0.15} className="block text-[clamp(2.4rem,7vw,5.5rem)] leading-none text-[var(--hl)]" />
          </h1>
          <p className="mt-5 font-head text-xl font-medium sm:text-2xl">{p.headline}</p>
          <p className="mt-2 max-w-xl text-mute">“{p.tagline}”</p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Magnetic><Link className="btn btn-primary" to="/projects">Explore My Projects<ArrowRight size={17} /></Link></Magnetic>
            <Magnetic><Link className="btn" to="/about">About Me</Link></Magnetic>
            <Socials />
          </div>
        </div>
        <motion.div style={{ y: parallax }} className="relative mx-auto w-full max-w-sm">
          <motion.div style={{ x: mx, y: my, borderRadius: '50% 50% 2rem 2rem / 37.5% 37.5% 2rem 2rem' }} className="aspect-[3/4] overflow-hidden border border-line bg-navy">
            {p.avatar_url ? <img src={p.avatar_url} alt={`Foto ${p.full_name}`} className="h-full w-full object-cover" />
              : <div className="grid h-full place-items-center font-cond text-[9rem] text-cream/70">{p.full_name.split(' ').map((w) => w[0]).join('')}</div>}
          </motion.div>
          <motion.span style={{ x: mx2, y: my2 }} className="glass absolute top-1/4 left-0 rounded-full px-4 py-2 font-mono text-sm">&lt;code/&gt;</motion.span>
          <motion.span style={{ x: my2, y: mx2 }} className="absolute right-0 bottom-10 rounded-full bg-gold px-4 py-2 text-sm font-semibold text-[#14263f]">Design + Build</motion.span>
        </motion.div>
        <motion.a href="#showcase" onClick={(e) => { e.preventDefault(); document.getElementById('showcase')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }) }}
          className="hidden items-center gap-2 text-sm text-mute lg:flex" animate={{ y: [0, 7, 0] }} transition={{ repeat: Infinity, duration: 2 }}><ArrowDown size={16} />Scroll</motion.a>
      </section>

      <div id="showcase" className="scroll-mt-6 pt-16">
        {heroProject && hero && (
          <Reveal className="mb-16">
            <p className="eyebrow">Hero Project</p>
            <Link to={`/projects/${heroProject.id}`} className="showcase-card panel block p-3">
              <Cover project={heroProject} large />
              <div className="p-4"><h2 className="text-3xl font-bold sm:text-5xl">{hero.title || heroProject.title}</h2><p className="mt-2 max-w-2xl text-mute">{hero.description || heroProject.description}</p></div>
            </Link>
          </Reveal>
        )}
        {featured.length > 0 && (
          <section className="mb-16">
            <p className="eyebrow">Pinned</p><h2 className="mb-6 text-3xl font-bold sm:text-5xl">Featured Projects</h2>
            <ShowcaseGrid items={featured.map((f) => f.item)} />
          </section>
        )}
        <section>
          <p className="eyebrow">Selected work</p><h2 className="mb-6 text-3xl font-bold sm:text-5xl">Showcase</h2>
          <ShowcaseGrid items={rest} />
        </section>
      </div>
    </>
  )
}
