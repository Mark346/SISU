-- Zoofi online, stap 7: koppeling met OneDrive / SharePoint per bedrijf.
-- Eén keer uitvoeren in Supabase: SQL Editor -> New query -> plakken -> Run. Mag vaker; er wordt niets gewist.
--
-- De sleutels van Microsoft (refresh token) staan hier en zijn voor NIEMAND in de app leesbaar:
-- geen enkele policy voor gebruikers, alleen de Edge Functions 'onedrive' en 'onedrive-terug' (service role) komen erbij.
-- Wat de app mag zien (gekoppeld, account, gekozen mappen) geeft de Edge Function 'onedrive' terug na controle van het lidmaatschap.

create table if not exists public.onedrive_koppeling(
  bedrijf_id uuid primary key references public.bedrijven(id) on delete cascade,
  account text,                          -- naam/e-mail van het gekoppelde Microsoft-account (ter info)
  refresh_token text not null,
  access_token text,
  verloopt timestamptz,                  -- wanneer access_token verloopt
  mappen jsonb not null default '{}'::jsonb, -- {fotos:{driveId,itemId,pad}, documenten:{…}, paf:{…}}
  gekoppeld_door uuid references auth.users(id) on delete set null,
  gekoppeld timestamptz not null default now(),
  bijgewerkt timestamptz not null default now());

-- eenmalige 'state' van het koppelen (tegen vervalste terugkeer van Microsoft); 10 minuten geldig
create table if not exists public.onedrive_state(
  state text primary key,
  bedrijf_id uuid not null references public.bedrijven(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  gemaakt timestamptz not null default now());

alter table public.onedrive_koppeling enable row level security;
alter table public.onedrive_state enable row level security;
-- bewust GEEN policies: gebruikers (anon en authenticated) kunnen deze tabellen niet lezen of schrijven
revoke all on public.onedrive_koppeling from anon, authenticated;
revoke all on public.onedrive_state from anon, authenticated;
