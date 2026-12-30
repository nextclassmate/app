-- NextClassmate: Sicherheits-Update (im Supabase "SQL Editor" ausführen, als LETZTE Datei, nach haertung.sql und datenschutz.sql).
-- ERST ausführen, wenn Version 12.69 oder neuer online ist. Mehrmals ausführen ist in Ordnung.
-- Es löscht keine Konten und keine Einträge von Nutzern. Rückgängig machen: siehe ganz unten.
--  1) Neuer Notfall-Code nur mit Passwort: Ein offenes Gerät reicht nicht mehr, um ein Konto zu übernehmen
--  2) Notfall-Code durchprobieren: Die Sperre zählt jetzt auch bei vielen Anfragen im selben Augenblick richtig
--  3) Konto löschen: auch Zähler und Anmelde-Protokoll zu diesem Konto werden gelöscht
--  4) Anmelde-Protokoll: höchstens 30 Tage
--  5) Neue Konten: nur Benutzername@klassly.local, keine echten E-Mail-Adressen, kein fremder Ballast
--  6) Klasse (ausgeblendet): Die alten Funktionen sind auch über Umwege nicht mehr aufrufbar
--  7) Tabelle planner: nur die Rechte, die die App braucht, und höchstens 8 MB je Konto

-- 1)
create or replace function public.notfall_code_setzen(passwort text, code_hash text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); k text := 'code:' || auth.uid()::text; ok boolean;
begin
  if me is null then raise exception 'not_allowed'; end if;
  if code_hash is null or code_hash !~ '^[0-9a-f]{64}$' then return false; end if;
  perform pg_advisory_xact_lock(hashtextextended(k, 0));
  if public._limited(k, 5, interval '1 hour') then raise exception 'too_many'; end if;
  select u.encrypted_password = extensions.crypt(coalesce(passwort, ''), u.encrypted_password) into ok from auth.users u where u.id = me;
  if ok is not true then perform public._hit(k); return false; end if;
  update public.profiles set recovery_hash = code_hash where id = me;
  return true;
end $$;
revoke all on function public.notfall_code_setzen(text, text) from public, anon;
grant execute on function public.notfall_code_setzen(text, text) to authenticated;
-- Der direkte Weg ist zu, und die Prüfsumme des Codes kann niemand mehr lesen, auch nicht im eigenen Konto
revoke all on public.profiles from anon, authenticated;
grant select (id, username, created_at) on public.profiles to authenticated;

-- 2) wie in haertung.sql, neu ist die Zeile mit pg_advisory_xact_lock
create or replace function public.reset_password_with_code(name text, code text, new_password text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare uid uuid; k text := 'reset:' || lower(left(coalesce(name, ''), 40));
begin
  perform pg_advisory_xact_lock(hashtextextended(k, 0));
  if public._limited(k, 5, interval '1 hour') then raise exception 'too_many'; end if;
  if coalesce(length(new_password), 0) not between 8 and 72 or coalesce(length(code), 0) <> 16 then return false; end if;
  select id into uid from public.profiles
   where username = lower(name)
     and recovery_hash is not null
     and recovery_hash = encode(extensions.digest(upper(code), 'sha256'), 'hex');
  if uid is null then perform public._hit(k); return false; end if;
  update auth.users set encrypted_password = extensions.crypt(new_password, extensions.gen_salt('bf', 10)), updated_at = now() where id = uid;
  update public.profiles set recovery_hash = null where id = uid; -- Code ist jetzt verbraucht
  delete from auth.sessions where user_id = uid; -- wer das alte Passwort kannte, fliegt raus
  return true;
end $$;
revoke all on function public.reset_password_with_code(text, text, text) from public;
grant execute on function public.reset_password_with_code(text, text, text) to anon, authenticated;

-- 3) Das Protokoll führt Supabase selbst. Ist es dort gesperrt oder anders aufgebaut, wird das Konto trotzdem gelöscht
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); nm text;
begin
  if me is null then raise exception 'not_allowed'; end if;
  select username into nm from public.profiles where id = me;
  delete from public.security_hits where key like '%:' || me::text or key = 'reset:' || nm;
  begin
    delete from auth.audit_log_entries where payload->>'actor_id' = me::text;
  exception when others then null;
  end;
  delete from auth.users where id = me;
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- 4) wie in datenschutz.sql, neu ist der letzte Block
create or replace function public._datenschutz_aufraeumen() returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.class_reports where created_at < now() - interval '90 days';
  delete from public.class_changes where at < now() - interval '30 days';
  delete from public.app_events where at < now() - interval '12 months';
  delete from public.security_hits where at < now() - interval '30 days' or (at < now() - interval '1 day' and key not like 'rename:%');
  begin
    delete from auth.audit_log_entries where created_at < now() - interval '30 days';
  exception when others then null;
  end;
