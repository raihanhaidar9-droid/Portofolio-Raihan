-- Data awal (jalankan ketiga, SEKALI saja). Semua bisa diedit/dihapus dari dashboard.
-- Tanggal/tahun proyek sengaja dikosongkan karena belum diketahui; isi lewat Admin > Projects.

insert into public.site_settings (id) values (1) on conflict do nothing;

insert into public.profiles (full_name, headline, tagline, bio, status_text, email, instagram, strengths) values (
  'Raihan Haidar Hamid',
  'Creative Developer & Informatics Student',
  'Exploring Technology, Building Ideas, Creating Digital Experiences.',
  E'Halo, saya Raihan Haidar Hamid, mahasiswa Informatika di Universitas PGRI Semarang yang memiliki ketertarikan pada teknologi, desain, dan pengembangan digital.\n\nSaya senang mempelajari hal-hal baru, mengeksplorasi ide kreatif, serta mengembangkan keterampilan melalui berbagai tugas dan proyek. Selama perkuliahan, saya mulai mempelajari pemrograman, pengembangan web, perancangan basis data, analisis UI/UX, dan desain grafis.\n\nBagi saya, setiap proyek merupakan kesempatan untuk belajar, mencoba hal baru, dan meningkatkan kemampuan. Saya terus berusaha mengembangkan diri, memperluas pengalaman, serta mempersiapkan diri untuk menghadapi tantangan di dunia kerja.',
  'Mahasiswa Informatika',
  'raihanhaidar9@gmail.com',
  'raihanhdrmd',
  array['Curiosity & Continuous Learning','Problem Solving','Responsibility','Creativity','Adaptability']
);

insert into public.project_categories (name, sort_order) values
  ('Web Development',1),('Python Programming',2),('Database',3),('UI/UX Design',4),
  ('Graphic Design',5),('Academic Projects',6),('Personal Projects',7);

insert into public.projects (title, category, status, technologies)
select v.title, c.id, 'completed', v.tech from (values
  ('Python-Based Cashier System', 'Python Programming', array['Python']),
  ('KebakaRUN', 'Web Development', array['WordPress']),
  ('HTML Web Development', 'Web Development', array['HTML']),
  ('UI/UX Analysis & Design', 'UI/UX Design', '{}'::text[])
) v(title, cat, tech) join public.project_categories c on c.name = v.cat;

insert into public.skills (name, icon, kind, sort_order) values
  ('Python Programming','code','technical',1),('HTML, CSS, JavaScript','braces','technical',2),
  ('Web Development','globe','technical',3),('Database Design','database','technical',4),
  ('UI/UX Analysis','layout','technical',5),('Graphic Design','palette','technical',6),
  ('Problem Solving','puzzle','personal',7),('Creativity','lightbulb','personal',8),
  ('Adaptability','shuffle','personal',9),('Teamwork & Leadership','users','personal',10);

insert into public.experiences (title, organization, type, sort_order) values
  ('Ketua Organisasi','Paskibra','organization',1),
  ('Python-Based Cashier System','','project',2),
  ('WordPress Website Development','','project',3),
  ('HTML Web Development','','project',4),
  ('UI/UX Analysis & Design','','project',5);

insert into public.education (institution, program, period, sort_order) values
  ('Universitas PGRI Semarang','Informatika','',1),
  ('SMAN 1 Boja','','Pendidikan sebelumnya',2);
