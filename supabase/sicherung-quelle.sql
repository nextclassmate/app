-- NextClassmate: Sicherung, Teil 2 von 2. Im ECHTEN Supabase-Projekt ausführen, danach die Zeile aus sicherung-ziel.sql.
-- Kopiert einmal am Tag alle Tabellen der App und die Konten in das zweite Projekt (Irland). Nicht dabei: Anmelde-Sitzungen, Protokolle
-- mit IP-Adressen und die Zähler gegen Missbrauch. Fehlt eine Kopie, steht es im Admin-Board unter „Fehler“ und kommt als Push.
do $$ begin
  if to_regclass('public.profiles') is null then raise exception 'Halt: Diese Datei gehört in das echte Projekt von NextClassmate.'; end if;
end $$;
create extension if not exists dblink with schema extensions;
create extension if not exists pg_cron;
create schema if not exists nc_sicherung;
revoke all on schema nc_sicherung from public, anon, authenticated, service_role;
create table if not exists nc_sicherung.ziel (nur_einer boolean primary key default true check (nur_einer), projekt text not null, adresse text not null, seit timestamptz not null default now(), zuletzt timestamptz, gewarnt date);
alter table nc_sicherung.ziel enable row level security;
revoke all on nc_sicherung.ziel from public, anon, authenticated, service_role;

create or replace function nc_sicherung.kopieren() returns text
language plpgsql set search_path = '' as $$
declare v text; t date; r record; teil jsonb; soll jsonb := '{}'; n bigint; summe text; groesse int; konten bigint;
begin
  select adresse into v from nc_sicherung.ziel;
  if v is null then raise exception 'Es ist noch kein zweites Projekt verbunden'; end if;
  perform extensions.dblink_connect('nc', v);
  select x.t into t from extensions.dblink('nc', 'select sicherung.beginnen()') as x(t date);
  if t is null then perform extensions.dblink_disconnect('nc'); update nc_sicherung.ziel set zuletzt = now(), gewarnt = null; return 'Heute ist schon gesichert'; end if;
  for r in select format('%I.%I', s.nspname, c.relname) as tab, s.nspname || '.' || c.relname as name from pg_catalog.pg_class c join pg_catalog.pg_namespace s on s.oid = c.relnamespace
            where c.relkind = 'r' and ((s.nspname = 'public' and c.relname <> 'security_hits') or (s.nspname = 'auth' and c.relname in ('users', 'identities'))) order by 2 loop
    groesse := case when r.name = 'public.planner' then 1 else 300 end; -- ein Plan kann mehrere MB groß sein
    for teil in execute format('select jsonb_agg(z) from (select to_jsonb(x) as z, (row_number() over () - 1) / %s as g from %s x) y group by g', groesse, r.tab) loop
      perform * from extensions.dblink('nc', format('select sicherung.annehmen(%L, %L, %L)', t, r.name, teil)) as x(n int);
    end loop;
    execute format('select count(*), md5(string_agg(md5(to_jsonb(x)::text), '''' order by md5(to_jsonb(x)::text) collate "C")) from %s x', r.tab) into n, summe;
    if n > 0 then soll := soll || jsonb_build_object(r.name, jsonb_build_array(n, summe)); end if;
    if r.name = 'auth.users' then konten := n; end if;
  end loop;
  if not (select x.ok from extensions.dblink('nc', format('select sicherung.abschliessen(%L, %L)', t, soll)) as x(ok boolean)) then
    raise exception 'Die Kopie ist nicht vollständig angekommen';
  end if;
  perform extensions.dblink_disconnect('nc');
  update nc_sicherung.ziel set zuletzt = now(), gewarnt = null;
  return format('Gesichert und geprüft: %s Konten', konten);
exception when others then
  if 'nc' = any (coalesce(extensions.dblink_get_connections(), '{}')) then perform extensions.dblink_disconnect('nc'); end if;
  raise;
end $$;

-- Jede Stunde: Ist heute noch nichts gesichert, wird es versucht. Ohne Kopie seit 26 Stunden kommt einmal am Tag eine Meldung
create or replace function nc_sicherung.stuendlich() returns text
language plpgsql set search_path = '' as $$
declare z nc_sicherung.ziel; heute date := (now() at time zone 'Europe/Berlin')::date; grund text; mehr text;
begin
  select * into z from nc_sicherung.ziel;
  if not found or (z.zuletzt at time zone 'Europe/Berlin')::date = heute then return 'nichts zu tun'; end if;
  begin
    return nc_sicherung.kopieren();
  exception when others then
    get stacked diagnostics mehr = pg_exception_detail;
    grund := regexp_replace(sqlerrm || ' ' || coalesce(mehr, ''), 'password=\S+', 'password=…', 'g');
  end;
  if coalesce(z.zuletzt, z.seit) < now() - interval '26 hours' and z.gewarnt is distinct from heute then
    update nc_sicherung.ziel set gewarnt = heute;
    insert into public.app_events (device, kind, name, version, view) values ('s-sicherung', 'crash', left('SICHERUNG FEHLT: Die nächtliche Kopie klappt nicht. Ist das zweite Supabase-Projekt pausiert? ' || grund, 300), 'Server', 'sicherung');
  end if;
  return 'FEHLER: ' || grund;
end $$;

create or replace function nc_sicherung.verbinden(projekt text, passwort text) returns table (ergebnis text)
language plpgsql set search_path = '' as $$
declare h text; v text; letzter text := ''; mehr text; ref text := substring(projekt from '[a-z]{20}');
begin
  if ref is null or ref = 'nidludwxirhuhipxrvei' then raise exception 'Bitte die ID vom ZWEITEN Projekt eintragen'; end if;
  foreach h in array array['aws-0-eu-west-1.pooler.supabase.com', 'aws-1-eu-west-1.pooler.supabase.com', 'db.' || ref || '.supabase.co'] loop
    v := format('host=%s port=5432 dbname=postgres user=%s password=%s sslmode=require connect_timeout=10', h, case when h like 'db.%' then 'nc_kopie' else 'nc_kopie.' || ref end, passwort);
    begin
      perform extensions.dblink_connect('probe', v);
      perform extensions.dblink_disconnect('probe');
      insert into nc_sicherung.ziel (projekt, adresse) values (ref, v) on conflict (nur_einer) do update set projekt = excluded.projekt, adresse = excluded.adresse, seit = now(), zuletzt = null, gewarnt = null;
      ergebnis := 'GRÜN. ' || nc_sicherung.kopieren(); return next; return;
    exception when sqlclient_unable_to_establish_sqlconnection then
      get stacked diagnostics mehr = pg_exception_detail;
      letzter := letzter || ' | ' || coalesce(nullif(mehr, ''), sqlerrm);
    end;
  end loop;
  raise exception 'ROT: Keine Verbindung zum zweiten Projekt. %', regexp_replace(letzter, 'password=\S+', 'password=…', 'g');
end $$;
revoke all on all functions in schema nc_sicherung from public, anon, authenticated, service_role;
select cron.schedule('nextclassmate-sicherung', '23 * * * *', 'select nc_sicherung.stuendlich()');
select 'Fertig. Jetzt die Zeile aus dem zweiten Projekt hier ausführen.' as ergebnis;
