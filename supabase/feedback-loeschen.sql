-- NextClassmate: Knopf „Text löschen“ beim Feedback im Admin-Board
-- Einmal im Supabase "SQL Editor" ausführen (nach admin-board.sql). Mehrmals ausführen macht nichts kaputt.
-- Das Ausführen selbst löscht nichts. Gelöscht wird nur, was du im Board einzeln antippst.

create or replace function public.admin_feedback_loeschen(ptag date, ptext text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not exists (select 1 from public.admin_konto where user_id = auth.uid()) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  -- Sternebewertung: Der Text geht weg, die Sterne bleiben. Anderes Feedback verschwindet ganz
  if ptext ~ '^sterne[1-5]:' then
    update public.app_events set name = left(ptext, 7) || ': '
     where kind = 'feedback' and name = ptext and (at at time zone 'Europe/Berlin')::date = ptag;
  else
    delete from public.app_events
     where kind = 'feedback' and name = ptext and (at at time zone 'Europe/Berlin')::date = ptag;
  end if;
end $$;
revoke all on function public.admin_feedback_loeschen(date, text) from public, anon;
grant execute on function public.admin_feedback_loeschen(date, text) to authenticated;

notify pgrst, 'reload schema';
select 'Fertig! Du kannst jetzt im Admin-Board Texte löschen.' as ergebnis;
