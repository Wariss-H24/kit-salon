-- Base de données du salon. À coller une seule fois dans Supabase > SQL Editor > Run.
-- Tout est appliqué d'un bloc : en cas d'erreur, rien n'est modifié.
begin;

create extension if not exists btree_gist with schema extensions;

-- ---------------------------------------------------------------- Tables

-- Comptes autorisés à entrer dans l'espace du salon.
create table public.salon_admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table public.services (
  id text primary key default gen_random_uuid()::text,
  category text not null check (category in ('hair', 'nails', 'face')),
  name_it text not null check (length(trim(name_it)) between 1 and 80),
  name_fr text not null check (length(trim(name_fr)) between 1 and 80),
  minutes int not null check (minutes between 5 and 720),
  price_cents int not null check (price_cents between 0 and 1000000),
  image text not null,
  visible boolean not null default true,
  position int not null default 1000,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.works (
  id uuid primary key default gen_random_uuid(),
  service_id text references public.services (id) on delete set null,
  category text not null check (category in ('hair', 'nails', 'face')),
  title_it text not null check (length(trim(title_it)) between 1 and 80),
  title_fr text not null check (length(trim(title_fr)) between 1 and 80),
  media text not null,
  media_type text not null default 'image' check (media_type in ('image', 'video')),
  consent boolean not null default false,
  published boolean not null default false,
  featured boolean not null default false,
  position int not null default 1000,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  -- Aucune photo publiée sans l'accord de la cliente.
  constraint works_consent check (not published or consent)
);

-- Heures locales du salon, en minutes depuis minuit. 0 = lundi. Vide = fermé.
create table public.opening_hours (
  weekday int primary key check (weekday between 0 and 6),
  opens int,
  closes int,
  check ((opens is null and closes is null) or (opens >= 0 and closes <= 1440 and opens < closes))
);

create table public.closures (
  id uuid primary key default gen_random_uuid(),
  from_day date not null,
  to_day date not null,
  is_demo boolean not null default false,
  check (from_day <= to_day)
);

-- Rendez-vous, demandes et créneaux bloqués partagent la même table :
-- une seule règle empêche tout chevauchement.
create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'appointment' check (kind in ('appointment', 'block')),
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'declined', 'proposed', 'cancelled', 'done')),
  -- Lien secret de la cliente (244 bits aléatoires).
  token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  source text not null default 'web' check (source in ('web', 'salon')),
  lang text not null default 'it' check (lang in ('it', 'fr')),

  day date not null,
  start_min int not null check (start_min >= 0),
  end_min int not null check (end_min <= 1440),
  proposed_day date,
  proposed_start_min int check (proposed_start_min >= 0),
  hold_expires_at timestamptz,

  service_id text references public.services (id) on delete set null,
  -- Copie au moment de la demande : changer un prix ne modifie pas les rendez-vous pris.
  service_name_it text,
  service_name_fr text,
  service_image text,
  price_cents int,

  client_name text check (length(client_name) <= 60),
  client_phone text check (client_phone ~ '^\+[1-9][0-9]{7,14}$'),
  note text check (length(note) <= 500),
  photo_path text,

  is_demo boolean not null default false,
  created_at timestamptz not null default now(),

  -- Remplis automatiquement par le déclencheur ci-dessous.
  holds_slot boolean not null default false,
  held_day date not null,
  held_range int4range not null,

  check (start_min < end_min),
  check (kind = 'block' or (client_name is not null and service_name_it is not null and service_name_fr is not null)),
  check (source = 'salon' or client_phone is not null),
  check (status <> 'proposed' or (proposed_day is not null and proposed_start_min is not null)),
  constraint no_double_booking
    exclude using gist (held_day with =, held_range with &&) where (holds_slot)
);
create index on public.appointments (day);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid unique references public.appointments (id) on delete set null,
  display_name text not null check (length(display_name) between 1 and 60),
  service_name_it text not null,
  service_name_fr text not null,
  rating int not null check (rating between 1 and 5),
  comment text not null check (length(trim(comment)) between 1 and 1000),
  photo_path text,
  reply text check (length(reply) <= 1000),
  status text not null default 'pending' check (status in ('pending', 'visible', 'hidden')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- Règles

-- Calcule la place occupée. Une demande sans réponse la libère à l'échéance.
create function public.set_held_slot() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status = 'proposed' then
    new.held_day := new.proposed_day;
    new.held_range := int4range(new.proposed_start_min, new.proposed_start_min + new.end_min - new.start_min);
  else
    new.held_day := new.day;
    new.held_range := int4range(new.start_min, new.end_min);
  end if;
  new.holds_slot := new.status in ('accepted', 'done')
    or (new.status in ('pending', 'proposed') and (new.hold_expires_at is null or new.hold_expires_at > now()));

  if new.holds_slot and pg_trigger_depth() = 1 then
    update public.appointments a set holds_slot = false
    where a.holds_slot and a.id <> new.id and a.held_day = new.held_day
      and a.status in ('pending', 'proposed') and a.hold_expires_at <= now();
  end if;
  return new;
end $$;

create trigger set_held_slot before insert or update on public.appointments
  for each row execute function public.set_held_slot();

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.salon_admins where user_id = (select auth.uid()))
$$;

