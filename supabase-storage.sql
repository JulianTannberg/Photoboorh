-- Vorher im Supabase-Dashboard einen PUBLIC Bucket mit dem Namen photobooth anlegen.
-- Die Policy erlaubt nur neue Bilddateien in diesem Bucket.
-- Sie erlaubt kein Auflisten, Aktualisieren oder Löschen.

create policy "Fotobox darf Bilder hochladen"
on storage.objects
for insert
to anon
with check (
  bucket_id = 'photobooth'
  and lower(storage.extension(name)) in ('jpg', 'jpeg', 'png')
);
