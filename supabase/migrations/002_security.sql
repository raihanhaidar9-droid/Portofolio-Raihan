-- Hak akses, Row Level Security, dan Storage (jalankan kedua)

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- true bila folder ini atau salah satu induknya dipamerkan (showcase koleksi)
create or replace function public.folder_in_showcase(fid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  with recursive up as (
    select id, parent_folder_id from folders where id = fid
    union
    select f.id, f.parent_folder_id from folders f join up on f.id = up.parent_folder_id
  ) select exists (select 1 from showcase_items s join up on s.folder_id = up.id);
$$;

create or replace function public.file_is_visible(fid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from files f where f.id = fid
    and (f.is_public or f.is_showcase or (f.folder_id is not null and folder_in_showcase(f.folder_id)))
  );
$$;

-- Folder terlihat publik bila dipamerkan, atau berisi file/proyek publik (agar breadcrumb bisa dilalui)
create or replace function public.folder_is_visible(fid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select folder_in_showcase(fid) or exists (
    with recursive down as (
      select id from folders where id = fid
      union
      select f.id from folders f join down on f.parent_folder_id = down.id
    )
    select 1 from down d where
      exists (select 1 from files x where x.folder_id = d.id and (x.is_public or x.is_showcase))
      or exists (select 1 from projects p where p.folder_id = d.id and not p.is_draft)
      or exists (select 1 from showcase_items s where s.folder_id = d.id)
  );
$$;

do $$
declare t text;
begin
  foreach t in array array['admins','profiles','site_settings','project_categories','folders','projects',
    'files','showcase_items','skills','experiences','education'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
  foreach t in array array['profiles','site_settings','project_categories','folders','projects',
    'files','showcase_items','skills','experiences','education'] loop
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('create policy admin_all on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
  foreach t in array array['profiles','site_settings','project_categories','skills','experiences','education'] loop
    execute format('create policy public_read on public.%I for select to anon, authenticated using (true)', t);
  end loop;
end $$;

grant select on public.admins to authenticated;
create policy own_admin_row on public.admins for select to authenticated using (user_id = auth.uid());

create policy public_read on public.projects for select to anon, authenticated using (not is_draft);
create policy public_read on public.files for select to anon, authenticated using (public.file_is_visible(id));
create policy public_read on public.folders for select to anon, authenticated using (public.folder_is_visible(id));
create policy public_read on public.showcase_items for select to anon, authenticated using (
  (project_id is not null and exists (select 1 from public.projects p where p.id = project_id and not p.is_draft))
  or (file_id is not null and public.file_is_visible(file_id))
  or folder_id is not null
);

-- ===== Storage =====
insert into storage.buckets (id, name, public, file_size_limit)
values ('project-files', 'project-files', false, 52428800),
       ('public-media', 'public-media', true, 5242880)
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit;
update storage.buckets set allowed_mime_types = array['image/png','image/jpeg','image/webp','image/gif','video/mp4']
  where id = 'public-media';

create policy admin_files on storage.objects for all to authenticated
  using (bucket_id in ('project-files','public-media') and public.is_admin())
  with check (
    bucket_id in ('project-files','public-media') and public.is_admin()
    and lower(substring(name from '\.([^./]+)$')) = any (array[
      'html','htm','css','js','jsx','ts','tsx','py','php','java','c','h','cpp','hpp','cc','dart','sql','json','xml','txt','md',
      'pdf','docx','xlsx','pptx','zip','rar','png','jpg','jpeg','webp','svg','gif','mp4','mp3','blend'])
  );

create policy public_visible_files on storage.objects for select to anon, authenticated
  using (bucket_id = 'project-files' and exists (
    select 1 from public.files f where f.storage_path = name and public.file_is_visible(f.id)));