-- Périodes occupées pour le calendrier public : des heures, jamais de nom.
create function public.busy_slots(from_day date, to_day date)
returns table (day date, start_min int, end_min int)
language sql stable security definer set search_path = '' as $$
  select a.held_day, lower(a.held_range), upper(a.held_range)
  from public.appointments a
  where a.holds_slot and a.held_day between from_day and least(to_day, from_day + 100)
    and (a.status not in ('pending', 'proposed') or a.hold_expires_at is null or a.hold_expires_at > now())
$$;

-- ---------------------------------------------------------------- Accès

alter table public.salon_admins enable row level security;
alter table public.services enable row level security;
alter table public.works enable row level security;
alter table public.opening_hours enable row level security;
alter table public.closures enable row level security;
alter table public.appointments enable row level security;
alter table public.reviews enable row level security;

revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;

grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant execute on all functions in schema public to service_role;
grant execute on function public.busy_slots(date, date) to anon, authenticated;
grant execute on function public.is_admin() to authenticated;

-- Public : lecture seule, et seulement ce qui est destiné à être vu.
grant select on public.services, public.works, public.opening_hours, public.closures to anon;
grant select (id, display_name, service_name_it, service_name_fr, rating, comment, reply, status, created_at)
  on public.reviews to anon;
create policy "public voit les prestations visibles" on public.services for select to anon using (visible);
create policy "public voit les réalisations publiées" on public.works for select to anon using (published and consent);
create policy "public voit les horaires" on public.opening_hours for select to anon using (true);
create policy "public voit les congés" on public.closures for select to anon using (true);
create policy "public voit les avis validés" on public.reviews for select to anon using (status = 'visible');

-- Salon : tout, à condition d'être dans salon_admins.
grant select on public.salon_admins to authenticated;
grant select, insert, update, delete
  on public.services, public.works, public.opening_hours, public.closures, public.appointments, public.reviews
  to authenticated;
create policy "chacun vérifie son accès" on public.salon_admins for select to authenticated using (user_id = (select auth.uid()));
create policy "salon" on public.services for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "salon" on public.works for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "salon" on public.opening_hours for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "salon" on public.closures for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "salon" on public.appointments for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "salon" on public.reviews for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---------------------------------------------------------------- Photos

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('works', 'works', true, 52428800, array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime', 'video/webm']),
  ('inspirations', 'inspirations', false, 8388608, array['image/jpeg', 'image/png', 'image/webp']),
  ('reviews', 'reviews', false, 8388608, array['image/jpeg', 'image/png', 'image/webp']);
create policy "salon gère les photos" on storage.objects for all to authenticated
  using (bucket_id in ('works', 'inspirations', 'reviews') and (select public.is_admin()))
  with check (bucket_id in ('works', 'inspirations', 'reviews') and (select public.is_admin()));

-- Tous les jours fermés par défaut : aucun créneau tant que les horaires ne sont pas réglés.
insert into public.opening_hours (weekday) select generate_series(0, 6);

commit;
