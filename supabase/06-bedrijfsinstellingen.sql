-- Zoofi online, stap 6: instellingen per bedrijf (In- en output, standaardwaarden, PAF-koppelingen).
-- Eén keer uitvoeren in Supabase: SQL Editor -> New query -> plakken -> Run. Mag vaker; er wordt niets gewist.
-- Iedereen van het bedrijf leest de instellingen; alleen een bedrijfsbeheerder of de masterbeheerder past ze aan.

create table if not exists public.bedrijf_instellingen(
  bedrijf_id uuid primary key references public.bedrijven(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  bijgewerkt timestamptz not null default now(),
  bijgewerkt_door uuid references auth.users(id) on delete set null);

alter table public.bedrijf_instellingen enable row level security;

drop policy if exists instellingen_lezen on public.bedrijf_instellingen;
create policy instellingen_lezen on public.bedrijf_instellingen for select to authenticated
  using (public.is_lid(bedrijf_id));
drop policy if exists instellingen_maken on public.bedrijf_instellingen;
create policy instellingen_maken on public.bedrijf_instellingen for insert to authenticated
  with check (public.is_bedrijfsbeheerder(bedrijf_id));
drop policy if exists instellingen_wijzigen on public.bedrijf_instellingen;
create policy instellingen_wijzigen on public.bedrijf_instellingen for update to authenticated
  using (public.is_bedrijfsbeheerder(bedrijf_id)) with check (public.is_bedrijfsbeheerder(bedrijf_id));

revoke all on public.bedrijf_instellingen from anon;
grant select, insert, update on public.bedrijf_instellingen to authenticated;

-- tijd en wie het laatst aanpaste (functie uit 02-sync.sql)
drop trigger if exists instellingen_bijgewerkt on public.bedrijf_instellingen;
create trigger instellingen_bijgewerkt before insert or update on public.bedrijf_instellingen
  for each row execute function public.zet_bijgewerkt();
