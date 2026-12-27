import { useApp } from '../hooks/useApp'
import { PageHead, Empty } from '../components/common/ui'
import { Reveal } from '../components/animations/motion'
import { SKILL_ICONS, LEVELS } from '../components/common/skillIcons'
import type { Skill } from '../types'

const ORDER = ['learning', 'practicing', 'applied']

export function SkillList({ kind }: { kind: Skill['kind'] }) {
  const { data } = useApp()
  const list = data.skills.filter((s) => s.kind === kind)
  if (!list.length) return <Empty title="Belum ada skill" />
  return (
    <div className="grid gap-x-10 sm:grid-cols-2">
      {list.map((s, i) => {
        const Icon = SKILL_ICONS[s.icon as keyof typeof SKILL_ICONS] ?? SKILL_ICONS.sparkles
        return (
          <Reveal key={s.id} delay={(i % 2) * 0.08} className="group flex gap-4 border-t border-line py-5">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-navy text-cream transition-transform group-hover:-rotate-6"><Icon size={20} /></span>
            <div className="flex-1">
              <h3 className="text-lg font-bold">{s.name}</h3>
              {s.description && <p className="text-sm text-mute">{s.description}</p>}
              <div className="mt-2 flex items-center gap-2 text-xs text-mute">
                {s.level !== 'unspecified' && <span className="flex gap-1" aria-hidden>{ORDER.map((l, n) => <span key={l} className={`h-1.5 w-6 rounded-full ${n <= ORDER.indexOf(s.level) ? 'bg-electric' : 'bg-line'}`} />)}</span>}
                {s.level === 'unspecified' ? (kind === 'technical' ? 'Kemampuan teknis' : 'Kemampuan personal') : LEVELS[s.level]}
              </div>
            </div>
          </Reveal>
        )
      })}
    </div>
  )
}

export default function Skills() {
  const { data } = useApp()
  return (
    <>
      <PageHead eyebrow="Skills & Experience" title="Yang saya pelajari dan kerjakan." />
      <h2 className="mb-4 text-3xl font-bold">Technical</h2><SkillList kind="technical" />
      <h2 className="mt-12 mb-4 text-3xl font-bold">Personal</h2><SkillList kind="personal" />
      <h2 className="mt-12 mb-4 text-3xl font-bold">Experience</h2>
      {data.experiences.map((e, i) => (
        <Reveal key={e.id} className="flex gap-6 border-t border-line py-6">
          <span className="font-cond text-5xl text-[var(--hl)]">{String(i + 1).padStart(2, '0')}</span>
          <div><h3 className="text-2xl font-bold">{e.title}</h3><p className="text-sm text-mute">{[e.organization, e.period].filter(Boolean).join(' · ')}</p>{e.description && <p className="mt-2 max-w-2xl whitespace-pre-line">{e.description}</p>}</div>
        </Reveal>
      ))}
    </>
  )
}
