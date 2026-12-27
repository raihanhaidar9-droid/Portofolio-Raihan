import { useState } from 'react'
import { useApp } from '../hooks/useApp'
import { PageHead } from '../components/common/ui'
import { Socials } from '../components/layout/Layout'

export default function Contact() {
  const { data: { profile: p }, toast } = useApp()
  const [name, setName] = useState(''), [msg, setMsg] = useState('')
  return (
    <>
      <PageHead eyebrow="Contact" title="Mari terhubung." />
      <div className="grid gap-10 lg:grid-cols-2">
        <div>
          <a className="u-line font-head text-2xl font-bold break-all sm:text-4xl" href={`mailto:${p?.email}`}>{p?.email}</a>
          <p className="mt-4 text-mute">Instagram: @{p?.instagram.replace('@', '')}</p>
          <div className="mt-4 flex gap-2"><button className="btn" onClick={() => navigator.clipboard.writeText(p?.email ?? '').then(() => toast('Email disalin'))}>Salin email</button><Socials /></div>
        </div>
        <form className="panel space-y-4 p-6" onSubmit={(e) => { e.preventDefault(); location.href = `mailto:${p?.email}?subject=${encodeURIComponent(`Halo dari ${name}`)}&body=${encodeURIComponent(msg)}` }}>
          <label className="block"><span className="label">Nama</span><input className="field" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label className="block"><span className="label">Pesan</span><textarea className="field" required rows={5} maxLength={1500} value={msg} onChange={(e) => setMsg(e.target.value)} /></label>
          <button className="btn btn-primary">Buka di aplikasi email</button>
          <p className="text-xs text-mute">Pesan dikirim lewat aplikasi email Anda; website tidak menyimpannya.</p>
        </form>
      </div>
    </>
  )
}
