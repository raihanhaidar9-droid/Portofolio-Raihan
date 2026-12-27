-- RAIHAN Portfolio — skema database (jalankan pertama)
create extension if not exists pgcrypto;

-- Daftar akun yang boleh mengelola website. Login saja TIDAK cukup untuk menjadi admin.
create table public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(full_name) between 1 and 120),
  headline text not null default '',
  tagline text not null default '',
  bio text not null default '',
  status_text text not null default '',
  email text not null default '',
  instagram text not null default '',
  github_url text not null default '' check (github_url = '' or github_url ~* '^https?://'),
  linkedin_url text not null default '' check (linkedin_url = '' or linkedin_url ~* '^https?://'),
  avatar_url text,
  strengths text[] not null default '{}'
);

create table public.site_settings (
  id int primary key default 1 check (id = 1),
  site_title text not null default 'RAIHAN — PERSONAL PORTFOLIO',
  default_theme text not null default 'dark' check (default_theme in ('dark','light'))
);

create table public.project_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(trim(name)) between 1 and 80),
  sort_order int not null default 0
);

create table public.folders (
  id uuid primary key default gen_random_uuid(),
  parent_folder_id uuid references public.folders(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 120 and name !~ '[/\\]'),
  created_at timestamptz not null default now()
);
create unique index folders_unique_name on public.folders
  (coalesce(parent_folder_id, '00000000-0000-0000-0000-000000000000'::uuid), lower(name));
create index folders_parent_idx on public.folders(parent_folder_id);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 160),
  description text not null default '' check (char_length(description) <= 10000),
  category uuid references public.project_categories(id) on delete set null,
  project_year int check (project_year between 1990 and 2100),
  project_date date,
  status text not null default 'in_progress' check (status in ('in_progress','completed','archived')),
  is_draft boolean not null default false,
  technologies text[] not null default '{}',
  tags text[] not null default '{}',
  thumbnail_url text,
  cover_url text,
  preview_url text,
  github_url text check (github_url is null or github_url ~* '^https?://'),
  live_url text check (live_url is null or live_url ~* '^https?://'),
  folder_id uuid references public.folders(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index projects_year_idx on public.projects(project_year);
create index projects_category_idx on public.projects(category);
create index projects_folder_idx on public.projects(folder_id);

create table public.files (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete set null,
  folder_id uuid references public.folders(id) on delete cascade,
  file_name text not null check (char_length(file_name) between 1 and 255 and file_name !~ '[/\\]'),
  file_type text not null check (file_type in (
    'html','htm','css','js','jsx','ts','tsx','py','php','java','c','h','cpp','hpp','cc','dart','sql','json','xml','txt','md',
    'pdf','docx','xlsx','pptx','zip','rar','png','jpg','jpeg','webp','svg','gif','mp4','mp3','blend')),
  mime_type text not null default 'application/octet-stream',
  file_size bigint not null check (file_size >= 0 and file_size <= 52428800),
  storage_path text not null unique,
  uploaded_at timestamptz not null default now(),
  is_public boolean not null default false,
  is_showcase boolean not null default false,
  showcase_order int,
  -- ekstensi nama file harus tetap sama dengan file_type (termasuk saat rename)
  constraint files_extension_matches check (lower(substring(file_name from '\.([^.]+)$')) = file_type)
);
create index files_folder_idx on public.files(folder_id);
create index files_project_idx on public.files(project_id);
create index files_uploaded_idx on public.files(uploaded_at desc);

create table public.showcase_items (
  id uuid primary key default gen_random_uuid(),
  project_id uuid unique references public.projects(id) on delete cascade,
  file_id uuid unique references public.files(id) on delete cascade,
  folder_id uuid unique references public.folders(id) on delete cascade,
  title text,
  description text,
  sort_order int not null default 0,
  is_featured boolean not null default false,
  is_hero boolean not null default false,
  created_at timestamptz not null default now(),
  constraint showcase_one_target check (num_nonnulls(project_id, file_id, folder_id) = 1),
  constraint showcase_hero_is_project check (not is_hero or project_id is not null)
);
create unique index showcase_single_hero on public.showcase_items(is_hero) where is_hero;

create table public.skills (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  icon text not null default 'sparkles',
  kind text not null default 'technical' check (kind in ('technical','personal')),
  level text not null default 'unspecified' check (level in ('unspecified','learning','practicing','applied')),
  sort_order int not null default 0
);

create table public.experiences (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  organization text not null default '',
  description text not null default '',
  type text not null default 'project' check (type in ('project','organization','work')),
  period text not null default '',
  sort_order int not null default 0
);

create table public.education (
  id uuid primary key default gen_random_uuid(),
  institution text not null,
  program text not null default '',
  description text not null default '',
  period text not null default '',
  sort_order int not null default 0
);

-- ===== Trigger =====
create or replace function public.projects_before_write() returns trigger language plpgsql as $$
begin
  if new.project_date is not null then new.project_year := extract(year from new.project_date); end if;
  new.updated_at := now();
  return new;
end $$;
create trigger projects_before_write before insert or update on public.projects
  for each row execute function public.projects_before_write();

-- Cegah folder dipindahkan ke dalam dirinya sendiri / turunannya
create or replace function public.folders_prevent_cycle() returns trigger language plpgsql as $$
begin
  -- serialkan operasi pindah agar dua transaksi bersamaan tidak membentuk siklus
  perform pg_advisory_xact_lock(hashtext('folders_tree'));
  if new.parent_folder_id is not null and exists (
    with recursive up as (
      select id, parent_folder_id from public.folders where id = new.parent_folder_id
      union
      select f.id, f.parent_folder_id from public.folders f join up on f.id = up.parent_folder_id
    ) select 1 from up where id = new.id
  ) then
    raise exception 'Folder tidak bisa dipindahkan ke dalam dirinya sendiri';
  end if;
  return new;
end $$;
create trigger folders_prevent_cycle before insert or update of parent_folder_id on public.folders
  for each row execute function public.folders_prevent_cycle();

-- files.is_showcase & showcase_order selalu mengikuti tabel showcase_items
create or replace function public.showcase_sync_file() returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' then
    if old.file_id is not null then
      update public.files set is_showcase = false, showcase_order = null where id = old.file_id;
    end if;
    return old;
  end if;
  if new.file_id is not null then
    update public.files set is_showcase = true, showcase_order = new.sort_order where id = new.file_id;
  end if;
  return new;
end $$;
create trigger showcase_sync_file after insert or update or delete on public.showcase_items
  for each row execute function public.showcase_sync_file();
