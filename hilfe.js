/* NextClassmate – Hilfe: kurze Antworten mit einem Knopf, der direkt an die richtige Stelle führt. */
'use strict';
const HILFE = [
  ['Wie finde ich eine Erklärung zu einem Thema?', 'Tippe oben rechts auf die Lupe und gib das Thema ein, zum Beispiel „Dreisatz“. Oder geh auf „Lernplan“, tippe oben auf „Themen“ und wähle ein Fach. Auf der Themenseite findest du Erklärung, Übungen, Quiz und Karteikarten zusammen.', 'Thema suchen', () => sucheAuf()],
  ['Wie übe ich?', 'Geh auf „Lernplan“ und dann oben auf „Üben“. Dort findest du Quiz, interaktive Übungen und Vokabeln. Unter „Aufgaben mit Lösungsweg“ bekommst du acht Aufgaben und kannst dir zu jeder die Lösung zeigen lassen.', 'Zum Üben', () => showView('ueben')],
  ['Wie trage ich meinen Stundenplan ein?', 'Geh auf „Plan“ und dann oben auf „Stundenplan“. Du kannst ein Foto von deinem Plan machen oder die Fächer selbst antippen. Prüfe danach kurz, ob alles stimmt.', 'Zum Stundenplan', () => showView('timetable')],
  ['Wie lade ich Mitschüler ein?', 'Geh auf „Plan“ und dann oben auf „Stundenplan“. Unten findest du „Mitschüler einladen“. Zeig den QR-Code oder teile den Link, dann können sie deinen Stundenplan übernehmen. Mit „Nur die App“ gibst du nichts von dir weiter. Dein Name, deine Lehrkräfte und deine Noten sind nie dabei, Räume nur im QR-Code und nur, wenn du es einschaltest.', 'Zum Stundenplan', () => showView('timetable')],
  ['Wie setze ich mir ein Ziel?', 'Such dir aus, was du dir vornimmst und wie oft in der Woche. Auf „Heute“ steht dann jeden Tag ein kleiner Schritt dazu. Über „Ändern“ passt du dein Ziel an oder löschst es. Es bleibt nur auf diesem Gerät.', 'Mein Ziel', () => zlAuf()],
  ['Wie schreibe ich eine Hausaufgabe auf?', 'Geh auf „Plan“ und tippe auf das Fach oder auf das Plus. Wenn du sie erledigt hast, tippst du auf den Kreis davor.', 'Hausaufgabe aufschreiben', () => openHomework()],
  ['Wie bereite ich mich auf einen Test vor?', 'Trag den Test mit Datum und Themen ein. Die App teilt die Themen auf die Tage davor auf und zeigt dir auf „Heute“, was dran ist.', 'Test eintragen', () => openEvent()],
  ['Wie bereite ich ein Referat vor?', 'Trag dein Referat ein. Die App teilt die Arbeit in kleine Schritte bis zu dem Tag auf. Du schreibst dir Stichwortkarten und übst damit laut, während die Stoppuhr läuft.', 'Referat vorbereiten', () => refStart()],
  ['Was sind Karteikarten?', 'Vorne steht eine Frage, hinten die Antwort. Du überlegst, drehst um und sagst, ob du es wusstest. Was du nicht wusstest, kommt bald wieder dran.', 'Zu den Karteikarten', () => { openDeckId = null; showView('cards'); }],
  ['Wo finde ich Noten, Rechner oder Spiele?', 'Deine Noten siehst du auf „Heute“ und unter „Plan“ bei „Noten“. Rechner, Meine Schrift, Fokus-Timer, Musikinstrumente und Spiele findest du unter „Ordner“, wenn du oben auf „Tools“ tippst.'],
  ['Kann ich auf ein Arbeitsblatt schreiben?', 'Ja. Öffne einen Scan, ein PDF oder ein Bild und tippe auf „Beschriften“. Dort gibt es Stift, Marker und Radierer. Mit „Meine Schrift“ tippst du einen Text, und er steht in deiner Handschrift auf dem Blatt. Mit zwei Fingern verschiebst und vergrößerst du das Blatt. Dein Original bleibt dabei unverändert, und du kannst es weiter einzeln speichern.', 'Zu den Ordnern', () => showView('dateien')],
  ['Kann ich mit meinem Arbeitsblatt lernen?', 'Ja. Öffne einen Scan, ein PDF oder ein Bild und tippe auf „Lernen“. Bei „Abfragen“ wischst du über Lösungen oder Wörter und hältst sie so zu. Danach überlegst du und tippst zum Aufdecken. Bei „Karteikarte machen“ wischst du erst über die Frage und dann über die Antwort. Die App liest den Text auf deinem Gerät und macht daraus eine Karte. Schau kurz drüber: Handschrift und Formeln liest sie nicht zuverlässig.', 'Zu den Ordnern', () => showView('dateien')],
  ['Warum sehe ich meine Ordner nicht auf meinem anderen Gerät?', 'Ordner und alles darin gibt es nur auf dem Gerät, auf dem du sie angelegt hast, auch wenn du auf beiden mit demselben Konto angemeldet bist. Deine Scans werden nämlich nicht hochgeladen. Nur die Ordner für deine Fächer erscheinen überall, weil sie aus dem Stundenplan kommen. Löschst du auf einem Gerät einen Ordner, bleibt er auf dem anderen. Nimm am besten immer dasselbe Gerät, zum Beispiel dein iPad. Brauchst du eine Datei woanders, öffne sie und tippe auf „Speichern“.', 'Zu den Ordnern', () => showView('dateien')],
  ['Wie scanne ich ein Arbeitsblatt?', 'Geh auf „Ordner“ und tippe auf „Blatt scannen“. Du fotografierst das Blatt, die App schneidet es gerade und legt es als PDF in den Ordner vom Fach. Für jedes Fach in deinem Stundenplan gibt es von selbst einen Ordner. Aus „Meine Schrift“ und dem Rechner legst du Texte, Rechnungen und Graphen mit „In den Ordner“ dazu. Scans, PDFs und Bilder kannst du von dort auch in Goodnotes öffnen. Auch eigene PDFs, Bilder und Notizen und Themen aus der App kannst du dort ablegen. Löschen kannst du einen Ordner oben rechts über „Bearbeiten“. Alles bleibt nur auf diesem Gerät.', 'Zu den Ordnern', () => showView('dateien')],
  ['Brauche ich ein Konto?', 'Nein. Ohne Konto liegen deine Einträge nur auf diesem Gerät. Mit Konto (ab 16 Jahren) liegen deine Daten zusätzlich auf unserem Server in der EU, damit du sie auf jedem Gerät hast. NextClassmate ist kostenlos.'],
  ['Wie gehen meine Daten nicht verloren?', 'Ohne Konto: Speichere ab und zu eine Sicherung. Das ist eine Datei, aus der du alles wiederherstellen kannst. Du findest sie in den Einstellungen unter „Sicherung“.', 'Zu den Einstellungen', () => showView('settings')],
  ['Ich habe mein Passwort vergessen.', 'Tippe beim Anmelden auf „Passwort vergessen?“ und gib deinen Notfall-Code ein. Den hast du beim Erstellen des Kontos bekommen. Weil wir keine E-Mail-Adresse von dir haben, können wir dir ohne diesen Code kein neues Passwort geben. Wenn du noch angemeldet bist, speichere am besten gleich eine Sicherung.', 'Zu den Einstellungen', () => showView('settings')],
  ['Was, wenn andere mein Gerät mitbenutzen?', 'Tippe in den Einstellungen auf „Abmelden“ und lass die Daten von diesem Gerät löschen. In deinem Konto bleibt alles. Ohne Konto gibt es keinen eigenen Schutz: Wer dein entsperrtes Gerät hat, sieht deine Einträge. Speichere dann vorher eine Sicherung und lösche danach alles.', 'Zu den Einstellungen', () => showView('settings')],
  ['Wie lösche ich mein Konto?', 'In den Einstellungen bei deinem Konto auf „Konto löschen“. Dein Konto und die Einträge darin sind dann weg, auf deinem Gerät bleiben sie. Willst du nur deine Einträge löschen und das Konto behalten, nimm „Alle Daten löschen“.', 'Zu den Einstellungen', () => showView('settings')],
  ['Kann ich mich auf die Lernzettel verlassen?', 'Sie sind mit Hilfe von KI geschrieben. Rechnungen und viele Fakten wurden nachgeprüft, trotzdem können Fehler darin sein. Im Zweifel gilt dein Schulbuch oder was deine Lehrkraft sagt. Wenn dir ein Fehler auffällt, sag uns bitte Bescheid.', 'Fehler melden', () => { showView('settings'); $('#feedback-btn').click(); }],
  ['Wer hilft mir, und wie schnell?', 'Hinter NextClassmate steht eine einzelne Person, Leopold Beuer. Schreib an moldoc.kontakt@icloud.com, auf Deutsch oder Englisch. Eine feste Antwortzeit gibt es nicht. Nach deinem Passwort oder deinem Notfall-Code fragen wir nie.'],
  ['Wie bekomme ich die App auf den Startbildschirm?', 'NextClassmate läuft im Browser, du musst nichts aus einem Store laden. Du kannst sie aber wie eine App auf den Startbildschirm legen.', 'Schritt für Schritt zeigen', () => showInstallGuide(0)],
  ['Wie kann ich leichter lesen?', 'In den Einstellungen unter „Aussehen“ gibt es „Leichter lesen“. Dort schaltest du eine größere Schrift und mehr Abstand zwischen Buchstaben, Wörtern und Zeilen ein, einzeln oder zusammen.', 'Leichter lesen öffnen', () => lesenAuf()],
  ['Etwas funktioniert nicht.', 'Lade die Seite einmal neu. Wenn das nicht hilft, schreib uns kurz, was passiert ist.', 'Fehler melden', () => { showView('settings'); $('#feedback-btn').click(); }],
];
function hilfeAuf() {
  if (document.querySelector('dialog[open]')) return;
  const dlg = el('dialog', { class: 'hilfe', 'aria-label': 'Hilfe' });
  const zu = () => dlg.close();
  dlg.append(el('div', { class: 'hilfe-top' }, el('h2', {}, 'Hilfe'), el('button', { class: 'nc-icon', type: 'button', 'aria-label': 'Hilfe schließen', onclick: zu }, uiIcon('x'))),
    el('div', { class: 'hilfe-list' }, HILFE.map(([q, a, knopf, go]) => el('details', { name: 'hilfe' }, el('summary', {}, el('span', {}, q), uiIcon('chevron-down')), el('p', {}, a), knopf && el('button', { class: 'btn primary', type: 'button', onclick: () => { zu(); go(); } }, knopf)))));
  dlg.addEventListener('click', (e) => { if (e.target === dlg) zu(); });
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg); dlg.showModal();
}
$$('[data-hilfe]').forEach((b) => b.addEventListener('click', hilfeAuf));

