-- Uji keamanan untuk database pengembangan. Semua perubahan di-rollback.
-- Jalankan di SQL Editor Supabase; bila ada yang gagal akan muncul error "FAIL: ...".
begin;
insert into folders(id,name) values ('aaaaaaaa-0000-0000-0000-000000000001','uji-privat'),('aaaaaaaa-0000-0000-0000-000000000002','uji-pamer');
insert into folders(id,name,parent_folder_id) values ('aaaaaaaa-0000-0000-0000-000000000003','anak','aaaaaaaa-0000-0000-0000-000000000002');
insert into files(folder_id,file_name,file_type,file_size,storage_path) values
 ('aaaaaaaa-0000-0000-0000-000000000001','rahasia.txt','txt',1,'uji-a.txt'),
 ('aaaaaaaa-0000-0000-0000-000000000003','dipamerkan.txt','txt',1,'uji-b.txt');
insert into showcase_items(folder_id) values ('aaaaaaaa-0000-0000-0000-000000000002');
insert into projects(title,is_draft) values ('uji-draft',true);

set local role anon;
do $$ begin
  if exists(select 1 from files where storage_path='uji-a.txt') then raise 'FAIL: anon melihat file privat'; end if;
  if not exists(select 1 from files where storage_path='uji-b.txt') then raise 'FAIL: isi folder showcase tidak terlihat'; end if;
  if exists(select 1 from folders where name='uji-privat') then raise 'FAIL: anon melihat folder privat'; end if;
  if exists(select 1 from projects where title='uji-draft') then raise 'FAIL: anon melihat draft'; end if;
  begin insert into projects(title) values ('x'); raise 'FAIL: anon bisa insert'; exception when insufficient_privilege then null; end;
  begin update profiles set full_name='x'; raise 'FAIL: anon bisa update'; exception when insufficient_privilege then null; end;
  begin delete from files; raise 'FAIL: anon bisa delete'; exception when insufficient_privilege then null; end;
end $$;

-- akun login biasa (bukan admin)
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"99999999-9999-9999-9999-999999999999","role":"authenticated"}',true);
do $$ declare n int; begin
  if exists(select 1 from files where storage_path='uji-a.txt') then raise 'FAIL: non-admin melihat file privat'; end if;
  update profiles set full_name='diretas'; get diagnostics n = row_count; if n>0 then raise 'FAIL: non-admin bisa update'; end if;
  delete from projects; get diagnostics n = row_count; if n>0 then raise 'FAIL: non-admin bisa delete'; end if;
  begin insert into projects(title) values ('x'); raise 'FAIL: non-admin bisa insert'; exception when insufficient_privilege then null; end;
  begin insert into admins values ('99999999-9999-9999-9999-999999999999'); raise 'FAIL: bisa mengangkat diri jadi admin'; exception when insufficient_privilege then null; end;
  begin insert into storage.objects(bucket_id,name) values ('project-files','x.txt'); raise 'FAIL: non-admin bisa upload'; exception when insufficient_privilege then null; end;
end $$;

reset role;
do $$ begin
  begin update folders set parent_folder_id='aaaaaaaa-0000-0000-0000-000000000003' where id='aaaaaaaa-0000-0000-0000-000000000002'; raise 'FAIL: siklus folder'; exception when others then if sqlerrm like 'FAIL%' then raise; end if; end;
  begin update files set file_name='x.exe' where storage_path='uji-a.txt'; raise 'FAIL: rename ubah ekstensi'; exception when check_violation then null; end;
end $$;
select 'SEMUA UJI KEAMANAN LOLOS' as hasil;
rollback;
