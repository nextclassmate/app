/* NextClassmate – ab und zu ein Tipp auf „Heute“: höchstens einer, etwa alle drei Tage, wegtippbar und in den Einstellungen abschaltbar.
   Jeder Tipp führt zu einer Funktion, die alle kostenlos benutzen können. */
'use strict';
const TP_KEY = 'schulplaner.tipp', TP_PAUSE = 3; // { d: Tag des letzten Tipps, id, weg }, nur auf diesem Gerät
const TP_LISTE = [
  { id: 'probieren', bild: 'probieren', t: 'Heute kannst du mal was ausprobieren', s: () => { const x = tpUebung(); return x && `${x.n} in ${wName(x.f)}`; }, go: () => tpUebung().go() },
  { id: 'quiz', bild: 'quiz', t: 'Lust auf ein kurzes Quiz?', s: () => 'Such dir ein Fach aus und leg los', go: () => probierenAuf(null, 'quiz') },
  { id: 'rekorde', bild: 'rekorde', t: 'Schau dir mal deine Lern-Rekorde an', s: () => 'Deine Lerntage und deine längste Serie', go: () => showView('rekorde') },
  { id: 'karten', bild: 'karten', t: 'Frag dich mal mit Karteikarten ab', s: () => 'Eigene Karten oder fertige Vokabeln', go: () => ltKarten() },
  { id: 'spick', bild: 'spick', t: 'Willst du heute mal einen Spickzettel schreiben?', s: () => 'Das Wichtigste auf einer Seite', go: () => { sz.id = null; showView('spick'); } },
  { id: 'lerntyp', bild: 'lerntyp', t: 'Weißt du, wie du am besten lernst?', s: () => !ltLaden() && 'Mach den Lerntyp-Test', go: () => showView('lerntyp') },
];
const tpUebung = () => enTipps(2)[1]; // jeden Tag eine andere, die eigenen Fächer zuerst
const tpGeht = (x) => !!x.s();
const tpLaden = () => { try { return JSON.parse(localStorage.getItem(TP_KEY)) || {}; } catch (e) { return {}; } };
const tpMerken = (x) => localStorage.setItem(TP_KEY, JSON.stringify(x));
// Der Tipp für heute: derselbe den ganzen Tag, danach mindestens drei Tage Pause
function tpHeute() {
  const x = tpLaden(), heute = todayIso();
  if (x.d === heute) return x.weg ? null : TP_LISTE.find((y) => y.id === x.id && tpGeht(y));
  if (x.d && Math.abs(daysBetween(x.d, heute)) < TP_PAUSE) return null;
  const i = TP_LISTE.findIndex((y) => y.id === x.id), t = [...TP_LISTE.slice(i + 1), ...TP_LISTE.slice(0, i + 1)].find(tpGeht);
  if (t) tpMerken({ d: heute, id: t.id });
  return t;
}
function tpKarte() {
  // Wer noch nichts eingetragen hat, sieht auf „Heute“ erst einmal nur den Anfang
  if (state.settings.keineTipps || !(hasOwnPlan() || state.homework.length || state.events.length)) return null;
  const t = tpHeute(); if (!t) return null;
  const weg = () => { tpMerken({ ...tpLaden(), weg: 1 }); $('#today-tipp').replaceChildren(); };
  return el('section', { class: 'card tp', 'aria-label': 'Tipp' },
    el('button', { type: 'button', class: 'tp-los', onclick: () => { weg(); t.go(); } }, biBild(t.bild), el('span', {}, el('b', {}, t.t), el('small', {}, t.s()))),
    el('button', { type: 'button', class: 'nc-icon', 'aria-label': 'Tipp ausblenden', onclick: () => { weg(); toast('Ausgeblendet. Abschalten geht in den Einstellungen.'); } }, uiIcon('x')));
}
function tpZeigen() { $('#today-tipp').replaceChildren(...[tpKarte()].filter(Boolean)); $('#tipp-toggle').checked = !state.settings.keineTipps; }
$('#tipp-toggle').addEventListener('change', (e) => { if (e.target.checked) delete state.settings.keineTipps; else state.settings.keineTipps = true; save(); });
{ const o = renderToday; renderToday = function (...a) { const r = o.apply(this, a); tpZeigen(); return r; }; }
{ const o = showView; showView = function (name, ...a) { const r = o.call(this, name, ...a); if (name === 'settings') $('#tipp-toggle').checked = !state.settings.keineTipps; return r; }; }
if (currentView === 'today') tpZeigen();
