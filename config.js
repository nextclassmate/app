/* NextClassmate – Server-Einstellungen
   Hier kommen die zwei Werte aus Supabase rein (Project Settings → API):
   - supabaseUrl:     "Project URL", z. B. https://abcdefgh.supabase.co
   - supabaseAnonKey: der "anon public" bzw. "publishable" Schlüssel
   Beide dürfen öffentlich sein. NIEMALS den "service_role"/"secret" Schlüssel hier eintragen!
   Solange die Felder leer sind, läuft NextClassmate ohne Konten (Daten nur auf dem Gerät). */
window.KLASSLY_CONFIG = {
  supabaseUrl: 'https://nidludwxirhuhipxrvei.supabase.co',
  supabaseAnonKey: 'sb_publishable_NggnfIckOqUX0oKhQuEQEQ_BFQAqhVA',
  // Instagram-Name ohne @. Leer = kein Hinweis in der App
  instagram: 'nextclassmate',
};
// Ausgeblendete Bereiche. Auf true stellen, dann sind sie wieder da: Gespeicherte Daten bleiben erhalten.
const MIT_KLASSE = false; // Klasse mit Chat und geteilten Hausaufgaben. Vor dem Einschalten den Löschauftrag aus supabase/klasse-loeschen.sql entfernen
const MIT_LOHN = false;   // Münzen, Trophäen, Level und Shop. Ohne sie ist alles frei, was es vorher zu kaufen gab

// Geplanter KI-Bot (ki.js): Knopf in der Mitte der Leiste. Erst auf true stellen, wenn es ihn wirklich gibt, vorher verspricht der Knopf etwas, das die App nicht kann
const MIT_KI = false;

// Tägliche Erinnerung an den Lernplan als Push-Nachricht (lernplan-push.js). Erst auf true stellen, wenn supabase/lernplan-push.sql
// ausgeführt und die Funktion supabase/functions/lernplan-push eingerichtet ist. Bis dahin gibt es die Erinnerungen über den Kalender
const MIT_LERNPUSH = false;
