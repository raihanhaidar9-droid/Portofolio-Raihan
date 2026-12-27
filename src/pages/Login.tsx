import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useApp } from '../hooks/useApp'
import { supabase, configured } from '../lib/supabase'
import { PageHead } from '../components/common/ui'

export default function Login() {
  const { session } = useApp()
  const [error, setError] = useState(''), [busy, setBusy] = useState(false)
  if (session) return <Navigate to="/admin" replace />
  return (
    <div className="mx-auto max-w-md">
      <PageHead eyebrow="Admin" title="Masuk" crumb="Login" />
      <form className="panel space-y-4 p-6" onSubmit={async (e) => {
        e.preventDefault()
        const f = new FormData(e.currentTarget)
        setBusy(true); setError('')
        const { error } = await supabase.auth.signInWithPassword({ email: String(f.get('email')), password: String(f.get('password')) })
        if (error) setError(error.message === 'Invalid login credentials' ? 'Email atau password salah' : error.message)
        setBusy(false)
      }}>
        <label className="block"><span className="label">Email</span><input name="email" type="email" className="field" autoComplete="username" required /></label>
        <label className="block"><span className="label">Password</span><input name="password" type="password" className="field" autoComplete="current-password" required /></label>
        {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
        <button className="btn btn-primary w-full" disabled={busy || !configured}>{busy ? 'Memeriksa…' : 'Login'}</button>
      </form>
    </div>
  )
}
