-- Étape 4. À coller une seule fois dans Supabase > SQL Editor > Run.
begin;

-- Image fixe affichée avant la lecture d'une vidéo.
alter table public.works add column poster text;

-- Les fichiers arrivent ici, en privé. Ils passent dans « works », public,
-- seulement après contrôle et avec l'accord de la cliente.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('works-private', 'works-private', false, 52428800, array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime', 'video/webm']);
create policy "salon gère les photos non publiées" on storage.objects for all to authenticated
  using (bucket_id = 'works-private' and (select public.is_admin()))
  with check (bucket_id = 'works-private' and (select public.is_admin()));

commit;
