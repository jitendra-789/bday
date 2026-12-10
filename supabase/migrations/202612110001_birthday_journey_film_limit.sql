-- Keep the existing recipient-only policies; allow a full journey recording.
update storage.buckets
set file_size_limit = 47185920 -- 45 MiB
where id = 'nocturne-birthday-films';
