/* NextClassmate – Prüfungsmodus: Probeprüfungen auf Zeit für Klasse 10 (MSA) und Abitur, am Ende mit einer geschätzten Note.
   Hier stehen Übersicht, Ablauf, Korrektur und Ergebnis. Die Aufgaben stehen in pruefung-mathe.js, pruefung-abi.js, pruefung-bio.js, pruefung-deutsch.js und pruefung-englisch.js.
   Alle Aufgaben und Texte sind selbst geschrieben. Niemals Aufgaben aus echten Prüfungen übernehmen, die sind urheberrechtlich geschützt.
   Eine Prüfung anmelden: prNeu({ id, art: 'msa' | 'abi', fach, titel, sub, min, echt, hinweis, mittel, aufgaben: (r) => [Aufgabe, …] }), r ist der Zufall (r.z(1, 6), r.w(liste)).
   Aufgabe: { t, zettel, teil, stamm (Markdown), bild (SVG), a: [Teilaufgabe, …] }
   Teilaufgabe: { art, f, p (Punkte), l (Lösung) } und je nach art
     zahl   felder: [{ l, e, w, tol }], menge: true (Reihenfolge egal), weg: ['Schritt', …] (je Schritt ein Teilpunkt, wenn das Ergebnis nicht stimmt)
     wahl   o: [Antworten], r: Nummer der richtigen          zeilen  o: [Spalten], z: [[Aussage, Spalte], …]
     wort   felder: [{ l, w: [erlaubte Antworten] }]         text    k: [[Kriterium, Punkte], …], gross: true für Aufsätze
   Offene Antworten bewertet man selbst mit einer Checkliste, sie werden nirgendwohin geschickt.
   Gespeichert wird nur auf diesem Gerät (schulplaner.pruefung), nie im Konto. Prüfen: node werkzeuge/pruefung-pruefen.cjs */
'use strict';

const PR = [], prNeu = (p) => PR.push(p);
const PR_KEY = 'schulplaner.pruefung', PR_ART = { msa: 'Klasse 10 (MSA)', abi: 'Abitur' };
/* Notenschlüssel aus der VV-Leistungsbewertung Brandenburg (Nr. 6), der fürs Abitur ist bundesweit gleich (Oberstufenvereinbarung der KMK, Anlage 1) */
const PR_NOTEN = [[96, 1], [80, 2], [60, 3], [45, 4], [16, 5], [0, 6]], PR_PUNKTE = [[95, 15], [90, 14], [85, 13], [80, 12], [75, 11], [70, 10], [65, 9], [60, 8], [55, 7], [50, 6], [45, 5], [40, 4], [33, 3], [27, 2], [20, 1], [0, 0]];
const prNote = (art, hat, von) => (art === 'abi' ? PR_PUNKTE : PR_NOTEN).find(([ab]) => hat * 100 >= ab * von)[1];
const prNoteText = (art, n) => (art === 'abi' ? `${n} ${n === 1 ? 'Punkt' : 'Punkte'}` : `Note ${n}`);
const pr = { art: null, wahl: null, lauf: null, t: null };

