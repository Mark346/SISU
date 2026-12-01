-- Zoofi online, stap 9: feedback (verbeterpunten) uit de app.
-- Eén keer uitvoeren in Supabase: SQL Editor -> New query -> plakken -> Run. Mag vaker; er wordt niets gewist.
-- Iedere ingelogde gebruiker kan feedback sturen en ziet alleen zijn eigen feedback.
-- Alleen de masterbeheerder ziet alles en kan afvinken (klaar), heropenen of verwijderen (feedback.html).

create table if not exists public.feedback(
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  email text,
  bedrijf_id uuid references public.bedrijven(id) on delete set null,
  tekst text not null check (char_length(tekst) between 1 and 4000),
  pagina text check (char_length(pagina) <= 300),
  versie text check (char_length(versie) <= 40),
  toestel text check (char_length(toestel) <= 300),
  status text not null default 'open' check (status in ('open','klaar')),
  gemaakt timestamptz not null default now(),
  afgehandeld timestamptz);
create index if not exists feedback_status on public.feedback(status, gemaakt desc);

-- afzender en status zet de database zelf (niet te vervalsen vanuit de app)
create or replace function public.feedback_nieuw() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  new.user_id := auth.uid();
  new.email := (select email from auth.users where id = auth.uid());
  new.status := 'open'; new.afgehandeld := null; new.gemaakt := now();
  if new.bedrijf_id is not null and not public.is_lid(new.bedrijf_id) then new.bedrijf_id := null; end if;
  return new;
end $$;
drop trigger if exists feedback_nieuw on public.feedback;
create trigger feedback_nieuw before insert on public.feedback for each row execute function public.feedback_nieuw();

alter table public.feedback enable row level security;
drop policy if exists feedback_sturen on public.feedback;
create policy feedback_sturen on public.feedback for insert to authenticated with check (auth.uid() is not null);
drop policy if exists feedback_lezen on public.feedback;
create policy feedback_lezen on public.feedback for select to authenticated using (user_id = auth.uid() or public.is_beheerder());
drop policy if exists feedback_afvinken on public.feedback;
create policy feedback_afvinken on public.feedback for update to authenticated using (public.is_beheerder()) with check (public.is_beheerder());
drop policy if exists feedback_weg on public.feedback;
create policy feedback_weg on public.feedback for delete to authenticated using (public.is_beheerder());

revoke all on public.feedback from anon;
grant select, insert, update, delete on public.feedback to authenticated;
grant select, insert, update, delete on public.feedback to service_role;
