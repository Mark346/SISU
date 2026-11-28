-- Zoofi online, stap 4: opruimen door bedrijfsbeheerders (en de app-beheerder).
-- Eerst 03-beveiliging.sql uitvoeren. Dan dit: SQL Editor -> New query -> plakken -> Run. Mag vaker; er wordt niets gewist.
-- Een opgeruimde schouw blijft als lege 'grafsteen' in de tabel staan (zonder gegevens en zonder foto's).
-- Zo zet een telefoon die lang offline was hem niet per ongeluk terug.

alter table public.schouwen add column if not exists opgeruimd timestamptz;
alter table public.schouwen add column if not exists opgeruimd_door uuid references auth.users(id) on delete set null;

-- Opruimen: alleen via deze functie, alleen door een bedrijfsbeheerder van dat bedrijf of de app-beheerder.
-- De fotobestanden in de opslag wist de app zelf (via de opslag-API), direct na deze functie.
create or replace function public.ruim_schouw_op(p_id text) returns void
language plpgsql security definer set search_path = public as $$
declare b uuid;
begin
  if auth.uid() is null then raise exception 'Niet ingelogd'; end if;
  select bedrijf_id into b from schouwen where id = p_id;
  if not found then raise exception 'Schouw niet gevonden'; end if;
  if not public.is_bedrijfsbeheerder(b) then raise exception 'Alleen een bedrijfsbeheerder mag opruimen'; end if;
  delete from fotos where schouw_id = p_id and bedrijf_id = b;
  update schouwen
     set data = '{}'::jsonb, verwijderd = true, opgeruimd = now(), opgeruimd_door = auth.uid()
   where id = p_id and opgeruimd is null;
end $$;
revoke all on function public.ruim_schouw_op(text) from public, anon;
grant execute on function public.ruim_schouw_op(text) to authenticated;

-- Slot: een opgeruimde schouw kan niet meer gewijzigd of teruggezet worden (zo'n wijziging wordt stil overgeslagen).
create or replace function public.schouwen_opgeruimd_slot() returns trigger
language plpgsql as $$
begin
  if old.opgeruimd is not null then return null; end if;
  return new;
end $$;
drop trigger if exists schouwen_opgeruimd_slot on public.schouwen;
create trigger schouwen_opgeruimd_slot before update on public.schouwen
  for each row execute function public.schouwen_opgeruimd_slot();

-- Slot: geen nieuwe of gewijzigde foto's bij een opgeruimde schouw (wordt stil overgeslagen).
create or replace function public.fotos_opgeruimd_slot() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists(select 1 from schouwen where id = new.schouw_id and opgeruimd is not null) then return null; end if;
  return new;
end $$;
drop trigger if exists fotos_opgeruimd_slot on public.fotos;
create trigger fotos_opgeruimd_slot before insert or update on public.fotos
  for each row execute function public.fotos_opgeruimd_slot();
