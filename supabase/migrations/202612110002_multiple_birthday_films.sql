-- New recordings get unique names. The existing /birthday object and its
-- policies remain in place for browsers with a legacy backup.
create policy "nocturne insert own named birthday films" on storage.objects
for insert to authenticated with check (
  bucket_id = 'nocturne-birthday-films'
  and split_part(name, '/', 1) = (select auth.uid())::text
  and name ~ '^[^/]+/birthday-[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(mp4|webm)$'
);

create policy "nocturne read own named birthday films" on storage.objects
for select to authenticated using (
  bucket_id = 'nocturne-birthday-films'
  and split_part(name, '/', 1) = (select auth.uid())::text
  and name ~ '^[^/]+/birthday-[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(mp4|webm)$'
  and owner_id = (select auth.uid())::text
);

create policy "nocturne delete own named birthday films" on storage.objects
for delete to authenticated using (
  bucket_id = 'nocturne-birthday-films'
  and split_part(name, '/', 1) = (select auth.uid())::text
  and name ~ '^[^/]+/birthday-[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(mp4|webm)$'
  and owner_id = (select auth.uid())::text
);
