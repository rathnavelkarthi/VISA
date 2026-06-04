-- ============================================================
-- Storage bucket: case-documents
-- Path convention: {case_id}/{document_id}/{original_filename}
-- Private bucket — reads via signed URLs from server routes only.
-- ============================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'case-documents',
  'case-documents',
  false,
  52428800,  -- 50 MB
  array[
    'application/pdf',
    'image/png',
    'image/jpeg',
    'image/jpg',
    'image/webp'
  ]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Authenticated users can upload + read their bucket. Service role bypasses all.
-- Anon is denied (default).
create policy "auth read case-documents"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'case-documents');

create policy "auth upload case-documents"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'case-documents');

create policy "auth update case-documents"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'case-documents');

create policy "auth delete case-documents"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'case-documents');
