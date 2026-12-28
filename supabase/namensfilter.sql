-- NextClassmate: Namensfilter auf dem Server
-- Einmal komplett im Supabase "SQL Editor" ausführen. Mehrmals ausführen macht nichts kaputt, es löscht und ändert keine Konten.
-- Prüft neue und geänderte Benutzernamen mit denselben Regeln wie die App (namen.js).
-- Die Muster sind um 13 Buchstaben verschoben (ROT13), damit hier keine lesbare Schimpfwortliste steht.
-- Neue Wörter in namen.js auch hier ergänzen: einfacher Buchstabe = "x+", doppelter = "x{2,}".

create or replace function public._name_erlaubt(name text) returns boolean
language plpgsql immutable set search_path = '' as $$
declare
  abc constant text := 'abcdefghijklmnopqrstuvwxyz';
  dreh constant text := 'nopqrstuvwxyzabcdefghijklm';
  -- Überall im Namen gesperrt
  ueberall constant text := translate('n+e+f+p+u+y+b+p+u+|n+e+f+p+u+t+r+v+t+r+|n+e+f+p+u+s+v+p+x+|s+v+p+x+|s+v+p+x+r+e+|j+v+p+u+f+r+e+|j+v+p+u+f+r+a+|s+b+g+m+r+|u+h+e+r+a+f+b+u+a+|f+p+u+y+n+z+c+r+|a+h+g{2,}r+|z+v+f{2,}t+r+o+h+e+g+|z+v+f+g+t+r+o+h+e+g+|o+n+f+g+n+e+q+|f+p+u+j+h+p+u+g+r+y+|x+n+a+n+x+r+|a+v+t{2,}r+e+|a+v+t{2,}n+|a+r+t+r+e+|m+v+t+r+h+a+r+e+|f+c+n+f+g+v+|z+b+a+t+b+y+b+v+q+|o+r+u+v+a+q+r+e+g+|i+b+y{2,}v+q+v+b+g+|v+q+v+b+g+|q+h+z{2,}x+b+c+s+|c+v+z{2,}r+y+|c+r+a+v+f+|i+n+t+v+a+n+|z+h+f+p+u+v+|g+v+g{2,}r+a+|f+p+u+j+n+a+m+y+h+g+f+p+u+r+e+|o+y+b+j+w+b+o+|q+v+y+q+b+|c+b+e+a+b+|c+b+e+a+u+h+o+|f+c+r+e+z+n+|b+a+n+a+v+r+e+|z+n+f+g+h+e+o+|b+e+t+n+f+z+h+f+|i+r+e+t+r+j+n+y+g+v+t+|x+v+a+q+r+e+s+v+p+x+r+e+|c+n+r+q+b+c+u+v+y+|c+r+q+b+c+u+v+y+|c+n+q+b+c+u+v+y+|f+p+u+r+v+f{2,}r+|f+p+u+r+v+f{2,}|x+n+p+x+r+|c+v+f{2,}r+e+|i+r+e+c+v+f{2,}|s+h+p+x+|z+b+g+u+r+e+s+h+p+x+|o+v+g+p+u+|p+h+a+g+|j+u+b+e+r+|c+h+f{2,}l+|n+f{2,}u+b+y+r+|q+v+p+x+u+r+n+q+|s+n+t{2,}b+g+|o+b{2,}o+f+|b+a+y+l+s+n+a+f+|u+v+g+y+r+e+|n+q+b+y+s+u+v+g+y+r+e+|f+v+r+t+u+r+v+y+|u+r+v+y+u+v+g+y+r+e+|t+b+r+o{2,}r+y+f+|u+v+z{2,}y+r+e+|u+b+y+b+p+n+h+f+g+|n+h+f+p+u+j+v+g+m+|a+n+m+v+f+p+u+j+r+v+a+|w+h+q+r+a+f+n+h+|u+n+x+r+a+x+e+r+h+m+|t+r+f+g+n+c+b+|g+r+e{2,}b+e+v+f+g+|n+y+d+n+v+q+n+|g+n+y+v+o+n+a+|b+e+b+f+c+h+|f+v+x+g+v+e+|n+z+p+v+x+|l+n+e{2,}n+x+|f+u+n+e+z+h+g+n+|x+h+e+j+n+|w+r+o+n+p+|o+y+l+n+g+|f+r+y+o+f+g+z+b+e+q+|n+z+b+x+y+n+h+s+|x+b+x+n+v+a+|u+r+e+b+v+a+|p+e+l+f+g+n+y+z+r+g+u+|n+z+x+b+l+v+z+|n+z+v+a+n+x+b+l+v+z+|f+c+n+f+g+v+f+|u+h+e+r+a+x+v+a+q+|t+n+f+w+h+q+r+a+|w+h+q+r+a+f+p+u+j+r+v+a+|g+v+g{2,}r+|n+e+f+p+u+x+e+v+r+p+u+r+e+|u+b+q+r+a+f+n+p+x+|j+v+k+r+e+|j+v+k{2,}r+e+|s+v+p+x+r+a+|s+v+p+x+q+v+p+u+|r+v+r+e+y+h+g+f+p+u+r+e+', abc, dreh);
  -- Auch dann gesperrt, wenn Zeichen dazwischen stehen (nur längere Wörter)
  lang constant text := translate('n+e+f+p+u+y+b+p+u+|n+e+f+p+u+t+r+v+t+r+|n+e+f+p+u+s+v+p+x+|j+v+p+u+f+r+e+|j+v+p+u+f+r+a+|u+h+e+r+a+f+b+u+a+|f+p+u+y+n+z+c+r+|z+v+f{2,}t+r+o+h+e+g+|z+v+f+g+t+r+o+h+e+g+|o+n+f+g+n+e+q+|f+p+u+j+h+p+u+g+r+y+|m+v+t+r+h+a+r+e+|z+b+a+t+b+y+b+v+q+|o+r+u+v+a+q+r+e+g+|i+b+y{2,}v+q+v+b+g+|q+h+z{2,}x+b+c+s+|f+p+u+j+n+a+m+y+h+g+f+p+u+r+e+|o+y+b+j+w+b+o+|c+b+e+a+u+h+o+|b+a+n+a+v+r+e+|z+n+f+g+h+e+o+|b+e+t+n+f+z+h+f+|i+r+e+t+r+j+n+y+g+v+t+|x+v+a+q+r+e+s+v+p+x+r+e+|c+n+r+q+b+c+u+v+y+|c+r+q+b+c+u+v+y+|c+n+q+b+c+u+v+y+|f+p+u+r+v+f{2,}r+|f+p+u+r+v+f{2,}|i+r+e+c+v+f{2,}|z+b+g+u+r+e+s+h+p+x+|n+f{2,}u+b+y+r+|q+v+p+x+u+r+n+q+|b+a+y+l+s+n+a+f+|n+q+b+y+s+u+v+g+y+r+e+|f+v+r+t+u+r+v+y+|u+r+v+y+u+v+g+y+r+e+|t+b+r+o{2,}r+y+f+|u+v+z{2,}y+r+e+|u+b+y+b+p+n+h+f+g+|n+h+f+p+u+j+v+g+m+|a+n+m+v+f+p+u+j+r+v+a+|w+h+q+r+a+f+n+h+|u+n+x+r+a+x+e+r+h+m+|t+r+f+g+n+c+b+|g+r+e{2,}b+e+v+f+g+|n+y+d+n+v+q+n+|g+n+y+v+o+n+a+|f+u+n+e+z+h+g+n+|f+r+y+o+f+g+z+b+e+q+|n+z+b+x+y+n+h+s+|p+e+l+f+g+n+y+z+r+g+u+|n+z+x+b+l+v+z+|n+z+v+a+n+x+b+l+v+z+|f+c+n+f+g+v+f+|u+h+e+r+a+x+v+a+q+|t+n+f+w+h+q+r+a+|w+h+q+r+a+f+p+u+j+r+v+a+|n+e+f+p+u+x+e+v+r+p+u+r+e+|u+b+q+r+a+f+n+p+x+|s+v+p+x+q+v+p+u+|r+v+r+e+y+h+g+f+p+u+r+e+', abc, dreh);
  -- Nur als eigenes Wort gesperrt
  ganz constant text := '^(' || translate('n+e+f+p+u+|u+h+e+r+|u+h+e+r+a+|a+n+m+v+|a+n+m+v+f+|n+a+n+y+|n+a+h+f+|f+r+k+|f+r+k+l+|c+b+e+a+|p+b+p+x+|p+h+z+|n+f{2,}|f+y+h+g+|g+v+g+f+|f+c+n+f+g+|z+b+a+t+b+|n+f{2,}v+|s+n+t+|t+n+l+|f+p+u+j+h+y+|y+r+f+o+r+|u+b+z+b+|w+h+q+r+a+|x{2,}|c+h+g+n+|x+n+p+x+n+|c+b+c+b+|c+v+f{2,}r+|f+p+u+j+n+a+m+|i+b+y{2,}c+s+b+f+g+r+a+|q+r+c{2,}|g+e+b+g{2,}r+y+|u+f+|u+h+f+b+|u+q+s+|q+e+b+t+r+a+|x+v+s{2,}r+e+|q+r+n+y+r+e+|x+b+x+f+', abc, dreh) || ')$';
  roh text := lower(coalesce(name, ''));
  fassung text; teil text; einzeln text;
