import { useEffect, useRef, useState, type ReactNode } from 'react'
import { motion, useInView, useMotionValue, useReducedMotion, useSpring, animate } from 'motion/react'

export const Reveal = ({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) => (
  <motion.div className={className} initial={{ opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }}
    transition={{ duration: 0.55, delay, ease: [0.2, 0.7, 0.2, 1] }}>{children}</motion.div>
)

export function SplitText({ text, className, delay = 0 }: { text: string; className?: string; delay?: number }) {
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {text.split(' ').map((w, i) => (
          <span key={i} className="mr-[.22em] inline-block overflow-hidden align-bottom">
            <motion.span className="inline-block" initial={{ y: '105%' }} animate={{ y: 0 }} transition={{ delay: delay + i * 0.09, duration: 0.7, ease: [0.2, 0.7, 0.2, 1] }}>{w}</motion.span>
          </span>
        ))}
      </span>
    </span>
  )
}

export function Magnetic({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion()
  const x = useSpring(useMotionValue(0), { stiffness: 250, damping: 18 })
  const y = useSpring(useMotionValue(0), { stiffness: 250, damping: 18 })
  return (
    <motion.span className="inline-block" style={{ x, y }}
      onPointerMove={(e) => {
        if (reduce || e.pointerType !== 'mouse') return
        const r = e.currentTarget.getBoundingClientRect()
        x.set((e.clientX - r.left - r.width / 2) * 0.2); y.set((e.clientY - r.top - r.height / 2) * 0.2)
      }}
      onPointerLeave={() => { x.set(0); y.set(0) }}>{children}</motion.span>
  )
}

export function Tilt({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion()
  const rx = useSpring(0, { stiffness: 200, damping: 20 })
  const ry = useSpring(0, { stiffness: 200, damping: 20 })
  return (
    <motion.div className={className} style={{ rotateX: rx, rotateY: ry, transformPerspective: 900 }}
      onPointerMove={(e) => {
        if (reduce || e.pointerType !== 'mouse') return
        const r = e.currentTarget.getBoundingClientRect()
        ry.set(((e.clientX - r.left) / r.width - 0.5) * 6); rx.set(-((e.clientY - r.top) / r.height - 0.5) * 6)
      }}
      onPointerLeave={() => { rx.set(0); ry.set(0) }}>{children}</motion.div>
  )
}

export function CountUp({ value, format = String }: { value: number; format?: (n: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const seen = useInView(ref, { once: true })
  const reduce = useReducedMotion()
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!seen) return
    if (reduce) { setN(value); return }
    const c = animate(0, value, { duration: 1, onUpdate: (v) => setN(Math.round(v)) })
    return () => c.stop()
  }, [seen, value, reduce])
  return <span ref={ref}>{format(n)}</span>
}
