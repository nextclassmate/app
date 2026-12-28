/* NextClassmate – schneller Start: Diese Datei lädt als letzte der sofort nötigen Dateien.
   In der index.html stehen zwei Arten von Skripten:
   - <script src="…">                  braucht die App für „Heute“, Aufgaben, Stundenplan, Noten, Einstellungen und die Anmeldung
   - <script type="spaeter" src="…">   lädt gleich nach dem ersten Bild, in derselben Reihenfolge (Fächer, Spiele, Rechner, Musik, Lernwege …)
   Eine sofort nötige Datei darf beim Laden nichts aus einer späteren benutzen. Geht es nicht anders: ncDanach(() => …) aus boot.js. */
'use strict';
// Seiten, die ohne die späteren Dateien vollständig sind. Alle anderen öffnen sich, sobald der Rest da ist
const NC_SOFORT = ['today', 'homework', 'timetable', 'grades', 'settings'];
{ const o = showView; showView = function (name, ...a) { if (!ncDa && !NC_SOFORT.includes(navZiel(name))) return ncDanach(() => showView(name, ...a)); return o.call(this, name, ...a); }; }

/* Wer in der kurzen Zeit davor schon tippt, verliert nichts: Der letzte Tipp wird gemerkt und danach ausgeführt.
   Bei der Anmeldung, in Eingabefeldern und beim Wechsel auf eine der Seiten oben geht alles sofort. */
let ncTipp = null;
function ncTippMerken(e) {
  const z = e.target.closest?.('button, a, summary, [role="button"]');
  if (!z || !e.isTrusted || document.body.classList.contains('logged-out') || NC_SOFORT.includes(z.dataset.view || z.dataset.go) || z.id === 'settings-btn' || (z.form && z.getAttribute('type') === 'submit') || z.target === '_blank') return;
  e.preventDefault(); e.stopImmediatePropagation();
  ncTipp = z;
  clearTimeout(ncTippMerken.t); ncTippMerken.t = setTimeout(() => { if (!ncDa) toast('Einen Moment, das lädt noch …'); }, 400);
}
addEventListener('click', ncTippMerken, true);
ncDanach(() => {
  removeEventListener('click', ncTippMerken, true); clearTimeout(ncTippMerken.t);
  if (ncTipp?.isConnected) ncTipp.click();
  ncTipp = null;
});

function ncRestLaden() {
  const alle = [...document.querySelectorAll('script[type="spaeter"]')]; let offen = alle.length;
  const fertig = () => { if (--offen <= 0) ncAllesDa(); };
  if (!alle.length) return ncAllesDa();
  for (const x of alle) {
    // async = false: Alle laden gleichzeitig, laufen aber in der Reihenfolge der index.html. Fehlt eine Datei, geht es mit der nächsten weiter
    const s = document.createElement('script');
    s.async = false; s.onload = s.onerror = fertig; s.src = x.getAttribute('src');
    x.replaceWith(s);
  }
}
// Erst das fertige Bild zeigen, dann den Rest holen
document.addEventListener('DOMContentLoaded', () => { setTimeout(ncRestLaden, 50); });