end $$;
revoke all on function public._datenschutz_aufraeumen() from public, anon, authenticated;

-- 5) Der Benutzername kommt aus den Angaben beim Registrieren. Er muss zur Anmelde-Adresse passen
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare nm text := lower(new.raw_user_meta_data->>'username');
begin
  if nm is null or lower(coalesce(new.email, '')) <> nm || '@klassly.local' then raise exception 'name_passt_nicht'; end if;
  insert into public.profiles (id, username) values (new.id, nm);
  return new;
end $$;
-- Später darf sich die Anmelde-Adresse nur mit dem Benutzernamen ändern (change_username). Zusatzangaben bleiben klein
create or replace function public._konto_schutz() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if length(coalesce(new.raw_user_meta_data, '{}'::jsonb)::text) > 2000 then raise exception 'zu_gross'; end if;
  if tg_op = 'UPDATE' and new.email is distinct from old.email
     and not exists (select 1 from public.profiles p where p.id = new.id and p.username || '@klassly.local' = lower(new.email)) then raise exception 'name_passt_nicht'; end if;
  if tg_op = 'UPDATE' and coalesce(new.email_change, '') <> '' then raise exception 'name_passt_nicht'; end if;
  return new;
end $$;
revoke all on function public._konto_schutz() from public, anon, authenticated;
drop trigger if exists konto_schutz on auth.users;
create trigger konto_schutz before insert or update of email, email_change, raw_user_meta_data on auth.users
  for each row execute function public._konto_schutz();

-- 6) Nur die Rechte zum Aufrufen fallen weg, die Daten bleiben bis zur angekündigten Löschung am 27.01.2027
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig from pg_proc p where p.pronamespace = 'public'::regnamespace
    and p.proname in ('my_class', 'create_class', 'join_class', 'leave_class', 'add_post', 'mark_helpful', 'delete_post', 'report_post', 'ban_member', 'set_ranked', 'share_timetable', 'set_change', 'claim_referral', 'collect_referrals', 'submit_game_score', 'class_game_top')
  loop execute format('revoke all on function %s from public, anon, authenticated', f.sig); end loop;
end $$;

-- 7)
revoke all on public.planner from anon, authenticated;
grant select, insert, update, delete on public.planner to authenticated;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'planner_groesse') then
    alter table public.planner add constraint planner_groesse check (pg_column_size(data) < 8000000) not valid; -- gilt nur für neue Speicherungen
  end if;
end $$;

notify pgrst, 'reload schema';

-- Kontrolle: Es sollte dreimal „ok“ dastehen
select 'Notfall-Code nur mit Passwort' as was, case when not has_column_privilege('authenticated', 'public.profiles', 'recovery_hash', 'update') then 'ok' else 'PRÜFEN' end as ergebnis
union all select 'Schutz der Anmelde-Adresse', case when exists (select 1 from pg_trigger where tgname = 'konto_schutz') then 'ok' else 'PRÜFEN' end
union all select 'Klassen-Funktionen gesperrt', case when not has_function_privilege('authenticated', 'public.create_class(text, text)', 'execute') then 'ok' else 'PRÜFEN' end;

-- RÜCKGÄNGIG (nur wenn sich nach dem Update jemand nicht registrieren oder anmelden kann):
--   drop trigger if exists konto_schutz on auth.users;
--   grant update (recovery_hash) on public.profiles to authenticated;
--   danach setup.sql Abschnitt 2, sicherheit.sql, haertung.sql und datenschutz.sql noch einmal ausführen
