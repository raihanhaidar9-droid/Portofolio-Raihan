import { useState } from 'react'
import { Download } from 'lucide-react'
import { useApp } from '../../hooks/useApp'
import { update, uploadMedia, removeMedia, loadAll } from '../../lib/api'
import { CrudList } from './CrudList'

export function ManageProfile() {
  const { data: { profile: p }, run } = useApp()
  const [busy, setBusy] = useState(false)
  if (!p) return <p>Tabel profiles kosong. Jalankan 003_seed.sql.</p>
  const fields = [['full_name', 'Nama'], ['headline', 'Headline'], ['tagline', 'Tagline'], ['status_text', 'Status'], ['email', 'Email'], ['instagram', 'Instagram (tanpa @)'], ['github_url', 'URL GitHub'], ['linkedin_url', 'URL LinkedIn']] as const
  return (
    <form className="panel grid gap-4 p-5 sm:grid-cols-2" onSubmit={async (e) => {
      e.preventDefault()
      const form = new FormData(e.currentTarget)
      const file = form.get('avatar') as File
      setBusy(true)
      await run(async () => {
        const patch: Record<string, unknown> = Object.fromEntries(fields.map(([k]) => [k, String(form.get(k)).trim()]))
        patch.bio = String(form.get('bio')).trim()
        patch.strengths = String(form.get('strengths')).split('\n').map((s) => s.trim()).filter(Boolean)
        if (file.size) patch.avatar_url = await uploadMedia(file)
        await update('profiles', p.id, patch)
        if (file.size) await removeMedia([p.avatar_url])
      }, 'Profil disimpan')
      setBusy(false)
    }}>
      <label className="block sm:col-span-2"><span className="label">Foto profil (rasio 3:4 disarankan)</span><input name="avatar" type="file" accept="image/png,image/jpeg,image/webp" className="field" /></label>
      {fields.map(([k, label]) => <label key={k} className="block"><span className="label">{label}</span><input name={k} className="field" defaultValue={p[k]} required={k === 'full_name'} type={k.endsWith('_url') ? 'url' : k === 'email' ? 'email' : 'text'} /></label>)}
      <label className="block sm:col-span-2"><span className="label">About Me</span><textarea name="bio" className="field" rows={9} defaultValue={p.bio} /></label>
      <label className="block sm:col-span-2"><span className="label">Personal Strengths (satu per baris)</span><textarea name="strengths" className="field" rows={5} defaultValue={p.strengths.join('\n')} /></label>
      <button className="btn btn-primary sm:col-span-2" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan profil'}</button>
    </form>
  )
}

export function WebsiteSettings() {
  const { data, run } = useApp()
  const s = data.settings
  const exportJson = () => run(async () => {
    const blob = new Blob([JSON.stringify({ exported_at: new Date().toISOString(), ...(await loadAll()) }, null, 2)], { type: 'application/json' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `raihan-backup-${new Date().toLocaleDateString('en-CA')}.json`; a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }, 'Metadata diekspor')
  return (
    <>
      {s && <form className="panel mb-8 grid gap-4 p-5 sm:grid-cols-2" onSubmit={(e) => {
        e.preventDefault()
        const f = new FormData(e.currentTarget)
        run(() => update('site_settings', s.id, { site_title: String(f.get('title')), default_theme: String(f.get('theme')) }), 'Pengaturan disimpan')
      }}>
        <label><span className="label">Judul website</span><input name="title" className="field" defaultValue={s.site_title} required /></label>
        <label><span className="label">Tema default pengunjung</span><select name="theme" className="field" defaultValue={s.default_theme}><option value="dark">Dark</option><option value="light">Light</option></select></label>
        <button className="btn btn-primary sm:col-span-2">Simpan</button>
      </form>}
      <h2 className="mb-3 text-xl font-bold">Kategori proyek</h2>
      <CrudList table="project_categories" rows={data.categories as any} titleKey="name" noun="kategori" fields={[{ key: 'name', label: 'Nama', required: true }, { key: 'sort_order', label: 'Urutan', type: 'number' }]} />
      <h2 className="mb-2 text-xl font-bold">Backup</h2>
      <p className="mb-3 text-sm text-mute">Mengekspor metadata (bukan isi file) sebagai JSON.</p>
      <button className="btn" onClick={exportJson}><Download size={16} />Export metadata</button>
    </>
  )
}
