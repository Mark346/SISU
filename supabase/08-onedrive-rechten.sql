-- Zoofi online, stap 8: de Edge Functions (service role) toegang geven tot de OneDrive-tabellen uit stap 7.
-- Nieuwe Supabase-projecten geven nieuwe tabellen niet meer vanzelf aan service_role. Gebruikers houden géén toegang.
-- Eén keer uitvoeren in Supabase: SQL Editor -> New query -> plakken -> Run. Mag vaker.
grant select, insert, update, delete on public.onedrive_koppeling to service_role;
grant select, insert, update, delete on public.onedrive_state to service_role;
