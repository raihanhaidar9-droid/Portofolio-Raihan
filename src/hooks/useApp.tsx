import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import type { Session } from '@supabase/supabase-js'
import { supabase, configured } from '../lib/supabase'
import { loadAll } from '../lib/api'
import type { SiteData } from '../types'

const empty: SiteData = { profile: null, settings: null, categories: [], folders: [], projects: [], files: [], showcase: [], skills: [], experiences: [], education: [] }
type Toast = { id: number; text: string; error?: boolean }
interface App {
  data: SiteData; loading: boolean; error: string | null; reload: () => Promise<void>
  session: Session | null; isAdmin: boolean; authReady: boolean
  theme: 'dark' | 'light'; toggleTheme: () => void
  toast: (text: string, error?: boolean) => void
  /** jalankan aksi tulis: tampilkan hasil, lalu muat ulang data */
  run: (fn: () => Promise<unknown>, ok?: string) => Promise<boolean>
}
const Ctx = createContext<App>(null!)
export const useApp = () => useContext(Ctx)

const readTheme = () => { try { return localStorage.getItem('theme') as 'dark' | 'light' | null } catch { return null } }

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState(empty)
  const [loading, setLoading] = useState(configured)
  const [error, setError] = useState<string | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [isAdmin, setAdmin] = useState(false)
  const [authReady, setAuthReady] = useState(false)
  const [chosen, setChosen] = useState(readTheme)
  const [toasts, setToasts] = useState<Toast[]>([])
  const theme = chosen ?? data.settings?.default_theme ?? 'dark'

  useEffect(() => { document.documentElement.dataset.theme = theme }, [theme])
  useEffect(() => { if (data.settings) document.title = data.settings.site_title }, [data.settings])

  const reload = useCallback(async () => {
    if (!configured) return
    try { setData(await loadAll()); setError(null) }
    catch (e) { setError((e as Error).message) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => {
    if (!configured) { setAuthReady(true); return }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); if (!data.session) setAuthReady(true) })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  const uid = session?.user.id
  useEffect(() => {
    let stale = false
    if (!uid) { setAdmin(false); reload(); return }
    setAuthReady(false)
    supabase.from('admins').select('user_id').eq('user_id', uid).maybeSingle().then(({ data }) => {
      if (stale) return
      setAdmin(Boolean(data)); setAuthReady(true); reload()
    })
    return () => { stale = true }
  }, [uid, reload])

  const toast = useCallback((text: string, isError = false) => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, text, error: isError }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), isError ? 7000 : 3500)
  }, [])

  const run = useCallback(async (fn: () => Promise<unknown>, ok?: string) => {
    try { await fn(); await reload(); if (ok) toast(ok); return true }
    catch (e) { toast((e as Error).message, true); await reload(); return false }
  }, [reload, toast])

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    setChosen(next)
    try { localStorage.setItem('theme', next) } catch { /* mode privat */ }
  }

  return (
    <Ctx.Provider value={{ data, loading, error, reload, session, isAdmin, authReady, theme, toggleTheme, toast, run }}>
      {children}
      <div className="fixed right-4 bottom-24 z-[80] flex max-w-[calc(100vw-2rem)] flex-col gap-2 lg:bottom-4" aria-live="polite">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div key={t.id} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }}
              className={`glass rounded-2xl border-l-4 px-4 py-3 text-sm ${t.error ? '!border-l-red-500' : '!border-l-gold'}`}>{t.text}</motion.div>
          ))}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  )
}