begin
  if roh ~ '(^|[^0-9])1488([^0-9]|$)' then return false; end if;
  -- Einmal wie getippt, dann mit Zahlen als Buchstaben (1 kann i oder l sein)
  foreach fassung in array array[roh, translate(roh, '0134578', 'oieastb'), translate(roh, '0134578', 'oleastb')] loop
    einzeln := '';
    foreach teil in array regexp_split_to_array(fassung, '[^a-z]+') loop
      if teil ~ ueberall or teil ~ ganz then return false; end if;
      -- Einzeln getippte Buchstaben zusammensetzen
      if length(teil) = 1 then einzeln := einzeln || teil;
      elsif teil <> '' then
        if length(einzeln) > 2 and (einzeln ~ ueberall or einzeln ~ ganz) then return false; end if;
        einzeln := '';
      end if;
    end loop;
    if length(einzeln) > 2 and (einzeln ~ ueberall or einzeln ~ ganz) then return false; end if;
    if regexp_replace(fassung, '[^a-z]+', '', 'g') ~ lang then return false; end if;
  end loop;
  return true;
end $$;
revoke all on function public._name_erlaubt(text) from public, anon, authenticated;

-- Gilt beim Registrieren und beim Umbenennen. Der Fehlercode ist derselbe wie bei „Name schon vergeben“, den kennt die App schon
create or replace function public._name_pruefen() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not public._name_erlaubt(new.username) then
    raise exception 'name_gesperrt' using errcode = 'unique_violation';
  end if;
  return new;
end $$;
revoke all on function public._name_pruefen() from public, anon, authenticated;
drop trigger if exists name_pruefen on public.profiles;
create trigger name_pruefen before insert or update of username on public.profiles
  for each row execute function public._name_pruefen();

-- Zur Kontrolle: Gibt es schon Konten mit einem gesperrten Namen?
select 'Fertig! ' || case when count(*) = 0 then 'Kein vorhandener Name ist gesperrt.'
  else 'Diese vorhandenen Namen wären gesperrt: ' || string_agg(username, ', ') end as ergebnis
  from public.profiles where not public._name_erlaubt(username);
