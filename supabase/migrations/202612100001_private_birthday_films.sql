-- One short video per signed-in recipient. Storage maintains its file
-- metadata in Postgres; the actual video bytes belong in a private bucket.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('nocturne-birthday-films','nocturne-birthday-films',false,5242880,array['video/mp4','video/webm'])
on conflict (id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;

create policy "nocturne insert own birthday film" on storage.objects
for insert to authenticated with check (
  bucket_id='nocturne-birthday-films' and name=((select auth.uid())::text || '/birthday')
);
create policy "nocturne read own birthday film" on storage.objects
for select to authenticated using (
  bucket_id='nocturne-birthday-films' and name=((select auth.uid())::text || '/birthday') and owner_id=(select auth.uid())::text
);
create policy "nocturne delete own birthday film" on storage.objects
for delete to authenticated using (
  bucket_id='nocturne-birthday-films' and name=((select auth.uid())::text || '/birthday') and owner_id=(select auth.uid())::text
);
