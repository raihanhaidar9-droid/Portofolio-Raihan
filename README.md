# RAIHAN — Personal Portfolio

Portofolio pribadi + dashboard proyek, file manager, showcase, dan analytics.
**Stack:** React, TypeScript, Vite, Tailwind CSS, Motion, Lucide, Chart.js, Supabase (PostgreSQL, Auth, Storage).

## 1. Setup Supabase (±10 menit)

1. Buat project di https://supabase.com.
2. **SQL Editor** → jalankan berurutan, satu per satu:
   1. `supabase/migrations/001_schema.sql` (tabel, relasi, trigger)
   2. `supabase/migrations/002_security.sql` (RLS, bucket `project-files` privat & `public-media`)
   3. `supabase/migrations/003_seed.sql` (data awal, **sekali saja**)
3. **Authentication → Users → Add user**: isi email dan password Anda, centang *Auto Confirm User*.
4. Daftarkan akun itu sebagai admin (SQL Editor, ganti emailnya bila berbeda):
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'raihanhaidar9@gmail.com';
   ```
5. **Authentication → Sign In / Providers**: matikan *Allow new users to sign up*.
6. **Project Settings → API**: salin Project URL dan key `anon` / `publishable`.

## 2. Menjalankan di komputer (Node.js 22+)

```bash
npm install
cp .env.example .env     # isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY
npm run dev              # http://localhost:5173
npm run build            # typecheck + build produksi ke dist/
```

Jangan pernah memakai `service_role` / secret key di `.env` frontend.

## 3. Deploy (GitHub + Vercel)

1. Buat repository GitHub, lalu:
   ```bash
   git init && git add . && git commit -m "Initial portfolio"
   git branch -M main && git remote add origin <URL-REPO> && git push -u origin main
   ```
2. Vercel → **Add New Project** → pilih repo (preset Vite).
3. **Environment Variables**: `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`, lalu **Deploy**.

`vercel.json` sudah mengatur rewrite SPA. `.github/workflows/ci.yml` menjalankan build di setiap push.

### Alternatif: GitHub Pages

1. Push kode ke branch `main` (pastikan folder `.github` ikut terunggah).
2. Repo → **Settings → Pages → Source: GitHub Actions**.
3. **Settings → Secrets and variables → Actions → tab Variables**: tambahkan `VITE_SUPABASE_URL`
   dan `VITE_SUPABASE_ANON_KEY` (key anon/publishable, bukan service_role).
4. Tab **Actions → Deploy ke GitHub Pages → Run workflow**.

Upload file tetap tersimpan di Supabase. Header keamanan di `vercel.json` tidak berlaku di GitHub Pages,
dan membuka alamat selain halaman utama secara langsung dibalas status 404 walau halamannya tampil.

## 4. Yang perlu dilakukan setelah online

- Buka `/admin` → **Manage Profile**: unggah foto profil, isi URL GitHub/LinkedIn.
- **Manage Projects**: 4 proyek awal belum punya tahun/tanggal dan deskripsi. Isi agar muncul di grafik tahunan.
  Status awalnya `Completed`; ubah bila tidak sesuai.
- **Manage Skills**: status kemampuan sengaja "Belum ditentukan"; pilih sendiri.

## 5. Aturan akses (penting)

| Item | Terlihat publik bila |
|---|---|
| Proyek | bukan draft |
| File | ditandai *Jadikan publik*, *Show on Dashboard*, atau berada di folder yang dipamerkan |
| Folder | dipamerkan, atau berisi proyek/file publik |
| Thumbnail, cover, preview, foto profil | **selalu**, bagi siapa pun yang tahu URL-nya (termasuk milik draft) |

- File baru selalu **privat**.
- Folder yang dipamerkan membuat seluruh isinya publik, termasuk file yang diunggah atau dipindahkan ke sana nanti.
- Signed URL berlaku 1 jam; setelah dibuat, tautannya tetap bisa dibuka sampai kedaluwarsa walau file dijadikan privat.
- Keamanan ditegakkan RLS di server, bukan oleh tombol yang disembunyikan.
  Uji dengan `supabase/test_rls.sql` (semua perubahan di-rollback).

## 6. Preview file

| Format | Preview |
|---|---|
| Gambar (PNG/JPG/WEBP/GIF/SVG) | zoom, fullscreen, slideshow |
| PDF | halaman, zoom, fullscreen |
| MP4 / MP3 | pemutar (codec MP4 harus didukung browser; H.264 paling aman) |
| Kode | highlight, nomor baris, copy (ditampilkan 1 MB pertama) |
| DOCX / XLSX | konversi sederhana, tata letak tidak persis (XLSX: 200 baris × 30 kolom) |
| PPTX | **teks slide saja** |
| ZIP | daftar isi (dibaca di browser) |
| RAR, BLEND | info + download; untuk Blender unggah render sebagai thumbnail proyek |

Preview DOCX/XLSX/PPTX/ZIP dibatasi 15 MB. HTML/SVG tidak pernah dieksekusi sebagai halaman.

## 7. Batas & pemeliharaan

- Maksimal **50 MB** per file (batas paket gratis Supabase). Untuk menaikkan: ubah `MAX_FILE_BYTES`
  di `src/lib/filetypes.ts`, constraint `file_size`, `file_size_limit` bucket, dan limit global Storage.
- Upload memakai satu request (belum resumable). Bila koneksi putus, unggah ulang.
- Menghapus draf/mengganti media lama ditangani otomatis; kegagalan jaringan di tengah proses dapat
  meninggalkan objek yatim di Storage (cek sesekali di Supabase Dashboard).
- **Website Settings → Export metadata** mengekspor data (bukan isi file). Cadangkan file asli sendiri.
- Data dimuat sekaligus lalu difilter di browser, dengan paginasi tampilan. Cukup untuk skala portofolio
  pribadi; untuk ribuan item, pindahkan filter ke query server.
- Proyek gratis Supabase dapat dijeda bila lama tidak aktif; aktifkan lagi dari dashboardnya.

## 8. Struktur

```
src/components/  common, layout, animations, projects, file-manager, preview, showcase, analytics, dashboard
src/pages/       Home, About, Skills, Projects, ProjectDetail, Explorer, Analytics, Contact, Login, Admin
src/hooks/       useApp (data, auth, tema, toast), useActions (CRUD)
src/lib/         supabase, api (database & storage), filetypes
supabase/        migrations + test_rls.sql
```

Desain: navy `#19385C`, cream `#F8F1E7`, electric `#6C9EFF`, gold `#D8B56D`; Space Grotesk, Inter, Bebas Neue.
Ubah token di `src/styles/index.css`.
