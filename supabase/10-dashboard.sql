-- Zoofi stap 10: dashboard over het gebruik van de app.
-- Eén keer uitvoeren in Supabase: SQL Editor -> New query -> plakken -> Run.
--  * tabel activiteit: de app schrijft hier vanaf nu in wie wat deed (inloggen, nieuwe schouw, foto, afronding, document, OneDrive, opnamebon).
--    Iedere ingelogde gebruiker mag alleen regels van zichzelf toevoegen; lezen mag de masterbeheerder (alles)
--    en de bedrijfsbeheerder (alleen zijn eigen bedrijf). Niemand kan regels wijzigen.
--  * functies dash_*: overzichten voor het dashboard, met dezelfde toegang. E-mail en laatste login komen uit auth.users,
--    die verder voor niemand leesbaar is.

create table if not exists public.activiteit(
  id bigint generated always as identity primary key,
  tijd timestamptz not null default now(),
  user_id uuid references auth.users(id) on delete set null,
  bedrijf_id uuid references public.bedrijven(id) on delete cascade,
  soort text not null check (soort in ('inloggen','schouw_nieuw','foto','naar_afronding','klaar','document','onedrive','opnamebon','word')),
  schouw_id text check (schouw_id is null or length(schouw_id)<=100),
  extra jsonb not null default '{}'::jsonb);
create index if not exists activiteit_tijd on public.activiteit(tijd);
create index if not exists activiteit_bedrijf on public.activiteit(bedrijf_id,tijd);
create index if not exists activiteit_user on public.activiteit(user_id,tijd);

-- wie en wanneer zet de database zelf; een bedrijf waar je geen lid van bent wordt leeg
create or replace function public.activiteit_nieuw() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  new.user_id := auth.uid();
  new.tijd := now();
  if new.bedrijf_id is not null and not public.is_lid(new.bedrijf_id) then new.bedrijf_id := null; end if;
  if octet_length(new.extra::text) > 2000 then new.extra := '{}'::jsonb; end if;
  return new;
end $$;
drop trigger if exists activiteit_nieuw on public.activiteit;
create trigger activiteit_nieuw before insert on public.activiteit for each row execute function public.activiteit_nieuw();

alter table public.activiteit enable row level security;
drop policy if exists activiteit_toevoegen on public.activiteit;
create policy activiteit_toevoegen on public.activiteit for insert to authenticated with check (auth.uid() is not null);
drop policy if exists activiteit_lezen on public.activiteit;
create policy activiteit_lezen on public.activiteit for select to authenticated
  using (public.is_beheerder() or (bedrijf_id is not null and public.is_bedrijfsbeheerder(bedrijf_id)));
drop policy if exists activiteit_verwijderen on public.activiteit;
create policy activiteit_verwijderen on public.activiteit for delete to authenticated using (public.is_beheerder());
revoke all on public.activiteit from anon;
grant select, insert, delete on public.activiteit to authenticated;
grant all on public.activiteit to service_role;

-- toegang: zonder bedrijf alleen de masterbeheerder, met bedrijf ook de bedrijfsbeheerder van dat bedrijf
create or replace function public.dash_mag(p_bedrijf uuid) returns boolean
language sql stable security definer set search_path=public as
$$ select case when p_bedrijf is null then public.is_beheerder() else public.is_bedrijfsbeheerder(p_bedrijf) end $$;

-- accounts met e-mail, aanmaakdatum, laatste login en hun bedrijven/rollen
create or replace function public.dash_accounts(p_bedrijf uuid default null)
returns table(user_id uuid, email text, aangemaakt timestamptz, laatst_ingelogd timestamptz, master boolean, bedrijven jsonb)
language plpgsql stable security definer set search_path=public, auth as $$
begin
  if not public.dash_mag(p_bedrijf) then raise exception 'Geen toegang'; end if;
  return query
    select u.id, u.email::text, u.created_at, u.last_sign_in_at,
           exists(select 1 from public.beheerders b where b.user_id=u.id),
           coalesce((select jsonb_agg(jsonb_build_object('bedrijf_id',l.bedrijf_id,'naam',bd.naam,'rol',l.rol) order by bd.naam)
                     from public.leden l join public.bedrijven bd on bd.id=l.bedrijf_id
                     where l.user_id=u.id and (p_bedrijf is null or l.bedrijf_id=p_bedrijf)),'[]'::jsonb)
    from auth.users u
    where p_bedrijf is null or exists(select 1 from public.leden l where l.user_id=u.id and l.bedrijf_id=p_bedrijf)
    order by u.last_sign_in_at desc nulls last;
