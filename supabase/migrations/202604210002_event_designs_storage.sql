-- Storage bucket used by the mobile design studio.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'event-designs',
  'event-designs',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Users can upload own event designs" on storage.objects;
create policy "Users can upload own event designs"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'event-designs'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Users can update own event designs" on storage.objects;
create policy "Users can update own event designs"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'event-designs'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'event-designs'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Public can read event designs" on storage.objects;
create policy "Public can read event designs"
on storage.objects
for select
using (bucket_id = 'event-designs');
