-- Zoofi online, stap 5: medewerkers archiveren, beheerders verwijderen.
-- Eén keer uitvoeren in Supabase: SQL Editor -> New query -> plakken -> Run. Mag vaker; er wordt niets gewist.
-- 1) Een schouw op 'verwijderd' zetten mag alleen een bedrijfsbeheerder of de masterbeheerder.
--    Een medewerker archiveert (vlag in de schouw zelf); de app laat hem alleen die knop zien.
-- 2) De app mag vragen of er al een masterbeheerder is (dan verbergt hij de knop 'Ik ben de masterbeheerder').

create or replace function public.schouwen_verwijderrecht() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.verwijderd and auth.uid() is not null and not public.is_bedrijfsbeheerder(new.bedrijf_id) then
    if tg_op = 'INSERT' then
      raise exception 'Alleen een beheerder mag schouwen verwijderen. Archiveer de schouw.' using errcode = '42501';
    end if;
    if not coalesce(old.verwijderd, false) then
      raise exception 'Alleen een beheerder mag schouwen verwijderen. Archiveer de schouw.' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists schouwen_verwijderrecht on public.schouwen;
create trigger schouwen_verwijderrecht before insert or update on public.schouwen
  for each row execute function public.schouwen_verwijderrecht();

-- alleen ja/nee: is er al een masterbeheerder? (geen namen of id's)
create or replace function public.er_is_masterbeheerder() returns boolean
language sql stable security definer set search_path = public as
$$ select exists(select 1 from beheerders) $$;
revoke all on function public.er_is_masterbeheerder() from public, anon;
grant execute on function public.er_is_masterbeheerder() to authenticated;
