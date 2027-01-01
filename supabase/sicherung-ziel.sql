-- NextClassmate: Sicherung, Teil 1 von 2. NUR im ZWEITEN Supabase-Projekt („NextClassmate-Sicherung“, Region Irland) ausführen.
-- Hier kommt jede Nacht eine Kopie der echten Datenbank an. Am Ende erscheint eine Zeile mit einem neuen Zugang.
-- Diese Zeile gehört nur in den SQL Editor des echten Projekts, nie in einen Chat. Noch einmal ausführen gibt einen neuen Zugang, der alte gilt dann nicht mehr.
do $$ begin
  if to_regclass('public.profiles') is not null and exists (select 1 from auth.users) then
    raise exception 'Halt: Das ist das echte Projekt. Diese Datei gehört in das zweite Projekt für die Sicherung.';
  end if;
end $$;
create extension if not exists pgcrypto with schema extensions;
create extension if not exists pg_cron;
create schema if not exists sicherung;
revoke all on schema sicherung from public, anon, authenticated, service_role;
create table if not exists sicherung.tage (tag date primary key, begonnen timestamptz not null default now(), fertig timestamptz, anzahl jsonb);
create table if not exists sicherung.zeilen (tag date not null references sicherung.tage on delete cascade, tabelle text not null, zeile jsonb not null);
create index if not exists zeilen_tag on sicherung.zeilen (tag, tabelle);
alter table sicherung.tage enable row level security;
alter table sicherung.zeilen enable row level security;
revoke all on all tables in schema sicherung from public, anon, authenticated, service_role;

-- Der Zugang darf nur diese drei Funktionen aufrufen: nichts lesen, nichts löschen, keine fertige Sicherung ändern
create or replace function sicherung.beginnen() returns date
language plpgsql security definer set search_path = '' as $$
declare t date := (now() at time zone 'Europe/Berlin')::date;
begin
  if exists (select 1 from sicherung.tage where tag = t and fertig is not null) then return null; end if;
  delete from sicherung.tage where tag = t;
  insert into sicherung.tage (tag) values (t);
  return t;
end $$;
create or replace function sicherung.annehmen(t date, tab text, teil jsonb) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform 1 from sicherung.tage where tag = t and fertig is null for share;
  if not found then raise exception 'Diese Sicherung ist nicht offen'; end if;
  insert into sicherung.zeilen (tag, tabelle, zeile) select t, tab, x from jsonb_array_elements(teil) x;
  get diagnostics n = row_count;
  return n;
end $$;
-- Erst wenn jede Tabelle genau gleich angekommen ist (Anzahl und Prüfsumme), gilt die Sicherung. Dann gehen die alten weg
create or replace function sicherung.abschliessen(t date, soll jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
declare ist jsonb;
begin
  select coalesce(jsonb_object_agg(tabelle, jsonb_build_array(n, summe)), '{}') into ist from (
    select tabelle, count(*) as n, md5(string_agg(md5(zeile::text), '' order by md5(zeile::text) collate "C")) as summe
      from sicherung.zeilen where tag = t group by tabelle) x;
  if ist is distinct from soll or not ist ? 'auth.users' then return false; end if;
  update sicherung.tage set fertig = now(), anzahl = ist where tag = t and fertig is null;
  if not found then return false; end if;
  delete from sicherung.tage where tag < t - 6;
  return true;
end $$;
revoke all on function sicherung.beginnen(), sicherung.annehmen(date, text, jsonb), sicherung.abschliessen(date, jsonb) from public, anon, authenticated, service_role;

-- Auch wenn nichts Neues mehr ankommt: Nach 30 Tagen ist jede Sicherung weg, so steht es in der Datenschutzerklärung
select cron.schedule('sicherung-loeschfrist', '40 4 * * *', $$delete from sicherung.tage where tag < (now() at time zone 'Europe/Berlin')::date - 29$$);

-- Nur im Notfall, wenn das echte Projekt weg ist: Dieses Projekt übernimmt. Vorher die SQL-Dateien der App hier ausführen (docs/notfall.md)
create or replace function sicherung.zurueckholen(t date) returns table (tab text, anzahl bigint)
language plpgsql set search_path = '' as $$
declare r record; spalten text; s record;
begin
  if not exists (select 1 from sicherung.tage where tag = t and fertig is not null) then raise exception 'Für diesen Tag gibt es keine fertige Sicherung'; end if;
  if exists (select 1 from auth.users) then raise exception 'Hier gibt es schon Konten. Zurückholen geht nur in ein leeres Projekt'; end if;
  for r in select distinct z.tabelle from sicherung.zeilen z where z.tag = t loop
    if to_regclass(r.tabelle) is null and r.tabelle not like 'public.admin%' then raise exception 'Die Tabelle % fehlt noch. Bitte erst die SQL-Dateien der App ausführen', r.tabelle; end if;
  end loop;
  execute 'set local session_replication_role = replica'; -- keine Auslöser beim Einspielen
  for r in select c.oid::regclass::text as tabelle from pg_catalog.pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' loop
    execute format('delete from %s', r.tabelle);
  end loop;
  for r in select distinct z.tabelle from sicherung.zeilen z where z.tag = t order by 1 loop
    if to_regclass(r.tabelle) is null then tab := r.tabelle || ' ausgelassen, kommt mit admin-board.sql neu'; anzahl := 0; return next; continue; end if;
    select string_agg(quote_ident(a.attname), ', ') into spalten from pg_catalog.pg_attribute a
     where a.attrelid = r.tabelle::regclass and a.attnum > 0 and not a.attisdropped and a.attgenerated = ''
       and exists (select 1 from sicherung.zeilen z where z.tag = t and z.tabelle = r.tabelle and z.zeile ? a.attname);
    execute format('insert into %1$s (%2$s) overriding system value select %2$s from sicherung.zeilen z, lateral jsonb_populate_record(null::%1$s, z.zeile) where z.tag = $1 and z.tabelle = $2', r.tabelle, spalten) using t, r.tabelle;
    get diagnostics anzahl = row_count;
    for s in select a.attname, pg_get_serial_sequence(r.tabelle, a.attname) as folge from pg_catalog.pg_attribute a
              where a.attrelid = r.tabelle::regclass and a.attnum > 0 and not a.attisdropped and r.tabelle not like 'auth.%' and pg_get_serial_sequence(r.tabelle, a.attname) is not null loop
      execute format('select setval(%L, greatest((select max(%I) from %s), 1))', s.folge, s.attname, r.tabelle);
    end loop;
    tab := r.tabelle; return next;
  end loop;
  execute 'set local session_replication_role = origin';
end $$;
revoke all on function sicherung.zurueckholen(date) from public, anon, authenticated, service_role;

-- Der Zugang mit zufälligem Passwort
do $$
declare pw text := encode(extensions.gen_random_bytes(24), 'hex');
begin
  if not exists (select 1 from pg_roles where rolname = 'nc_kopie') then create role nc_kopie login; end if;
  execute format('alter role nc_kopie with login password %L connection limit 3', pw);
  grant usage on schema sicherung to nc_kopie;
  grant execute on function sicherung.beginnen(), sicherung.annehmen(date, text, jsonb), sicherung.abschliessen(date, jsonb) to nc_kopie;
  perform set_config('nc.zeile', format('select * from nc_sicherung.verbinden(''HIER-DIE-PROJEKT-ID'', ''%s'');', pw), false);
end $$;
select current_setting('nc.zeile') as "Diese Zeile kopieren und im ECHTEN Projekt ausführen";