/* ---------- Zufall: aus einer Zahl entsteht immer dieselbe Prüfung ---------- */
function prZufall(s) {
  const n = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const r = { n, z: (a, b) => a + Math.floor(n() * (b - a + 1)), w: (l) => l[Math.floor(n() * l.length)], mix: (l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(n() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; } };
  // Auswahlaufgabe: die erste Antwort ist die richtige, danach wird gemischt
  r.wahl = (f, o, p, l) => { const m = r.mix(o); return { art: 'wahl', f, o: m, r: m.indexOf(o[0]), p, l }; };
  // Mehrere kurze Aussagen [Text, richtige Spalte, Erklärung]: n davon, die Lösung erklärt genau die gezeigten
  r.zeilen = (f, o, z, p, n = p) => { const m = r.mix(z).slice(0, n); return { art: 'zeilen', f, o, z: m.map(([t, x]) => [t, x]), p, l: m.map((x) => x[2]).join(' ') }; };
  return r;
}
const prK = (n, st = 6) => String(+Number(n).toFixed(st)).replace('.', ',').replace('-', '−'); // Zahl im Text
const prT = (n, st = 6) => String(+Number(n).toFixed(st)).replace('.', '{,}'); // Zahl in einer Formel
const prPkt = (x) => x.a.reduce((n, a) => n + a.p, 0), prAlle = (l) => l.reduce((n, x) => n + prPkt(x), 0);
/* Kurze Fassung: etwa ein Drittel der Punkte, aus jedem Teil mindestens eine Aufgabe. Oder feste Aufgaben aus p.kurz, wenn sie zusammengehören */
function prAufgaben(p, kurz, r) {
  const alle = p.aufgaben(r); if (!kurz) return alle; if (p.kurz) return p.kurz.map((i) => alle[i]);
  const ziel = prAlle(alle) / 3, teile = new Set(alle.map((x) => x.teil)), l = [];
  for (let m = 1; m < 2 ** alle.length; m++) { const w = alle.filter((_, i) => m & (1 << i)), n = prAlle(w); if (n >= ziel * .85 && n <= ziel * 1.2 && new Set(w.map((x) => x.teil)).size === teile.size) l.push(w); }
  return r.w(l);
}
// Zeit: nach Punkten, oder nach x.min, wenn eine Aufgabe eine eigene Zeit hat
const prMin = (p, aufg, von) => { const m = aufg.every((x) => x.min) ? aufg.reduce((n, x) => n + x.min, 0) : p.min * prAlle(aufg) / von; return Math.max(10, Math.round(m / 5) * 5); };

/* ---------- Speichern, nur auf dem Gerät ---------- */
let prMem = null; // falls der Browser nichts speichern darf
function prDaten() { let d = prMem; try { d = JSON.parse(localStorage.getItem(PR_KEY)) || d; } catch (e) { /* egal */ } return d && typeof d === 'object' ? { lauf: d.lauf || null, liste: Array.isArray(d.liste) ? d.liste : [] } : { lauf: null, liste: [] }; }
function prSpeichern(d) { prMem = d; try { localStorage.setItem(PR_KEY, JSON.stringify(d)); } catch (e) { if (!prSpeichern.gesagt) { prSpeichern.gesagt = true; toast('Speichern geht gerade nicht. Lass die App offen, bis du fertig bist.'); } } }
function prMerken() { if (!pr.lauf) return; prZeit(); prSpeichern({ ...prDaten(), lauf: pr.lauf }); }

/* ---------- Antworten prüfen ---------- */
// „3,5“, „1.200“, „−2“, „3/4“ und „12 cm“ gehen alle. Bei „1.200“ gilt beides, 1200 und 1,2
function prZahlen(t) {
  t = String(t ?? '').replace(/[\s\u00a0\u202f']/g, '').replace(/[−–]/g, '-').replace(/^[^\d=≈,.+-]+[^=≈]*[=≈]/, '').replace(/^(≈|~|ca\.?|etwa|€)/i, '').replace(/(€|%|°|[a-zµ][a-zµ²³/]*)$/i, '');
  const b = t.match(/^(-?[\d.,]+)\/([\d.,]+)$/); if (b) { const z = prZahlen(b[1])[0], n = prZahlen(b[2])[0]; return n ? [z / n] : []; }
  if (!/^[+-]?(\d[\d.,]*|,\d+)$/.test(t)) return [];
  if (t.includes(',')) { const n = Number(t.replace(/\./g, '').replace(',', '.')); return Number.isFinite(n) ? [n] : []; }
  const l = [Number(t)]; if (/^[+-]?\d{1,3}(\.\d{3})+$/.test(t)) l.push(Number(t.replace(/\./g, ''))); return l.filter(Number.isFinite);
}
// „36 %“ zählt als 0,36, wenn hinter dem Feld keine Prozent stehen
const prPasst = (t, f) => prZahlen(t).map((n) => (/%\s*$/.test(t) && f.e !== '%' ? n / 100 : n)).some((n) => Math.abs(n - f.w) <= (f.tol || 0) + 1e-9 * Math.max(1, Math.abs(f.w)));
const prWort = (t) => String(t ?? '').trim().toLowerCase().replace(/[’`´]/g, "'").replace(/\s+/g, ' ').replace(/[.!?]$/, '');
function prFelder(a, ant) { // welche Felder stimmen
  const l = Array.isArray(ant) ? ant : [];
  if (a.art === 'wort') return a.felder.map((f, i) => f.w.some((w) => prWort(w) === prWort(l[i])));
  if (!a.menge) return a.felder.map((f, i) => prPasst(l[i], f));
  const frei = new Set(a.felder); return a.felder.map((_, i) => { const f = [...frei].find((x) => prPasst(l[i], x)); if (f) frei.delete(f); return !!f; });
}
// Punkte ohne Selbstkontrolle
function prAuto(a, ant) {
  if (a.art === 'text') return 0;
  if (a.art === 'wahl') return ant === a.r ? a.p : 0;
  const ok = a.art === 'zeilen' ? a.z.map(([, r], i) => (ant || [])[i] === r) : prFelder(a, ant);
  return Math.floor(a.p * ok.filter(Boolean).length / ok.length);
}
const prBrauchtMich = (a, ant) => a.art === 'text' || (a.art === 'zahl' && !!a.weg && prAuto(a, ant) < a.p);
const prChecks = (a) => (a.art === 'text' ? a.k : a.weg.map((w) => [w, 1]));
function prPunkte(a, ant, selbst) {
  const auto = prAuto(a, ant); if (!prBrauchtMich(a, ant)) return auto;
  return Math.min(a.p, Math.max(auto, prChecks(a).reduce((n, [, p], i) => n + ((selbst || [])[i] ? p : 0), 0)));
}
const prLeer = (a, x) => (Array.isArray(x) ? !x.some((v) => v != null && String(v).trim() !== '') : x == null || String(x).trim() === '');
const prId = (i, k) => `${i}.${k}`;

/* ---------- Übersicht ---------- */
const prMd = (t) => el('div', { class: 'pr-md' }, wHtml(String(t))), prZeile = (t) => wInline(String(t));
const prDauer = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return `${h ? `${h}:${String(m).padStart(2, '0')}` : m}:${String(s % 60).padStart(2, '0')}`; };
function renderPruefung() {
  const box = $('#pruefung-main'); $('#top-back').hidden = false; if (pr.lauf && $('.pr-voll', box)) return;
  const d = prDaten(), k = parseInt(state.profile?.grade, 10); pr.art = pr.art || (k >= 11 ? 'abi' : 'msa');
  const offen = d.lauf && d.lauf.status !== 'fertig' ? d.lauf : null;
  box.replaceChildren(...[
    el('p', { class: 'lw-kopf' }, 'Üben wie in der Prüfung: Die Uhr läuft, am Ende korrigierst du und siehst, welche Note es ungefähr wäre.'),
    offen && el('section', { class: 'card papier pr-offen' }, el('h2', {}, offen.titel), el('p', {}, offen.status === 'korrektur' ? 'Abgegeben, die Korrektur fehlt noch.' : offen.uhr ? `Angehalten. Noch ${Math.max(1, Math.ceil(offen.rest / 6e4))} Minuten.` : 'Angefangen, ohne Uhr.'),
      el('div', { class: 'nc-btns' }, el('button', { type: 'button', class: 'btn primary', onclick: () => prAuf(offen) }, 'Weitermachen'), el('button', { type: 'button', class: 'btn', onclick: () => { prFrage('Prüfung verwerfen?', 'Deine Antworten sind dann weg.', 'Verwerfen', () => { prSpeichern({ ...prDaten(), lauf: null }); renderPruefung(); }, 'Behalten'); } }, 'Verwerfen'))),
    el('div', { class: 'pr-tabs', role: 'group', 'aria-label': 'Abschluss' }, Object.entries(PR_ART).map(([a, n]) => el('button', { type: 'button', 'aria-pressed': String(a === pr.art), onclick: () => { pr.art = a; renderPruefung(); } }, n))),
    el('div', { class: 'pr-liste' }, PR.filter((p) => p.art === pr.art).map((p) => {
      const b = d.liste.filter((x) => x.id === p.id), best = b.length > 0 && b.reduce((x, y) => (y.hat / y.von > x.hat / x.von ? y : x));
      return el('button', { type: 'button', class: 'card papier pr-karte', onclick: () => prWahl(p) }, wBild(p.fach), el('span', {}, el('b', {}, p.titel), el('small', {}, p.sub), best && el('small', { class: 'pr-best' }, `Bisher am besten: ${prNoteText(p.art, best.note)}`)), uiIcon('chevron-right'));
    })),
    d.liste.length > 0 && el('section', { class: 'pr-bisher' }, wHead('Deine Ergebnisse'),
      el('div', { class: 'ui-group' }, d.liste.slice(0, 8).map((x) => el('div', { class: 'ui-row' }, el('span', { class: 'ui-row-t' }, el('b', {}, x.titel), el('small', {}, `${parseIso(x.tag).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })}, ${x.kurz ? 'kurz' : 'ganz'}, ${x.hat} von ${x.von} Punkten`)), el('b', { class: 'pr-z' }, prNoteText(x.art, x.note))))),
      el('div', { class: 'nc-btns' }, d.lauf?.status === 'fertig' && el('button', { type: 'button', class: 'btn', onclick: () => prAuf(d.lauf) }, 'Letzte Prüfung ansehen'), el('button', { type: 'button', class: 'btn', onclick: () => { prFrage('Ergebnisse löschen?', 'Alle Noten und Antworten aus abgegebenen Prüfungen verschwinden von diesem Gerät.', 'Löschen', () => { prSpeichern({ lauf: offen, liste: [] }); renderPruefung(); }, 'Behalten'); } }, 'Löschen'))),
    el('p', { class: 'pr-klein' }, 'Alle Aufgaben sind extra für NextClassmate geschrieben, mit Hilfe von KI, und keine stammt aus einer echten Prüfung. Keine Lehrkraft hat die Aufgaben und Lösungen geprüft, es können Fehler darin sein. Wir gehören zu keinem Ministerium. Themen, Zeiten und Notenschlüssel sind je nach Bundesland anders, frag im Zweifel deine Lehrkraft. Deine Antworten bleiben auf diesem Gerät.'),
  ].filter(Boolean));
}

/* ---------- Vor dem Start ---------- */
function prWahl(p) {
  const probe = p.aufgaben(prZufall(1)), von = prAlle(probe), etwa = prMin(p, prAufgaben(p, true, prZufall(1)), von), w = { kurz: true, uhr: true };
  const seg = (name, l, k) => el('div', { class: 'pr-tabs', role: 'group', 'aria-label': name }, l.map(([v, n]) => { const b = el('button', { type: 'button', 'aria-pressed': String(w[k] === v), onclick: () => { w[k] = v; [...b.parentNode.children].forEach((x) => x.setAttribute('aria-pressed', String(x === b))); } }, n); return b; }));
  const dlg = el('dialog', { class: 'pr-dlg', 'aria-labelledby': 'pr-dlg-t' }, el('h2', { id: 'pr-dlg-t' }, p.titel), el('p', {}, p.hinweis),
    seg('Länge', [[true, `Kurz, etwa ${etwa} Min.`], [false, `Ganz, ${p.min} Min.`]], 'kurz'), seg('Uhr', [[true, 'Mit Uhr'], [false, 'Ohne Uhr']], 'uhr'),
    el('ul', {}, el('li', {}, p.mittel), el('li', {}, 'Leg Papier und Stift bereit, rechnen und schreiben kannst du auch auf Papier.'), el('li', {}, 'Beim Verlassen hält die Uhr an. Du kannst später weitermachen.'), p.echt && el('li', {}, p.echt)),
    el('div', { class: 'nc-btns' }, el('button', { type: 'button', class: 'btn primary', onclick: () => { const o = prDaten().lauf, los = () => { dlg.close(); prStart(p, w); }; if (o && o.status !== 'fertig') prFrage('Neue Prüfung starten?', 'Deine angefangene Prüfung wird dann gelöscht.', 'Neu starten', los, 'Zurück'); else los(); } }, 'Prüfung starten'), el('button', { type: 'button', class: 'btn', onclick: () => dlg.close() }, 'Abbrechen')));
  dlg.addEventListener('close', () => dlg.remove()); document.body.append(dlg); dlg.showModal();
}
function prStart(p, { kurz, uhr }) {
  const r = prZufall((Date.now() ^ (Math.random() * 1e9)) | 0), von = prAlle(p.aufgaben(prZufall(1))), aufg = prAufgaben(p, kurz, r), min = kurz ? prMin(p, aufg, von) : p.min;
  prAuf({ id: p.id, art: p.art, fach: p.fach, titel: p.titel, kurz, uhr, min, rest: min * 6e4, aufg, ant: {}, selbst: {}, seite: 0, status: 'laeuft' });
}

/* ---------- Rahmen und Uhr ---------- */
async function prAuf(l) {
  prZu(); pr.lauf = l;
  const zeit = el('span', { class: 'pr-zeit', role: 'timer' }), nav = el('div', { class: 'pr-nav' }), mitte = el('div', { class: 'pr-mitte' }, wSkeleton()), unten = el('div', { class: 'pr-unten' });
  pr.ui = { zeit, nav, mitte, unten }; document.body.classList.add('lw-an');
  $('#pruefung-main').append(el('section', { class: 'pr-voll', role: 'dialog', 'aria-modal': 'true', 'aria-label': l.titel }, el('div', { class: 'pr-oben' }, el('button', { type: 'button', class: 'nc-icon', 'aria-label': 'Prüfung verlassen', onclick: () => { prZu(); renderPruefung(); } }, uiIcon('x')), nav, zeit), mitte, unten));
  const t = JSON.stringify(l.aufg); await Promise.all([t.includes('$') && wKatex(), t.includes('```graph') && wMath()].filter(Boolean)).catch(() => { /* ohne Netz: Formeln als Text */ });
  if (pr.lauf !== l) return;
  pr.vor = Date.now(); if (l.status === 'laeuft') pr.t = setInterval(prTick, 1000);
  prZeig(); prMerken();
}
function prZu() { if (!pr.lauf) return; prMerken(); clearInterval(pr.t); pr.t = null; pr.lauf = null; document.body.classList.remove('lw-an'); $('.pr-voll')?.remove(); $('.pr-frage')?.close(); }
function prZeit() { const l = pr.lauf, jetzt = Date.now(); if (l?.status === 'laeuft' && l.uhr && pr.t) l.rest = Math.max(0, l.rest - (jetzt - pr.vor)); pr.vor = jetzt; }
function prTick() {
  const l = pr.lauf; if (!l || l.status !== 'laeuft') return; const vorher = l.rest; prZeit(); prUhr();
  if (l.uhr && vorher > 6e5 && l.rest <= 6e5 && l.min > 15) toast('Noch 10 Minuten');
  if (Math.floor(vorher / 5000) !== Math.floor(l.rest / 5000)) prSpeichern({ ...prDaten(), lauf: l });
  if (l.uhr && l.rest <= 0) { l.uhr = false; l.um = true; prMerken(); prUhr(); prFrage('Die Zeit ist um', 'In der echten Prüfung würdest du jetzt abgeben. Zum Üben darfst du auch zu Ende machen.', 'Abgeben', prAbgeben, 'Ohne Uhr weitermachen'); }
}
function prUhr() { const l = pr.lauf, z = pr.ui.zeit; z.hidden = l.status !== 'laeuft' || !l.uhr; z.textContent = prDauer(l.rest); z.classList.toggle('knapp', l.rest < 6e5); }
function prFrage(t, text, ja, tun, nein) {
  $('.pr-frage')?.close(); const d = el('dialog', { class: 'pr-dlg pr-frage' }, el('h2', {}, t), el('p', {}, text), el('div', { class: 'nc-btns' }, el('button', { type: 'button', class: 'btn primary', onclick: () => { d.close(); tun(); } }, ja), el('button', { type: 'button', class: 'btn', onclick: () => d.close() }, nein)));
  d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal();
}
document.addEventListener('visibilitychange', () => { if (pr.lauf && document.hidden) prMerken(); else if (pr.lauf) prTick(); });
{ const o = showView; showView = function (name, ...a) { if (name !== 'pruefung') prZu(); return o.call(this, name, ...a); }; }

/* ---------- Eine Seite je Aufgabe ---------- */
function prZeig() { const l = pr.lauf; prUhr(); (l.status === 'laeuft' ? prSeite : l.status === 'korrektur' ? prKorrektur : prErgebnis)(); pr.ui.mitte.scrollTop = 0; }
const prFertig = (x, i) => x.a.every((a, k) => !prLeer(a, pr.lauf.ant[prId(i, k)]));
function prNav() {
  const l = pr.lauf; pr.ui.nav.replaceChildren(...l.aufg.map((x, i) => el('button', { type: 'button', class: prFertig(x, i) ? 'da' : '', 'aria-current': i === l.seite ? 'step' : null, 'aria-label': `Aufgabe ${i + 1}${prFertig(x, i) ? ', bearbeitet' : ''}`, onclick: () => prGeh(i) }, i + 1)));
  const jetzt = $('[aria-current]', pr.ui.nav); if (jetzt) pr.ui.nav.scrollLeft = jetzt.offsetLeft - pr.ui.nav.clientWidth / 2;
}
function prGeh(i) { pr.lauf.seite = i; prMerken(); prZeig(); }
function prKopf(x, i) {
  const l = pr.lauf, text = (x.stamm || x.bild) && el('div', { class: 'pr-stamm' }, x.stamm && prMd(x.stamm)); if (x.bild) { const b = el('div', { class: 'pr-bild' }); b.innerHTML = x.bild; text.append(b); }
  return [el('header', {}, x.teil && el('p', { class: 'pr-teil' }, x.teil), el('h1', {}, `Aufgabe ${i + 1}: ${x.t}`), el('span', {}, wPl(prPkt(x), 'Punkt', 'Punkte'))), text];
}
function prSeite() {
  const l = pr.lauf, i = l.seite, x = l.aufg[i], letzte = i === l.aufg.length - 1, [kopf, stamm] = prKopf(x, i);
  prNav();
  pr.ui.mitte.replaceChildren(el('div', { class: `pr-innen ${x.lang ? 'lang' : ''}` }, kopf, stamm, el('div', { class: 'pr-teile' }, x.a.map((a, k) => el('section', { class: 'pr-a' }, prFrageKopf(a, k, x), prEingabe(a, prId(i, k)))))));
  pr.ui.unten.replaceChildren(el('button', { type: 'button', class: 'btn', disabled: i === 0, onclick: () => prGeh(i - 1) }, 'Zurück'), letzte ? el('button', { type: 'button', class: 'btn primary', onclick: prAbgabe }, 'Abgeben') : el('button', { type: 'button', class: 'btn primary', onclick: () => prGeh(i + 1) }, 'Weiter'));
}
const prFrageKopf = (a, k, x) => el('div', { class: 'pr-f' }, x.a.length > 1 && el('b', {}, `${'abcdefghijklmnop'[k]})`), prMd(a.f), el('small', {}, `${a.p} P.`));
function prEingabe(a, id) {
  const l = pr.lauf, setz = (v) => { l.ant[id] = v; prNav(); clearTimeout(pr.sp); pr.sp = setTimeout(prMerken, 600); }, feld = (i, v) => { const n = Array.isArray(l.ant[id]) ? [...l.ant[id]] : []; n[i] = v; setz(n); };
  if (a.art === 'wahl') return el('div', { class: 'pr-wahl', role: 'group' }, a.o.map((o, i) => { const b = el('button', { type: 'button', 'aria-pressed': String(l.ant[id] === i), onclick: () => { const neu = l.ant[id] === i ? null : i; setz(neu); [...b.parentNode.children].forEach((y, j) => y.setAttribute('aria-pressed', String(j === neu))); } }, prZeile(o)); return b; }));
  if (a.art === 'zeilen') return el('div', { class: 'pr-zeilen' }, a.z.map(([t], i) => el('div', {}, el('p', {}, prZeile(t)), el('div', { class: 'pr-tabs', role: 'group' }, a.o.map((o, j) => { const b = el('button', { type: 'button', 'aria-pressed': String((l.ant[id] || [])[i] === j), onclick: () => { feld(i, j); [...b.parentNode.children].forEach((y) => y.setAttribute('aria-pressed', String(y === b))); } }, o); return b; })))));
  if (a.art === 'text') return el('div', {}, el('textarea', { class: 'pr-text', rows: a.gross ? 14 : 4, 'aria-label': 'Deine Antwort', placeholder: a.gross ? 'Hier schreiben. Oder auf Papier, dann bleibt das Feld leer.' : 'Kurz antworten', oninput: (e) => setz(e.target.value) }, l.ant[id] || ''));
  return el('div', { class: 'pr-felder' }, a.felder.map((f, i) => el('label', {}, f.l && prZeile(f.l), el('input', { type: 'text', inputmode: a.art === 'zahl' && f.e && !a.minus ? 'decimal' : 'text', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', value: (l.ant[id] || [])[i] || '', 'aria-label': f.l ? null : 'Antwort', oninput: (e) => feld(i, e.target.value) }), f.e && el('span', {}, f.e))));
}
function prAbgabe() {
  const l = pr.lauf, n = l.aufg.reduce((s, x, i) => s + x.a.filter((a, k) => prLeer(a, l.ant[prId(i, k)])).length, 0);
  prFrage('Jetzt abgeben?', n ? `${n === 1 ? 'Eine Teilaufgabe ist' : `${n} Teilaufgaben sind`} noch leer. Danach kannst du nichts mehr ändern.` : 'Danach kannst du nichts mehr ändern.', 'Abgeben', prAbgeben, 'Noch nicht');
}
function prAbgeben() { const l = pr.lauf; if (!l) return; prZeit(); clearInterval(pr.t); pr.t = null; l.status = 'korrektur'; l.k = 0; prMerken(); prZeig(); }

/* ---------- Korrektur: offene Antworten selbst mit der Lösung vergleichen ---------- */
const prOffene = (l) => l.aufg.flatMap((x, i) => x.a.map((a, k) => ({ x, i, a, k, id: prId(i, k) }))).filter((o) => prBrauchtMich(o.a, l.ant[o.id]));
function prAntwortText(a, ant) {
  if (prLeer(a, ant)) return el('i', {}, 'Nichts eingetragen');
  if (a.art === 'text') return el('p', { class: 'pr-mein' }, ant); if (a.art === 'wahl') return prZeile(a.o[ant]);
  if (a.art === 'zeilen') return el('ul', {}, a.z.map(([t, r], i) => el('li', { class: ant[i] === r ? 'gut' : 'schlecht' }, prZeile(t), `: ${a.o[ant[i]] ?? 'leer'}${ant[i] === r ? '' : `, richtig ist ${a.o[r]}`}`)));
  return el('span', {}, a.felder.flatMap((f, i) => [i ? ' · ' : '', f.l && prZeile(f.l), f.l ? ' ' : '', ant[i] || '–', f.e ? ` ${f.e}` : '']));
}
function prKorrektur() {
  const l = pr.lauf, alle = prOffene(l), o = alle[l.k]; if (!o) { prAbschluss(); return; }
  const { x, i, a, k, id } = o, mein = l.selbst[id] = l.selbst[id] || [], stand = el('b', {}), zeig = () => { stand.textContent = `${prPunkte(a, l.ant[id], mein)} von ${a.p} Punkten`; };
  pr.ui.nav.replaceChildren(el('span', { class: 'pr-schritt' }, `Korrektur ${l.k + 1} von ${alle.length}`));
  pr.ui.mitte.replaceChildren(el('div', { class: 'pr-innen' }, el('header', {}, el('h1', {}, `Aufgabe ${i + 1}${x.a.length > 1 ? ' ' + 'abcdefghijklmnop'[k] : ''}: ${x.t}`)),
    el('div', { class: 'pr-teile' }, el('section', { class: 'pr-a' }, prMd(a.f)), el('section', { class: 'pr-a' }, el('h2', {}, 'Deine Antwort'), prAntwortText(a, l.ant[id])), el('section', { class: 'pr-a pr-loesung' }, el('h2', {}, a.gross ? 'So könnte es aussehen' : 'Lösung'), prMd(a.l)),
      el('section', { class: 'pr-a' }, el('h2', {}, a.art === 'text' ? 'Was davon hast du?' : 'Welche Schritte hattest du richtig?'), el('p', { class: 'pr-klein' }, a.art === 'text' ? 'Sei ehrlich zu dir, dann stimmt auch die Note.' : 'Dein Ergebnis stimmt nicht ganz. Für den Weg gibt es trotzdem Punkte, auch wenn er auf Papier steht.'),
        prChecks(a).map(([t, p], n) => el('label', { class: 'pr-check' }, el('input', { type: 'checkbox', checked: !!mein[n], onchange: (e) => { mein[n] = e.target.checked; zeig(); } }), el('span', {}, prZeile(t)), el('small', {}, `${p} P.`))), stand)))); zeig();
  pr.ui.unten.replaceChildren(el('button', { type: 'button', class: 'btn', disabled: l.k === 0, onclick: () => { l.k--; prMerken(); prZeig(); } }, 'Zurück'), el('button', { type: 'button', class: 'btn primary', onclick: () => { l.k++; prMerken(); prZeig(); } }, l.k === alle.length - 1 ? 'Zur Note' : 'Weiter'));
}

/* ---------- Ergebnis ---------- */
const prHat = (l, x, i) => x.a.reduce((n, a, k) => n + prPunkte(a, l.ant[prId(i, k)], l.selbst[prId(i, k)]), 0);
function prAbschluss() {
  const l = pr.lauf, d = prDaten(); l.hat = l.aufg.reduce((n, x, i) => n + prHat(l, x, i), 0); l.von = prAlle(l.aufg); l.note = prNote(l.art, l.hat, l.von); l.status = 'fertig';
  prSpeichern({ lauf: l, liste: [{ id: l.id, art: l.art, titel: l.titel, kurz: l.kurz, tag: todayIso(), hat: l.hat, von: l.von, note: l.note }, ...d.liste].slice(0, 30) });
  track('quiz', l.aufg.reduce((n, x) => n + x.a.length, 0)); earn(10, l.titel, null); save();
  if (l.hat / l.von >= .8) { confetti(60); sfx('win'); } prZeig();
}
function prErgebnis() {
  const l = pr.lauf, q = l.hat / l.von, stand = l.aufg.map((x, i) => [x, prHat(l, x, i), prPkt(x)]), schwach = [...new Set(stand.filter(([x, h, p]) => h / p < .6 && x.zettel).sort((a, b) => a[1] / a[2] - b[1] / b[2]).flatMap(([x]) => x.zettel))].slice(0, 4);
  const satz = q >= .8 ? 'Richtig stark!' : q >= .6 ? 'Das ist eine gute Grundlage. Mit ein paar Themen geht noch mehr.' : q >= .45 ? 'Das wäre ausreichend. Unten siehst du, womit du am meisten holst.' : 'Gut, dass du es jetzt probiert hast und nicht erst in der Prüfung. Nimm dir ein Thema nach dem anderen vor.';
  const tabelle = (l.art === 'abi' ? PR_PUNKTE : PR_NOTEN).map(([ab, n]) => `${prNoteText(l.art, n)} ab ${ab} %`).join(', ');
  pr.ui.nav.replaceChildren(el('span', { class: 'pr-schritt' }, 'Ergebnis'));
  pr.ui.mitte.replaceChildren(el('div', { class: 'pr-innen' }, el('div', { class: 'pr-erg' }, state.settings.nicoStill ? null : nicoBild(q >= .8 ? 'jubelt' : q >= .45 ? 'daumen' : 'zeigt'), el('div', {}, el('p', {}, 'Das wäre ungefähr'), el('h1', {}, prNoteText(l.art, l.note)), el('p', {}, `${l.hat} von ${l.von} Punkten, ${Math.floor(100 * q)} %${l.um ? ', nach Ablauf der Zeit' : ''}`))),
    el('p', { class: 'pr-satz' }, satz),
    el('section', { class: 'pr-a' }, el('h2', {}, 'Aufgaben'), stand.map(([x, h, p]) => el('div', { class: 'pr-balken' }, el('span', {}, x.t), el('b', {}, `${h}/${p}`), el('div', { class: 'ui-bar' }, el('i', { style: `width:${100 * h / p}%` }))))),
    schwach.length > 0 && el('section', { class: 'pr-a' }, el('h2', {}, 'Das lohnt sich zu wiederholen'), el('div', { class: 'pr-zettel' }, schwach.map((k) => { const a = wFind(k); return a && el('button', { type: 'button', class: 'btn', onclick: () => wissenOpen(a.f, a.i) }, uiIcon('book-open'), a.t); }))),
    el('details', { class: 'pr-a' }, el('summary', {}, 'Alle Aufgaben mit Lösung'), l.aufg.map((x, i) => el('div', { class: 'pr-alle' }, ...prKopf(x, i), x.a.map((a, k) => { const id = prId(i, k), h = prPunkte(a, l.ant[id], l.selbst[id]); return el('div', { class: `pr-eine ${h === a.p ? 'gut' : h ? '' : 'schlecht'}` }, prFrageKopf(a, k, x), el('div', {}, el('small', {}, `Deine Antwort, ${h} von ${a.p} Punkten`), prAntwortText(a, l.ant[id])), el('div', { class: 'pr-loesung' }, el('small', {}, 'Lösung'), prMd(a.l))); })))),
    el('p', { class: 'pr-klein' }, `Die Note ist nur eine Schätzung und sagt nicht voraus, wie deine echte Prüfung wird. Keine Lehrkraft hat die Aufgaben und Lösungen geprüft. Gerechnet ${l.art === 'abi' ? 'mit dem Notenschlüssel fürs schriftliche Abitur' : 'mit dem Notenschlüssel aus Brandenburg'}: ${tabelle}.`)));
  pr.ui.unten.replaceChildren(el('button', { type: 'button', class: 'btn', onclick: () => { const p = PR.find((y) => y.id === l.id); prZu(); renderPruefung(); if (p) prWahl(p); } }, 'Noch eine'), el('button', { type: 'button', class: 'btn primary', onclick: () => { prZu(); renderPruefung(); } }, 'Fertig'));
}

/* ---------- Einstiege ---------- */
const prKlasse = () => { const k = parseInt(state.profile?.grade, 10); return !k || k >= 9; };
function prEinstieg() {
  const d = prDaten().lauf, offen = d && d.status !== 'fertig';
  return el('button', { type: 'button', class: 'lw-einstieg pr-einstieg', onclick: () => showView('pruefung') }, uiIcon('timer'), el('span', {}, el('b', {}, offen ? 'Probeprüfung weitermachen' : 'Probeprüfung'), el('small', {}, offen ? d.titel : 'MSA und Abitur auf Zeit, am Ende mit Note')), uiIcon('chevron-right'));
}
{ const o = renderUeben; renderUeben = function (...a) { const r = o.apply(this, a), box = $('#ueben-main'); if (!wMix.list) { if (prKlasse()) box.prepend(prEinstieg()); else box.append(prEinstieg()); } return r; }; }
S_ORTE.push(['Probeprüfung', 'timer', 'pruefung', 'prufung prufungsmodus probeprufung msa abitur abi abschluss mittlere reife realschulabschluss zeit note klausur simulation']);
