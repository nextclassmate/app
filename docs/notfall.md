# Notfall: Daten zurückholen

Jeden Tag geht eine geprüfte Kopie der Datenbank in das zweite Supabase-Projekt „NextClassmate-Sicherung“ (Irland). Aufbewahrt werden 7 Tage, bei einer Störung höchstens 30.

**Zuerst:** nichts löschen, aufschreiben, was wann passiert ist.

Welche Kopien gibt es? Im zweiten Projekt: `select tag, fertig, anzahl from sicherung.tage order by tag desc;`

## Nur ein Konto ist kaputt

Im zweiten Projekt die Zeile holen und im echten Projekt damit `public.planner` für dieses Konto ersetzen, `updated_at` auf `now()` setzen:

```sql
select zeile from sicherung.zeilen where tag = '2027-01-31' and tabelle = 'public.planner' and zeile->>'user_id' = '…';
```

## Das echte Projekt ist weg

Das zweite Projekt übernimmt.

1. Im zweiten Projekt diese Dateien aus `supabase/` der Reihe nach ausführen: `setup`, `klasse`, `spiele`, `bestenliste`, `bestenliste-hoch`, `benutzername`, `jetzt-ausfuehren`, `statistik`, `sicherheit`, `haertung`, `datenschutz`, `nutzerzahl`, `feedback-loeschen`, `lernplan-push`, `klasse-loeschen`, `sicherheits-update`.
2. `select * from sicherung.zurueckholen('2027-01-31');` mit dem letzten guten Tag. Danach `admin-board.sql` mit dem eigenen Benutzernamen.
3. Edge Functions neu anlegen, Anmelde-Einstellungen wie vorher setzen, Adresse und Schlüssel in `config.js` und die CSP anpassen, Datenschutzerklärung prüfen.
4. Vor dem Veröffentlichen klären, welcher Stand auf den Geräten gilt: Ein alter Stand vom Server kann beim Abgleich neuere Einträge auf einem angemeldeten Gerät löschen.
5. Mit einem Testkonto prüfen: anmelden, neues Konto anlegen, auf zwei Geräten speichern.
6. Konten, die nach dem Tag der Kopie gelöscht wurden, noch einmal löschen.
7. Ein neues zweites Projekt für die Sicherung anlegen.

Sind Daten verloren oder in fremde Hände geraten, kann eine Meldung an die Datenschutzaufsicht nötig sein, in der Regel innerhalb von 72 Stunden (Art. 33 DSGVO).