end $$;

-- bedrijven met aantallen, OneDrive-koppeling en openstaande uitnodigingen
create or replace function public.dash_bedrijven(p_bedrijf uuid default null)
returns table(id uuid, naam text, gemaakt timestamptz, accounts bigint, onedrive boolean, uitnodigingen_open bigint)
language plpgsql stable security definer set search_path=public as $$
begin
  if not public.dash_mag(p_bedrijf) then raise exception 'Geen toegang'; end if;
  return query
    select b.id, b.naam, b.gemaakt,
           (select count(*) from public.leden l where l.bedrijf_id=b.id),
           exists(select 1 from public.onedrive_koppeling o where o.bedrijf_id=b.id),
           (select count(*) from public.uitnodigingen u where u.bedrijf_id=b.id and u.gebruikt_door is null and u.verloopt>now())
    from public.bedrijven b
    where p_bedrijf is null or b.id=p_bedrijf
    order by b.naam;
end $$;

-- schouwen (kerngegevens, geen foto's of tekst), voor tellingen per periode, status en opdrachtgever
create or replace function public.dash_schouwen(p_bedrijf uuid default null)
returns table(id text, bedrijf_id uuid, adres text, status text, opdrachtgever text, aansluiting text, gearchiveerd boolean,
              aangemaakt text, klaar_op text, bijgewerkt timestamptz, bijgewerkt_door uuid, fotos bigint)
language plpgsql stable security definer set search_path=public as $$
begin
  if not public.dash_mag(p_bedrijf) then raise exception 'Geen toegang'; end if;
  return query
    select s.id, s.bedrijf_id, left(s.data->>'adres',200), s.data->>'status', s.data->>'opdrachtgever',
           s.data->'velden'->>'type_aansluiting', coalesce((s.data->>'gearchiveerd')::boolean,false),
           s.data->>'datum', s.data->>'klaarOp', s.bijgewerkt, s.bijgewerkt_door,
           (select count(*) from public.fotos f where f.schouw_id=s.id and not f.verwijderd and coalesce(f.data->>'status','')<>'vervallen')
    from public.schouwen s
    where not s.verwijderd and (p_bedrijf is null or s.bedrijf_id=p_bedrijf);
end $$;

-- foto's per dag, bedrijf en account (op basis van de laatste wijziging van de foto)
create or replace function public.dash_fotos(p_van timestamptz, p_bedrijf uuid default null)
returns table(dag date, bedrijf_id uuid, door uuid, aantal bigint)
language plpgsql stable security definer set search_path=public as $$
begin
  if not public.dash_mag(p_bedrijf) then raise exception 'Geen toegang'; end if;
  return query
    select (f.bijgewerkt at time zone 'Europe/Amsterdam')::date, f.bedrijf_id, f.bijgewerkt_door, count(*)
    from public.fotos f
    where not f.verwijderd and f.bijgewerkt>=p_van and (p_bedrijf is null or f.bedrijf_id=p_bedrijf)
    group by 1,2,3;
end $$;

revoke all on function public.dash_mag(uuid), public.dash_accounts(uuid), public.dash_bedrijven(uuid), public.dash_schouwen(uuid), public.dash_fotos(timestamptz,uuid) from public, anon;
grant execute on function public.dash_mag(uuid), public.dash_accounts(uuid), public.dash_bedrijven(uuid), public.dash_schouwen(uuid), public.dash_fotos(timestamptz,uuid) to authenticated;