/* ---------- Leichter lesen: große Schrift und mehr Abstand (lesen.css) ---------- */
// „Mehr Abstand“ steht absichtlich nicht in state.settings: So bleibt es auf dem Gerät und geht weder ins Konto noch in die Sicherung oder die Statistik.
// Die App fragt nie nach dem Grund, denn das wären Gesundheitsdaten. boot.js setzt die Klasse schon vor dem ersten Bild.
const LUFT_KEY = 'schulplaner.luft';
function lesenZeigen() { $('#gross-toggle').checked = !!state.settings.gross; $('#luft-toggle').checked = document.documentElement.classList.contains('luft'); }
function grosseSchrift(an) { state.settings.gross = an; save(); applyTheme(); lesenZeigen(); }
function mehrAbstand(an) { try { if (an) localStorage.setItem(LUFT_KEY, '1'); else localStorage.removeItem(LUFT_KEY); } catch (e) { /* gilt dann nur bis zum Schließen */ } document.documentElement.classList.toggle('luft', an); lesenZeigen(); }
function lesenAuf() { showView('settings'); $('#lesen-set').open = true; $('#lesen-set').scrollIntoView({ block: 'center' }); }
$('#gross-toggle').addEventListener('change', (e) => grosseSchrift(e.target.checked));
$('#luft-toggle').addEventListener('change', (e) => mehrAbstand(e.target.checked));
{ const o = showView; showView = function (name, ...a) { const r = o.call(this, name, ...a); if (name === 'settings') lesenZeigen(); return r; }; }
S_ORTE.push(['Leichter lesen', 'a-large-small', 'settings', 'grosse schrift schriftgrosse abstand zeilenabstand lesbar lesen']);
