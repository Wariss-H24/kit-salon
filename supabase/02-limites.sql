-- Étape 3. À coller une seule fois dans Supabase > SQL Editor > Run.
-- Limite les envois répétés. Aucune adresse IP n'est gardée : seulement une empreinte, un jour au plus.
begin;

create table public.rate_limits (
  key text not null,
  at timestamptz not null default now()
);
create index on public.rate_limits (key, at);
alter table public.rate_limits enable row level security;
revoke all on public.rate_limits from anon, authenticated;
grant all on public.rate_limits to service_role;

-- Vrai si l'envoi est permis, et le compte ; faux si la limite est atteinte.
create function public.allow_request(p_key text, p_max int, p_seconds int) returns boolean
language plpgsql set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(p_key, 0));
  delete from public.rate_limits where at < now() - interval '1 day';
  if (select count(*) from public.rate_limits where key = p_key and at > now() - make_interval(secs => p_seconds)) >= p_max then
    return false;
  end if;
  insert into public.rate_limits (key) values (p_key);
  return true;
end $$;
revoke all on function public.allow_request(text, int, int) from public, anon, authenticated;
grant execute on function public.allow_request(text, int, int) to service_role;

commit;
