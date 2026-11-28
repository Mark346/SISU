-- Zoofi online, stap 3: beveiliging aanscherpen.
-- Eén keer uitvoeren in Supabase: SQL Editor -> New query -> plakken -> Run. Mag vaker; er wordt niets gewist.
-- 1) Alleen een bedrijfsbeheerder (of de app-beheerder) mag schouwen, foto's en opslagbestanden definitief verwijderen.
--    Gewone gebruikers lezen, maken en wijzigen zoals nu; verwijderen gaat in de app via het veld 'verwijderd'.
-- 2) Een uitnodiging openen verlaagt nooit je rol: een bedrijfsbeheerder blijft bedrijfsbeheerder.

-- ---------- schouwen ----------
drop policy if exists schouwen_bedrijf on public.schouwen;
drop policy if exists schouwen_lezen on public.schouwen;
drop policy if exists schouwen_maken on public.schouwen;
drop policy if exists schouwen_wijzigen on public.schouwen;
drop policy if exists schouwen_verwijderen on public.schouwen;
create policy schouwen_lezen on public.schouwen for select to authenticated
  using (public.is_lid(bedrijf_id));
create policy schouwen_maken on public.schouwen for insert to authenticated
  with check (public.is_lid(bedrijf_id));
create policy schouwen_wijzigen on public.schouwen for update to authenticated
  using (public.is_lid(bedrijf_id)) with check (public.is_lid(bedrijf_id));
create policy schouwen_verwijderen on public.schouwen for delete to authenticated
  using (public.is_bedrijfsbeheerder(bedrijf_id));

-- ---------- fotos ----------
drop policy if exists fotos_bedrijf on public.fotos;
drop policy if exists fotos_lezen on public.fotos;
drop policy if exists fotos_maken on public.fotos;
drop policy if exists fotos_wijzigen on public.fotos;
drop policy if exists fotos_verwijderen on public.fotos;
create policy fotos_lezen on public.fotos for select to authenticated
  using (public.is_lid(bedrijf_id));
create policy fotos_maken on public.fotos for insert to authenticated
  with check (public.is_lid(bedrijf_id));
create policy fotos_wijzigen on public.fotos for update to authenticated
  using (public.is_lid(bedrijf_id)) with check (public.is_lid(bedrijf_id));
create policy fotos_verwijderen on public.fotos for delete to authenticated
  using (public.is_bedrijfsbeheerder(bedrijf_id));

-- ---------- opslag 'fotos' (map per bedrijf: bedrijf_id/...) ----------
-- Uploaden (zonder overschrijven) en downloaden mag elk lid; overschrijven en wissen alleen een bedrijfsbeheerder.
drop policy if exists fotos_opslag on storage.objects;
drop policy if exists fotos_opslag_lezen on storage.objects;
drop policy if exists fotos_opslag_maken on storage.objects;
drop policy if exists fotos_opslag_wijzigen on storage.objects;
drop policy if exists fotos_opslag_verwijderen on storage.objects;
create policy fotos_opslag_lezen on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and public.is_lid(((storage.foldername(name))[1])::uuid));
create policy fotos_opslag_maken on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and public.is_lid(((storage.foldername(name))[1])::uuid));
create policy fotos_opslag_wijzigen on storage.objects for update to authenticated
  using (bucket_id = 'fotos' and public.is_bedrijfsbeheerder(((storage.foldername(name))[1])::uuid))
  with check (bucket_id = 'fotos' and public.is_bedrijfsbeheerder(((storage.foldername(name))[1])::uuid));
create policy fotos_opslag_verwijderen on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and public.is_bedrijfsbeheerder(((storage.foldername(name))[1])::uuid));

-- ---------- uitnodiging accepteren: rol nooit verlagen ----------
-- Zelfde functie als in 01-basis.sql; alleen de regel 'on conflict ... do update' is veranderd.
create or replace function public.accepteer_uitnodiging(p_code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare u uitnodigingen; mail text;
begin
  if auth.uid() is null then raise exception 'Niet ingelogd'; end if;
  select * into u from uitnodigingen where code = upper(trim(p_code)) for update;
  if not found then raise exception 'Deze uitnodiging bestaat niet'; end if;
  if u.gebruikt_door is not null and u.gebruikt_door<>auth.uid() then raise exception 'Deze uitnodiging is al gebruikt'; end if;
  if u.verloopt<now() then raise exception 'Deze uitnodiging is verlopen'; end if;
  select email into mail from auth.users where id = auth.uid();
  insert into leden(user_id,bedrijf_id,rol,email) values(auth.uid(),u.bedrijf_id,u.rol,mail)
    on conflict (user_id,bedrijf_id) do update set
      rol = case when leden.rol = 'beheerder_bedrijf' then leden.rol else excluded.rol end,
      email = excluded.email;
  update uitnodigingen set gebruikt_door = auth.uid(), gebruikt_op = now() where code = u.code;
  return u.bedrijf_id;
end $$;
