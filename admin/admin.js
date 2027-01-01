/* NextClassmate – Admin-Board
   Holt alle Zahlen über die Server-Funktion admin_board (supabase/admin-board.sql).
   Ob jemand sie sehen darf, entscheidet allein der Server.
   Texte von Nutzern kommen immer über textContent auf die Seite, nie als HTML. */
'use strict';
if (window.top !== window.self) { document.documentElement.hidden = true; throw new Error('Das Board läuft nicht in einem fremden Rahmen'); }

const CFG = window.KLASSLY_CONFIG;
const SITZUNG = 'schulplaner.admin'; // beginnt mit schulplaner., wird also von „Alle Daten löschen“ mit entfernt
const $ = (id) => document.getElementById(id);
const de = (n) => Number(n).toLocaleString('de-DE', { maximumFractionDigits: 1 });
const zahlwort = (n, eins, viele) => `${de(n)} ${n === 1 ? eins : viele}`;

function el(tag, attrs = {}, ...kinder) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k === 'style') n.style.cssText = v;
    else n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...kinder.flat().filter((x) => x != null && x !== false));
  return n;
}
function svg(tag, attrs = {}, ...kinder) {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  n.append(...kinder);
  return n;
}

/* ---------- Server und Anmeldung ---------- */
class ServerFehler extends Error { constructor(status, code) { super(code || String(status)); this.status = status; this.code = code; } }
async function server(pfad, body, token) {
  let res;
  try {
    res = await fetch(CFG.supabaseUrl + pfad, {
      method: 'POST', body: JSON.stringify(body), cache: 'no-store',
      headers: { apikey: CFG.supabaseAnonKey, 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    });
  } catch (e) { throw new ServerFehler(0, 'offline'); }
  const daten = await res.json().catch(() => null);
  if (!res.ok) throw new ServerFehler(res.status, daten?.error_code || daten?.code);
  return daten;
}
const sitzung = () => { try { return JSON.parse(localStorage.getItem(SITZUNG)); } catch (e) { return null; } };
const merken = (s, name) => localStorage.setItem(SITZUNG, JSON.stringify({ name, access: s.access_token, refresh: s.refresh_token, bis: Date.now() + (s.expires_in || 3600) * 1000 }));
async function zugang() {
  const s = sitzung();
  if (!s) throw new ServerFehler(401, 'keine_sitzung');
  if (s.bis - Date.now() > 60000) return s.access;
  let neu;
  try { neu = await server('/auth/v1/token?grant_type=refresh_token', { refresh_token: s.refresh }); }
  catch (e) { throw e.status === 400 || e.status === 403 ? new ServerFehler(401, 'keine_sitzung') : e; }
  merken(neu, s.name);
  return neu.access_token;
}
async function abmelden(text = '') {
  const s = sitzung();
  localStorage.removeItem(SITZUNG);
  daten = null; widgetSkript = ''; widgetText = ''; pushText = '';
  $('inhalt').replaceChildren();
  $('board').hidden = true; $('tor').hidden = false;
  $('tor-fehler').textContent = text;
  if (s) server('/auth/v1/logout?scope=local', {}, s.access).catch(() => {});
}
$('tor-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = $('tor-name').value.trim().toLowerCase(), knopf = e.target.querySelector('button');
  knopf.disabled = true; $('tor-fehler').textContent = '';
  try {
    merken(await server('/auth/v1/token?grant_type=password', { email: `${name}@${CFG.authDomain || 'klassly.local'}`, password: $('tor-pw').value }), name);
    $('tor-pw').value = '';
    await laden();
  } catch (err) {
    $('tor-fehler').textContent = err.code === 'offline' ? 'Keine Verbindung. Bist du online?'
      : err.status === 429 ? 'Zu viele Versuche. Warte ein paar Minuten.'
        : 'Benutzername oder Passwort stimmt nicht.';
  } finally { knopf.disabled = false; }
});

/* ---------- Laden ---------- */
let daten = null, geladen = 0, tage = 7, seite = 'uebersicht', verlauf = null, suche = '', anfrage = 0;
// Erst die Schrift, dann die Zahlen: So springt beim Öffnen nichts
const schrift = document.fonts.load('600 20px "Geist"', '0').catch(() => {});
async function laden() {
  const nr = ++anfrage;
  $('neu-laden').classList.add('dreht');
  try {
    const [neu] = await Promise.all([zugang().then((t) => server('/rest/v1/rpc/admin_board', { tage }, t)), zettelLaden(), schrift]);
    if (nr !== anfrage) return;
    feedbackLesen(neu.feedback);
    daten = neu; geladen = Date.now();
    // Am ersten Tag gibt es bei den Konten nur einen Punkt, dann sind die Geräte aufschlussreicher
    verlauf ??= Object.keys(neu.konten_tage).length > 1 ? 'konten' : 'geraete';
    $('meldung').hidden = true; $('board').classList.remove('gestoert');
    $('tor').hidden = true; $('board').hidden = false;
    zeichnen();
  } catch (e) {
    if (nr !== anfrage) return;
    if (e.status === 401 || e.code === 'PGRST301' || e.code === 'PGRST303') return abmelden('Bitte melde dich neu an.');
    if (e.code === '42501') return abmelden('Dieses Konto hat keinen Zugang zum Admin-Board.');
    if (e.code === 'PGRST202') return abmelden('Das Board ist auf dem Server noch nicht eingerichtet. Führ zuerst admin-board.sql in Supabase aus.');
    const text = e.code === 'offline' ? 'Keine Verbindung zum Server.' : 'Der Server antwortet gerade nicht richtig. Versuch es gleich nochmal.';
    if (!daten) { $('board').hidden = true; $('tor').hidden = false; $('tor-fehler').textContent = text; return; }
    $('meldung').textContent = `${text} Du siehst den Stand von vorhin.`;
    $('meldung').hidden = false; $('board').classList.add('gestoert');
  } finally { if (nr === anfrage) $('neu-laden').classList.remove('dreht'); }
}

/* ---------- Namen und Daten lesbar machen ---------- */
const BEREICH = { today: 'Heute', wissen: 'Lernen', ueben: 'Üben', timetable: 'Stundenplan', homework: 'Plan', grades: 'Noten', font: 'Meine Schrift', rewards: 'Belohnungen', fokus: 'Fokus-Timer', probieren: 'Ausprobieren', ki: 'KI-Bot', schnell: 'Morgen Test?', lernplan: 'Lernplan', rekorde: 'Lern-Rekorde', spick: 'Spickzettel', lerntyp: 'Wie lernst du?', cards: 'Karteikarten', werkzeuge: 'Tools', klasse: 'Klasse', deutsch: 'Deutsch', englisch: 'Englisch', geschichte: 'Geschichte', religion: 'Religion', physik: 'Physik', informatik: 'Informatik', politik: 'Politik', franzoesisch: 'Französisch', spanisch: 'Spanisch', latein: 'Latein', kunst: 'Kunst', sport: 'Sport', tages: 'Tageschallenge', chemie: 'Chemie', bio: 'Biologie', spiele: 'Spiele', mathe: 'Mathe', geo: 'Geografie', music: 'Musik', calc: 'Rechner', settings: 'Einstellungen' };
const SPIEL = { 'arcade-snake': 'Schlange', 'arcade-fly': 'Nico fliegt', 'arcade-tower': 'Bücherturm', 'arcade-brick': 'Steine' };
const grossAnfang = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const bereich = (s) => BEREICH[s] || grossAnfang(String(s || 'Unbekannt'));
const spiel = (s) => SPIEL[s] || (/^arcade-memo/.test(s) ? 'Paare finden' : s.split(/[-_]/).map(grossAnfang).join(' '));
const datum = (iso) => new Date(`${iso}T12:00:00Z`); // Mittag, damit keine Zeitumstellung den Tag verschiebt
const iso = (d) => d.toISOString().slice(0, 10);
const plus = (tag, n) => { const d = datum(tag); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
const kurz = (tag, opt) => datum(tag).toLocaleDateString('de-DE', { timeZone: 'UTC', ...opt });
const lang = (tag) => kurz(tag, { day: 'numeric', month: 'long', year: 'numeric' });
function her(tag) {
  const n = Math.round((datum(daten.heute) - datum(tag)) / 864e5);
  return n <= 0 ? 'Heute' : n === 1 ? 'Gestern' : n < 30 ? `Vor ${n} Tagen` : n < 60 ? 'Vor 1 Monat' : `Vor ${Math.floor(n / 30)} Monaten`;
}
// Bis 30 Tage gibt es einen Punkt pro Tag, darüber hinaus Wochen und Monate, sonst wird es unlesbar
function abschnitte() {
  const breite = tage <= 30 ? 1 : tage <= 90 ? 7 : 30, von = plus(daten.heute, 1 - tage), liste = [];
  for (let ende = tage; ende > 0; ende -= breite) {
    const start = Math.max(0, ende - breite);
    liste.unshift({ ab: start, tage: Array.from({ length: ende - start }, (_, i) => plus(von, start + i)) });
  }
  return liste.map((a) => {
    const t = a.tage[0];
    return { ...a, kurz: tage <= 7 ? kurz(t, { weekday: 'short' }) : tage > 90 ? kurz(t, { month: 'short' }) : kurz(t, { day: 'numeric', month: 'numeric' }),
      lang: a.tage.length === 1 ? kurz(t, { weekday: 'long', day: 'numeric', month: 'long' }) : `${kurz(t, { day: 'numeric', month: 'short' })} bis ${kurz(a.tage.at(-1), { day: 'numeric', month: 'short' })}` };
  });
}
const schnitt = (l) => { const w = l.filter((x) => x != null); return w.length ? w.reduce((a, b) => a + b, 0) / w.length : null; };

/* ---------- Bausteine ---------- */
function tipp(e, text) {
  const t = $('tipp');
  if (!text) { t.hidden = true; return; }
  t.textContent = text; t.hidden = false;
  const halb = t.offsetWidth / 2 + 8;
  t.style.left = `${Math.min(innerWidth - halb, Math.max(halb, e.clientX))}px`;
  t.style.top = `${Math.max(t.offsetHeight + 16, e.clientY)}px`;
}
const mitTipp = (n, text) => { n.addEventListener('pointermove', (e) => tipp(e, text)); n.addEventListener('pointerleave', () => tipp()); return n; };
const kachel = (art, titel, rechts, ...rest) => el('section', { class: `k ${art}` }, el('h2', {}, el('span', {}, titel), rechts), ...rest);
const mehr = (ziel, text = 'Alle') => el('button', { onclick: () => gehe(ziel) }, text, uiIcon('chevron-right'));
const leer = (text) => el('p', { class: 'leer' }, text);

// Säulen, eine je Tag oder Abschnitt. Striche zeigen den Wert aus der Zeit davor, auf dem großen Bildschirm steht er nur im Hinweis unter der Maus.
function saeulenBild(teile, jetzt, vorher, einheit, striche) {
  const box = el('div', { class: 'linie', role: 'img', 'aria-label': `Verlauf: ${teile.map((t, i) => `${t.lang} ${jetzt[i] == null ? 'keine Zahl' : de(jetzt[i])}`).join(', ')}` });
  const malen = () => {
    const B = box.clientWidth, H = box.clientHeight;
    if (!B || !H) return;
    const em = parseFloat(getComputedStyle(box).fontSize), n = teile.length, zahlen = n <= 12, unten = H - em * 1.75, hoehe = unten - em * (zahlen ? 1.7 : .3);
    const alt = striche ? vorher : vorher.map(() => null), max = Math.max(1, ...jetzt, ...alt), fach = B / n, breit = Math.min(fach * .62, em * 2.4), mitte = (i) => (i + .5) * fach, y = (w) => unten - w / max * hoehe;
    const s = svg('svg', { 'aria-hidden': 'true' }), schritt = Math.ceil(n / Math.max(2, Math.floor(B / (em * (zahlen ? 2.6 : 3.8)))));
    teile.forEach((t, i) => {
      const saeule = svg('g', { class: `saeule${i === n - 1 ? ' an' : ''}` }), hoch = jetzt[i] ? Math.max(4, unten - y(jetzt[i])) : 3;
      saeule.append(svg('rect', { x: mitte(i) - breit / 2, y: unten - hoch, width: breit, height: hoch, rx: Math.min(breit / 3, hoch / 2, em * .45), class: jetzt[i] ? '' : 'null' }));
      if (alt[i] != null) saeule.append(svg('line', { x1: mitte(i) - breit * .68, x2: mitte(i) + breit * .68, y1: y(alt[i]), y2: y(alt[i]), class: 'davor' }));
      if (zahlen) saeule.append(svg('text', { x: mitte(i), y: Math.min(unten - hoch, alt[i] == null ? H : y(alt[i])) - em * .5, 'text-anchor': 'middle', class: 'wert' }, jetzt[i] == null ? '–' : de(jetzt[i])));
      if ((n - 1 - i) % schritt === 0) saeule.append(svg('text', { x: Math.min(B - em, mitte(i)), y: H - em * .3, 'text-anchor': 'middle' }, t.kurz));
      s.append(saeule);
    });
    box.replaceChildren(s);
    const hervor = (i) => [...s.children].forEach((g, k) => g.classList.toggle('blass', i >= 0 && k !== i));
    box.onpointermove = (e) => {
      const i = Math.max(0, Math.min(n - 1, Math.floor((e.clientX - box.getBoundingClientRect().left) / fach)));
      hervor(i);
      tipp(e, `${teile[i].lang}\n${jetzt[i] == null ? 'noch nicht gezählt' : `${de(jetzt[i])} ${einheit}`}${vorher[i] == null ? '' : `, davor ${de(vorher[i])}`}`);
    };
    box.onpointerleave = () => { tipp(); hervor(-1); };
  };
  new ResizeObserver(malen).observe(box);
  return box;
}
function saeulen(liste) {
  const max = Math.max(1, ...liste.map((x) => x.wert));
  return el('div', { class: 'saeulen' }, liste.map((x) => mitTipp(el('div', {},
    el('div', { class: 's' }, x.wert ? el('b', {}, de(x.wert)) : null, el('i', { style: `--w:${x.wert / max * 78}%` })), el('span', { class: 'n' }, x.name)), x.tipp)));
}
// Waagerechte Balken: Name, Balken, Wert. Voll ist der größte Wert oder „hoechstens“.
function balken(liste, hoechstens) {
  const max = Math.max(1, hoechstens ?? 0, ...liste.map((x) => x.wert));
  return el('ul', { class: 'balken' }, liste.map((x) => mitTipp(el('li', {}, el('span', {}, x.name), el('b', {}, x.text ?? de(x.wert)), el('u', {}, x.wert ? el('i', { style: `--w:${x.wert / max * 100}%` }) : null)), x.tipp)));
}
// Alles mit der Klasse geheim wird geschwärzt, wenn am Bildschirm eine Weile niemand etwas macht
const person = (p, genau) => el('li', {}, el('div', {}, el('strong', {}, el('span', { class: 'geheim' }, p.name), p.ich ? ' (du)' : ''), el('small', {}, `Dabei seit ${lang(p.seit)}${genau === true && p.wieder != null ? (p.wieder ? ', danach wieder benutzt' : ', danach noch nicht wieder benutzt') : ''}`)),
  el('span', { class: `pille${p.zuletzt === daten.heute ? ' an' : ''}` }, her(p.zuletzt)));

/* ---------- Echt oder nicht? ----------
   Der Server schickt je Konto nur die Kürzel der Hinweise (_admin_hinweise in admin-board.sql), nie die Daten dahinter. */
const HINWEIS = {
  adresse: 'Nicht über die App angelegt: Die Anmelde-Adresse passt nicht zu NextClassmate.',
  programm: 'Angemeldet mit einem Programm statt mit einem normalen Browser.',
  leer: 'Die App hat zu diesem Konto nie etwas gespeichert. Normal passiert das sofort beim Anlegen.',
  serie: 'Mindestens 5 Konten sind innerhalb einer Stunde entstanden. Oft ist das einfach eine Klasse, die sich zusammen anmeldet.',
};
function echtKachel() {
  if (!daten.liste.some((p) => p.hinweise)) return kachel('echt', 'Echt oder nicht?', null, leer(SQL_ALT));
  const l = daten.liste.filter((p) => p.hinweise?.length);
  return kachel('echt', 'Echt oder nicht?', null, el('p', { class: 'gross' }, de(l.length), el('small', {}, `von ${zahlwort(daten.liste.length, 'Konto', 'Konten')} mit Hinweis`)),
    l.length ? el('ul', { class: 'eintraege' }, l.map((p) => el('li', {}, el('strong', { class: 'geheim' }, p.name), p.hinweise.map((h) => el('p', {}, HINWEIS[h] || h))))) : el('p', {}, 'Bei keinem Konto spricht etwas dafür, dass es nicht aus der App kommt.'),
    el('p', { class: 'fuss' }, 'Ein Hinweis ist kein Beweis, und ohne Hinweis kann ein Konto trotzdem falsch sein. Ein ungewöhnlicher Name zählt nicht: Den darf sich jeder frei aussuchen.'));
}

/* ---------- Was ist neu? ----------
   Im Browser wird nur eine Prüfzahl je Eintrag gemerkt, nie der Text. */
const GESEHEN = 'schulplaner.admin-gesehen';
const gesehen = new Set((() => { try { return JSON.parse(localStorage.getItem(GESEHEN)) || []; } catch (e) { return []; } })());
let frisch = new Set(); // beim jetzigen Besuch der Seite zum ersten Mal gezeigt
const QUELLE = { feedback: (f) => `f${f.tag}${f.text}${f.gleich ? `#${f.gleich}` : ''}`, fehler: (f) => `c${f.text}`, meldungen: (m) => `m${m.tag}${m.von}${m.text}` };
const pruefzahl = (t) => [...t].reduce((a, c) => (Math.imul(a, 31) + c.codePointAt(0)) | 0, 7);
const kennung = (art, x) => pruefzahl(QUELLE[art](x));
const neue = (art) => daten[art].filter((x) => !gesehen.has(kennung(art, x))).length;
function abhaken(art) {
  if (document.body.classList.contains('verdeckt') ) return; // gerade ist niemand am Bildschirm
  for (const x of daten[art]) { const k = kennung(art, x); if (!gesehen.has(k)) { gesehen.add(k); frisch.add(k); } }
  try { localStorage.setItem(GESEHEN, JSON.stringify([...gesehen].slice(-600))); } catch (e) { /* voll oder gesperrt: dann bleibt es bis zum Neuladen */ }
}
// Der Server schickt höchstens 50 Fehler und Meldungen und 100 Feedbacks
const HOECHSTENS = { feedback: 100, fehler: 50, meldungen: 50 };
const menge = (art) => `${daten[art].length}${daten[art].length >= HOECHSTENS[art] ? '+' : ''}`;

/* ---------- Sternebewertung ----------
   Sie kommt als Feedback an, dessen Text mit „sterne4: “ beginnt (retention.js). Danach steht der Verbesserungsvorschlag oder nichts. */
function feedbackLesen(liste) {
  const zahl = {};
  // Vom ältesten zum neuesten: Gleiche Einträge vom selben Tag (etwa zweimal 5 Sterne ohne Text) bekommen eine Nummer, sonst gälte der zweite schon als gesehen
  for (const f of [...liste].reverse()) {
    const id = `${f.tag}${f.text}`; f.gleich = zahl[id] = (zahl[id] ?? -1) + 1;
    const m = /^sterne([1-5]):\s*([\s\S]*)$/.exec(f.text || '');
    if (m) { f.sterne = Number(m[1]); f.vorschlag = m[2]; }
  }
}
const bewertungen = () => daten.feedback.filter((f) => f.sterne);
const sterneSchnitt = (l) => de(l.reduce((a, f) => a + f.sterne, 0) / l.length);
const sterne = (n) => el('span', { class: 'sterne', role: 'img', 'aria-label': `${n} von 5 Sternen` }, [1, 2, 3, 4, 5].map((i) => uiIcon('star', i <= n ? 'an' : '')));
function sterneKachel() {
  const l = bewertungen();
  if (!l.length) return kachel('', 'Sternebewertung', null, leer('Noch keine Bewertung. Die App fragt nach fünf Minuten Nutzung danach, aber nur ab 16.'));
  return kachel('bewertung', 'Sternebewertung', null, el('p', { class: 'gross' }, sterneSchnitt(l), el('small', {}, `von 5 Sternen, aus ${zahlwort(l.length, 'Bewertung', 'Bewertungen')}`)),
    balken([5, 4, 3, 2, 1].map((n) => { const wert = l.filter((f) => f.sterne === n).length; return { name: n === 1 ? '1 Stern' : `${n} Sterne`, wert, tipp: `${n === 1 ? '1 Stern' : `${n} Sterne`}\n${zahlwort(wert, 'Bewertung', 'Bewertungen')}` }; })),
    daten.feedback.length >= HOECHSTENS.feedback ? el('p', { class: 'fuss' }, `Gezählt werden die Bewertungen aus den letzten ${HOECHSTENS.feedback} Feedbacks.`) : null);
}
// Hat jemand trotz Hinweis etwas Privates geschrieben, muss es weg. Bei einer Bewertung bleiben die Sterne stehen
async function textLoeschen(f, knopf) {
  if (!confirm('Diesen Text endgültig vom Server löschen?')) return;
  knopf.disabled = true;
  try { await server('/rest/v1/rpc/admin_feedback_loeschen', { ptag: f.tag, ptext: f.text }, await zugang()); await laden(); } catch (e) {
    knopf.disabled = false; knopf.textContent = e.code === 'PGRST202' ? 'Geht erst, wenn feedback-loeschen.sql in Supabase ausgeführt ist' : 'Hat nicht geklappt. Nochmal versuchen';
  }
}
const feedbackZeile = (f) => [f.sterne ? sterne(f.sterne) : null, f.sterne && !f.vorschlag ? null : el('p', { class: 'geheim' }, f.sterne ? f.vorschlag : f.text), el('small', {}, `${lang(f.tag)} · ${bereich(f.bereich)} · Version ${f.version || '?'}`), f.sterne && !f.vorschlag ? null : el('button', { class: 'weg', onclick: (e) => textLoeschen(f, e.currentTarget) }, 'Text löschen')].filter(Boolean);

// Namen der Lernzettel stehen in der App-Datei wissen/index.json, der Server kennt nur die Kürzel
let zettelNamen = null;
async function zettelLaden() {
  if (zettelNamen) return;
  zettelNamen = {};
  try { for (const z of await (await fetch('../wissen/index.json')).json()) zettelNamen[`${z.f}/${z.i}`] = z.t; } catch (e) { zettelNamen = null; }
}
const zettel = (id) => { const [fach, kuerzel = ''] = String(id).split('/'); return `${zettelNamen?.[id] || grossAnfang(kuerzel.replace(/-/g, ' '))} (${bereich(fach)})`; };
const SQL_ALT = 'Für diese Zahl braucht der Server ein Update. Führ die neue admin-board.sql einmal in Supabase aus.';
const wiederText = (w) => (w.alt ? `${Math.round(w.da / w.alt * 100)} %` : '–');

/* ---------- Kacheln ---------- */
function verlaufKachel() {
  const teile = abschnitte(), k = daten.konten_tage, g = daten.geraete_tage, konten = verlauf === 'konten';
  const wert = (tag) => (konten ? k[tag] ?? null : g[tag] || 0);
  const jetzt = teile.map((t) => schnitt(t.tage.map(wert)));
  // Die Statistik wird nach 12 Monaten gelöscht, ein Jahr davor gibt es also nichts zum Vergleichen
  const vorher = teile.map((t) => (tage > 180 ? null : schnitt(t.tage.map((d) => wert(plus(d, -tage))))));
  const hatVorher = vorher.some((v) => v), alle = teile.flatMap((t) => t.tage), mittel = schnitt(alle.map(wert)) || 0;
  const einheit = konten ? 'aktiv' : 'Geräte';
  const knopf = (id, text) => el('button', { 'aria-pressed': String(verlauf === id), onclick: () => { verlauf = id; zeichnen(); } }, text);
  return kachel('verlauf', `Aktive ${konten ? 'Konten' : 'Geräte'} ${tage <= 30 ? 'am Tag' : 'im Schnitt'}`, el('div', { class: 'umschalter' }, knopf('konten', 'Konten'), knopf('geraete', 'Geräte')),
    el('div', { class: 'zeile' }, el('p', { class: 'gross' }, de(mittel), el('small', {}, `${konten ? 'Konten' : 'Geräte'} am Tag im Schnitt${hatVorher ? `, davor ${de(schnitt(vorher))}` : ''}`)),
      hatVorher ? el('div', { class: 'legende' }, el('span', {}, el('i'), `Letzte ${tage} Tage`), el('span', { class: 'alt' }, el('i'), 'Davor')) : null),
    saeulenBild(teile, jetzt, vorher, einheit, !gross.matches),
    el('p', { class: 'fuss' }, konten ? 'Alle mit Konto. Gezählt wird erst, seit das Board eingerichtet ist.' : 'Auch ohne Konto, aber nur Geräte, die der Statistik zugestimmt haben.'));
}
// Große Zahlen werden bei mehr Stellen kleiner, damit sie in ihren Platz passen
const passt = (text, stellen) => `--passt:${Math.min(1, stellen / text.length)}`;
const zeitraumText = () => (tage === 365 ? 'in den letzten 12 Monaten' : `in den letzten ${tage} Tagen`);
const START = '2026-12-14'; // Tag der ersten Version. Die kleine Zahl am Namen zählt die Tage seitdem
function kernKachel() {
  const alt = Math.round((datum(daten.heute) - datum(START)) / 864e5);
  const k = daten.konten, n = de(k.gesamt), wert = (name, zahl, text) => mitTipp(el('p', {}, el('small', {}, name), el('b', {}, de(zahl))), text);
  return el('section', { class: 'k kern' }, el('h2', {}, el('span', {}, 'NextClassmate', mitTipp(el('sup', { 'aria-label': `, seit ${zahlwort(alt, 'Tag', 'Tagen')}` }, de(alt)), `Seit ${zahlwort(alt, 'Tag', 'Tagen')}\nStart am ${lang(START)}`))), el('p', { class: 'unter' }, 'App-Daten'),
    el('p', { class: 'riese', style: passt(n, 3.6) }, n), el('p', { class: 'unter' }, `${k.gesamt === 1 ? 'Konto' : 'Konten'} insgesamt`),
    el('div', { class: 'werte' }, wert('Heute da', k.heute, `${zahlwort(k.heute, 'Konto', 'Konten')} heute aktiv`), wert('Gerade', k.jetzt, `${zahlwort(k.jetzt, 'Konto', 'Konten')} gerade aktiv`), wert('Neu', k.neu, `${zahlwort(k.neu, 'neues Konto', 'neue Konten')}\n${zeitraumText()}, davor ${de(k.neu_vorher)}`)));
}
// Auf dem großen Bildschirm liegt sie im Metallband, dessen heller Teil denselben Anteil zeigt
function schalenKachel() {
  const k = daten.konten, n = de(k.woche);
  return el('section', { class: 'k schale' }, el('p', { class: 'riese', style: passt(n, 2.3) }, n), el('h2', {}, 'in 7 Tagen aktiv'), el('p', { class: 'unter' }, `von ${zahlwort(k.gesamt, 'Konto', 'Konten')}`),
    el('u', { class: 'anteil', 'aria-hidden': 'true' }, el('i', { style: `--w:${k.woche / Math.max(1, k.gesamt) * 100}%` })));
}
const alter = (tag) => her(tag).toLowerCase();
function wacheKachel() {
  const b = bewertungen(), tag = { meldungen: (m) => m.tag, feedback: (f) => f.tag, fehler: (f) => f.zuletzt };
  const zeile = (art, name) => {
    const n = neue(art), da = daten[art].length;
    return el('li', {}, el('button', { class: n ? 'neu' : null, onclick: () => gehe(art) },
      el('span', {}, el('strong', {}, name), el('small', {}, !da ? 'Nichts offen' : `${menge(art)} insgesamt, ${art === 'feedback' && b.length ? `im Schnitt ${sterneSchnitt(b)} Sterne` : `zuletzt ${alter(tag[art](daten[art][0]))}`}`)),
      el('b', {}, n ? `${de(n)}${n >= HOECHSTENS[art] ? '+' : ''} neu` : da ? 'Gesehen' : 'Keine')));
  };
  const art = ['meldungen', 'fehler', 'feedback'].find(neue);
  return kachel('wache', 'Braucht dich', null, el('ul', {}, zeile('fehler', 'Fehler'), zeile('feedback', 'Feedback'), zeile('meldungen', 'Meldungen')),
    el('p', { class: 'fuss' }, art ? `${{ meldungen: 'Neueste Meldung', fehler: 'Neuester Fehler', feedback: 'Neuestes Feedback' }[art]}: ${alter(daten[art].map(tag[art]).sort().at(-1))}` : 'Nichts Neues'));
}
// Wer heute und gestern da war. Der Server kennt nur den letzten Tag: Wer an beiden Tagen da war, steht unter Heute
function daKachel() {
  const spalte = (name, tag) => {
    const l = daten.liste.filter((p) => p.zuletzt === tag), platz = l.length > 6 ? 5 : 6;
    return el('div', {}, el('h3', {}, name, el('b', {}, de(l.length))),
      l.length ? el('ul', {}, l.slice(0, platz).map((p) => el('li', {}, el('span', { class: 'geheim' }, p.name), p.ich ? ' (du)' : ''))) : el('p', { class: 'unter' }, 'Niemand'),
      l.length > platz ? el('button', { onclick: () => gehe('nutzer') }, `und ${de(l.length - platz)} weitere`) : null);
  };
  return kachel('da', 'Wer da war', mehr('nutzer'), el('div', { class: 'tage' }, spalte('Heute', daten.heute), spalte('Gestern', plus(daten.heute, -1))));
}
function neueKachel() {
  const alle = abschnitte(), k = daten.konten, proSaeule = Math.ceil(alle.length / 7), gruppen = [];
  for (let i = alle.length; i > 0; i -= proSaeule) gruppen.unshift(alle.slice(Math.max(0, i - proSaeule), i));
  return kachel('zugang', 'Neue Konten', null, el('p', { class: 'gross' }, de(k.neu), el('small', {}, `${zeitraumText()}, davor ${de(k.neu_vorher)}`)),
    saeulen(gruppen.map((g) => {
      const t = g.flatMap((a) => a.tage), wert = t.reduce((a, d) => a + (daten.neu_tage[d] || 0), 0);
      return { name: g[0].kurz, wert, tipp: `${t.length === 1 ? g[0].lang : `${kurz(t[0], { day: 'numeric', month: 'short' })} bis ${kurz(t.at(-1), { day: 'numeric', month: 'short' })}`}\n${zahlwort(wert, 'neues Konto', 'neue Konten')}` };
    })));
}
const tabelle = (kopf, zeilen) => el('table', {}, el('thead', {}, el('tr', {}, kopf.map((k) => el('th', { scope: 'col' }, k)))), el('tbody', {}, zeilen.map((z) => el('tr', {}, z.map((x) => el('td', {}, x))))));

/* ---------- Seiten ---------- */
const SEITEN = {
  uebersicht: { name: 'Übersicht', icon: 'layout-grid', bau: () => el('div', { class: 'zentrale' }, kernKachel(), schalenKachel(), verlaufKachel(), wacheKachel(), daKachel()) },
  nutzer: { name: 'Nutzer', icon: 'users', bau: nutzerSeite },
  nutzung: { name: 'Nutzung', icon: 'chart-column', bau: nutzungSeite },
  feedback: { name: 'Feedback', icon: 'message-square', anzahl: () => neue('feedback'), bau: () => el('div', {}, sterneKachel(), el('div', {}, eintraege('feedback', 'Feedback und Vorschläge', feedbackZeile, 'Noch kein Feedback. Es kommt ohne Namen an.'))) },
  fehler: { name: 'Fehler', icon: 'bug', anzahl: () => neue('fehler'), bau: () => eintraege('fehler', `Fehler in den letzten ${tage} Tagen`, (f) => [el('code', {}, f.text), el('small', {}, `${f.anzahl}-mal · zuletzt ${lang(f.zuletzt)} · Version ${f.version || '?'}`)], 'Keine Fehler in diesem Zeitraum.') },
  meldungen: { name: 'Meldungen', icon: 'flag', anzahl: () => neue('meldungen'), bau: () => eintraege('meldungen', 'Gemeldete Beiträge', (m) => [el('p', { class: 'geheim' }, el('b', {}, m.grund), m.notiz ? `: ${m.notiz}` : ''), el('p', { class: 'geheim' }, `„${m.text || ''}“ von ${m.von || 'unbekannt'}`), el('small', {}, lang(m.tag))], 'Keine Meldungen. Die Klasse mit dem Chat ist in der App gerade ausgeblendet.') },
  handy: { name: 'Aufs Handy', icon: 'smartphone', bau: () => el('div', {}, pushKachel(), widgetSeite()) },
};
function eintraege(art, titel, zeile, nichts) {
  abhaken(art);
  const liste = daten[art];
  return kachel('', titel, null, liste.length ? el('ul', { class: 'eintraege' }, liste.map((x) => el('li', { class: frisch.has(kennung(art, x)) ? 'frisch' : null }, zeile(x)))) : leer(nichts));
}
function nutzerSeite() {
  const ul = el('ul', { class: 'leute viele' });
  const fuellen = () => { const l = daten.liste.filter((p) => p.name.includes(suche.trim().toLowerCase())); ul.replaceChildren(...(l.length ? l.map((p) => person(p, true)) : [el('li', {}, 'Niemand gefunden.')])); };
  fuellen();
  return el('div', {}, el('div', { class: 'zwei' }, echtKachel(), neueKachel()), kachel('', `${zahlwort(daten.konten.gesamt, 'Konto', 'Konten')}`, null,
    el('input', { class: 'suche', id: 'suche', type: 'search', placeholder: 'Benutzername suchen', 'aria-label': 'Benutzername suchen', value: suche, oninput: (e) => { suche = e.target.value; fuellen(); } }), ul),
  el('p', { class: 'hinweis' }, 'Wer die App ohne Konto benutzt, taucht hier nicht auf. Pro Person siehst du nur den Tag, nicht die Uhrzeit. IP-Adressen, Noten, Hausaufgaben und andere Einträge zeigt das Board nicht.'));
}
function nutzungSeite() {
  const tageListe = Array.from({ length: Math.min(tage, 30) }, (_, i) => plus(daten.heute, -i));
  const k = daten.konten, n = k.gesamt, aktiv = (name, wert) => ({ name, wert, tipp: `${name}\n${de(wert)} von ${zahlwort(n, 'Konto', 'Konten')}` });
  return el('div', {}, el('div', { class: 'zwei' },
    kachel('', 'Wie viele Konten aktiv sind', null, balken([aktiv('30 Tage', k.monat), aktiv('7 Tage', k.woche), aktiv('Heute', k.heute), aktiv('Jetzt', k.jetzt)], n)),
    kachel('', 'Geräte', null, el('p', { class: 'gross' }, de(daten.geraete.zeitraum), el('small', {}, zeitraumText())), el('p', {}, 'haben der Statistik zugestimmt.')),
    kachel('', 'Bereiche', null, daten.bereiche.length ? tabelle(['Bereich', 'Geräte', 'Geöffnet'], daten.bereiche.map((b) => [bereich(b.name), de(b.geraete), de(b.anzahl)])) : leer('Noch keine Zahlen in diesem Zeitraum.')),
    kachel('', 'Spiele und Übungen (gesamt)', null, daten.spiele.length ? tabelle(['Spiel', 'Konten mit Bestwert'], daten.spiele.map((s) => [spiel(s.name), de(s.konten)])) : leer('Noch keine Bestwerte.')),
    kachel('', 'Tag für Tag', null, tabelle(['Tag', 'Aktive Konten', 'Geräte', 'Neue Konten'], tageListe.map((t) => [kurz(t, { weekday: 'short', day: 'numeric', month: 'numeric' }), daten.konten_tage[t] == null ? 'nicht gezählt' : de(daten.konten_tage[t]), de(daten.geraete_tage[t] || 0), de(daten.neu_tage[t] || 0)]))),
    kachel('', 'Wer kommt wieder?', null, !daten.wieder ? leer(SQL_ALT) : !daten.wieder.alt ? leer('Noch ist kein Konto älter als eine Woche.')
      : [el('p', { class: 'gross' }, wiederText(daten.wieder), el('small', {}, `${de(daten.wieder.da)} von ${zahlwort(daten.wieder.alt, 'Konto', 'Konten')}`)), el('p', {}, 'wurden eine Woche nach dem Anlegen oder später noch benutzt.'), el('p', { class: 'fuss' }, 'Zählt alle Konten, die mindestens eine Woche alt sind, egal welcher Zeitraum oben gewählt ist.')]),
    kachel('', 'Beliebteste Lernzettel', null, !daten.zettel ? leer(SQL_ALT) : daten.zettel.length ? tabelle(['Lernzettel', 'Geräte'], daten.zettel.map((z) => [zettel(z.name), de(z.geraete)])) : leer('Noch keine Zahlen. Gezählt wird erst ab Version 8.6 und nur mit Zustimmung.')),
    kachel('', 'Technik', null, tabelle(['App-Version', 'Geräte'], daten.versionen.map((v) => [v.name, de(v.geraete)])), el('p', { class: 'fuss' }, `Die Datenbank ist ${de(daten.speicher / 1048576)} MB groß.`))),
  el('p', { class: 'hinweis' }, 'Bereiche, Lernzettel, Geräte und Versionen zählen nur Geräte, die in der App der Statistik zugestimmt haben. In Wirklichkeit sind es also mehr. Unter 16-Jährige werden nie gezählt.'));
}

/* ---------- Push-Nachrichten ---------- */
let pushText = '', pushAbo = null;
const kannPush = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const bytes = (b64) => Uint8Array.from(atob(b64.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
if (kannPush) {
  navigator.serviceWorker.register('sw.js').then((r) => r.pushManager.getSubscription()).then((a) => { pushAbo = a; if (daten) zeichnen(); }).catch(() => {});
}
// Ruft die Edge Function. Ohne Anmeldung, genau wie die Datenbank es später macht: Klappt es hier, klappt es auch dort.
async function pushFunktion() {
  try { return (await server('/functions/v1/admin-push', {})).oeffentlich; }
  catch (e) {
    throw new Error(e.status === 404 || e.code === 'offline' ? 'Die Funktion „admin-push“ fehlt noch in Supabase.' : e.status === 401 ? 'Schalte bei der Funktion „admin-push“ in Supabase noch „Verify JWT“ aus.' : 'Die Funktion „admin-push“ antwortet nicht richtig. Versuch es gleich nochmal.');
  }
}
async function pushAn(knopf) {
  knopf.disabled = true; pushText = '';
  try {
    // Safari zeigt die Erlaubnis-Frage nur direkt nach dem Tippen, deshalb kommt sie zuerst
    if (await Notification.requestPermission() !== 'granted') throw new Error('Mitteilungen sind nicht erlaubt. Du kannst sie in den Einstellungen vom iPhone unter „NC Admin“ einschalten.');
    const schluessel = await pushFunktion();
    await navigator.serviceWorker.register('sw.js');
    const reg = await navigator.serviceWorker.ready;
    const abo = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(schluessel) });
    await server('/rest/v1/rpc/admin_push_an', { abo: abo.toJSON() }, await zugang());
    pushAbo = abo; daten.push.geraete ||= 1;
    await pushFunktion();
    pushText = 'Push ist an. Gleich kommt eine Nachricht zur Probe.';
  } catch (e) { pushText = e instanceof ServerFehler || e instanceof DOMException ? 'Das hat nicht geklappt. Versuch es gleich nochmal.' : e.message; }
  zeichnen();
}
async function pushAus(knopf) {
  knopf.disabled = true;
  try {
    await server('/rest/v1/rpc/admin_push_aus', { ziel: pushAbo.endpoint }, await zugang());
    await pushAbo.unsubscribe(); pushAbo = null; pushText = 'Push ist auf diesem Gerät aus.';
  } catch (e) { pushText = 'Das Ausschalten hat nicht geklappt. Versuch es gleich nochmal.'; }
  zeichnen();
}
function pushKachel() {
  const inhalt = daten.push === undefined ? leer(SQL_ALT)
    : !kannPush ? leer('Auf dem iPhone geht das nur in der App vom Homebildschirm: Öffne diese Seite in Safari, tipp auf „Teilen“ und dann auf „Zum Home-Bildschirm“. Öffne das neue Symbol „NC Admin“, melde dich dort an und komm hierher zurück.')
      : el('div', {}, el('p', {}, 'Du bekommst eine Nachricht bei neuem Feedback, Meldungen und Fehlern. Neue Konten kommen einmal am Tag ab 18 Uhr zusammen. Von 22 bis 7 Uhr ist Ruhe.'),
        pushAbo ? el('button', { class: 'knopf still', onclick: (e) => pushAus(e.currentTarget) }, uiIcon('bell'), 'Push ausschalten')
          : el('button', { class: 'knopf', onclick: (e) => pushAn(e.currentTarget) }, uiIcon('bell'), 'Push einschalten'),
        daten.push.takt ? null : el('p', { class: 'fuss' }, 'In Supabase sind „pg_cron“ und „pg_net“ noch aus. Schalte beide unter Database, Extensions ein und führ admin-board.sql nochmal aus, sonst kommen keine Nachrichten.'));
  return kachel('', 'Push-Nachrichten', null, inhalt, el('p', { role: 'status' }, pushText), el('p', { class: 'fuss' }, 'In den Nachrichten stehen nur Anzahlen, keine Namen und keine Texte.'));
}

/* ---------- Widget für den Homebildschirm ---------- */
let widgetSkript = '', widgetText = '';
async function widgetNeu(knopf) {
  knopf.disabled = true; widgetText = '';
  try {
    const vorlage = await fetch('widget.js?v=2').then((r) => { if (!r.ok) throw new ServerFehler(r.status); return r.text(); });
    const schluessel = await server('/rest/v1/rpc/admin_widget_schluessel', { an: true }, await zugang());
    widgetSkript = vorlage.replace('%SERVER%', CFG.supabaseUrl).replace('%OEFFENTLICH%', CFG.supabaseAnonKey).replace('%SCHLUESSEL%', schluessel);
    daten.widget = new Date().toISOString();
  } catch (e) { widgetText = e.code === 'PGRST202' ? SQL_ALT : 'Das hat nicht geklappt. Versuch es gleich nochmal.'; }
  zeichnen();
}
async function widgetSperren(knopf) {
  knopf.disabled = true;
  try { await server('/rest/v1/rpc/admin_widget_schluessel', { an: false }, await zugang()); daten.widget = null; widgetSkript = ''; widgetText = 'Der Schlüssel ist gesperrt. Das Widget bekommt keine Zahlen mehr.'; }
  catch (e) { widgetText = 'Das Sperren hat nicht geklappt. Versuch es gleich nochmal.'; }
  zeichnen();
}
async function widgetKopieren() {
  try { await navigator.clipboard.writeText(widgetSkript); widgetText = 'Kopiert. Weiter mit Schritt 3.'; }
  catch (e) { widgetText = 'Kopieren ging nicht. Lade die Seite neu und versuch es nochmal.'; }
  zeichnen();
}
function widgetSeite() {
  if (daten.widget === undefined) return kachel('', 'Widget', null, leer(SQL_ALT));
  const erster = widgetSkript ? el('button', { class: 'knopf', onclick: widgetKopieren }, uiIcon('copy'), 'Skript kopieren')
    : el('button', { class: 'knopf', onclick: (e) => widgetNeu(e.currentTarget) }, uiIcon('smartphone'), daten.widget ? 'Neues Skript erstellen' : 'Skript erstellen');
  return el('div', {}, kachel('', 'Zahlen auf dem Homebildschirm', null,
    el('ol', { class: 'schritte' },
      el('li', {}, 'Lade die kostenlose App ', el('a', { href: 'https://apps.apple.com/de/app/scriptable/id1405459188', target: '_blank', rel: 'noopener' }, 'Scriptable'), ' auf dein iPhone.'),
      el('li', {}, widgetSkript ? 'Das Skript ist fertig. Kopier es:' : 'Erstell hier dein Skript und kopier es:', el('div', {}, erster)),
      el('li', {}, 'Öffne Scriptable, tipp oben rechts auf das Plus, füg das Skript ein und tipp unten rechts auf Abspielen. Jetzt siehst du die Zahlen. Nenn das Skript oben „NC Admin“.'),
      el('li', {}, 'Halte den Homebildschirm gedrückt, tipp auf „Bearbeiten“, „Widget hinzufügen“ und such Scriptable. Wähl eine Größe.'),
      el('li', {}, 'Halte das neue Widget gedrückt, tipp auf „Widget bearbeiten“ und wähl bei „Script“ dein „NC Admin“.')),
    el('p', { role: 'status' }, widgetText),
    daten.widget && !widgetSkript ? el('p', { class: 'fuss' }, `Dein Schlüssel ist vom ${lang(daten.widget.slice(0, 10))}. Ein neues Skript ersetzt ihn, dann musst du es in Scriptable auch neu einfügen.`) : null,
    daten.widget ? el('div', {}, el('button', { class: 'knopf still', onclick: (e) => widgetSperren(e.currentTarget) }, uiIcon('lock'), 'Schlüssel sperren')) : null),
  el('p', { class: 'hinweis' }, 'Im Skript steckt ein eigener Schlüssel, nicht dein Passwort. Er kann nur Zahlen lesen, keine Namen und kein Feedback. Schick das Skript trotzdem niemandem. Das iPhone entscheidet selbst, wann es ein Widget auffrischt, meistens etwa alle 15 bis 30 Minuten.'));
}

/* ---------- Zeichnen ---------- */
function gehe(ziel) { if (location.hash === `#${ziel}`) return; location.hash = ziel; }
function ausHash() { const h = location.hash.slice(1); seite = Object.hasOwn(SEITEN, h) ? h : 'uebersicht'; }
addEventListener('hashchange', () => { ausHash(); frisch = new Set(); if (daten) { zeichnen(); scrollTo(0, 0); $('inhalt').scrollTop = 0; } });
// Ein Satz, der sagt, was gerade los ist
function lage() {
  const k = daten.konten, offen = [['meldungen', 'neue Meldung', 'neue Meldungen'], ['feedback', 'neues Feedback', 'neue Feedbacks'], ['fehler', 'neuer Fehler', 'neue Fehler']]
    .map(([art, eins, viele]) => [neue(art), eins, viele]).filter(([n]) => n).map(([n, eins, viele]) => zahlwort(n, eins, viele));
  const liste = offen.length > 1 ? `${offen.slice(0, -1).join(', ')} und ${offen.at(-1)}` : offen[0];
  return `Heute ${k.heute === 1 ? 'war 1 Konto' : `waren ${de(k.heute)} Konten`} da. ${liste ? `Du hast ${liste}.` : 'Es gibt nichts Neues, das auf dich wartet.'}`;
}
function zeichnen() {
  tipp();
  const h = new Date().getHours(), inhalt = SEITEN[seite].bau(); // zuerst bauen: Listen haken dabei Neues ab
  $('gruss').replaceChildren(...(seite === 'uebersicht' ? [`${h < 5 ? 'Gute Nacht' : h < 11 ? 'Guten Morgen' : h < 18 ? 'Guten Tag' : 'Guten Abend'}, `, el('span', { class: 'geheim' }, sitzung()?.name || '')] : [SEITEN[seite].name]));
  $('lage').textContent = lage();
  $('zeitraum').replaceChildren(...[[7, '7 Tage'], [30, '30 Tage'], [90, '90 Tage'], [365, '12 Monate']].map(([n, t]) => el('button', { 'aria-pressed': String(n === tage), onclick: () => { tage = n; daten.tage === n ? zeichnen() : (markiere(n), laden()); } }, t)));
  $('pult').replaceChildren(...Object.entries(SEITEN).map(([id, s]) => {
    const n = s.anzahl?.() || 0;
    return el('button', { 'aria-current': id === seite ? 'page' : null, 'aria-label': s.name + (n ? `, ${n} neu` : ''), title: s.name, onclick: () => gehe(id) }, uiIcon(s.icon), el('span', {}, s.name), n ? el('b', { class: 'zahl' }, n > 99 ? '99+' : String(n)) : null);
  }));
  $('inhalt').replaceChildren(inhalt);
  $('board').dataset.seite = seite;
  ticken();
}
const markiere = (n) => [...$('zeitraum').children].forEach((b, i) => b.setAttribute('aria-pressed', String([7, 30, 90, 365][i] === n)));

/* ---------- Farbe ----------
   Gewählt wird nur der Farbton (0 bis 360) oder „weiss“. Buntheit und Helligkeit kommen aus der Tabelle,
   damit jede Wahl auf dem dunklen Grund gut lesbar bleibt. Gemerkt wird sie nur in diesem Browser. */
const FARBE = 'schulplaner.admin-farbe';
const FARBEN = [['Weiß', 'weiss'], ['Eisblau', 220], ['Blau', 258], ['Violett', 300], ['Pink', 350], ['Rot', 25], ['Gold', 85], ['Grün', 150]];
const STUFEN = [[0, .74, .17], [25, .71, .18], [50, .77, .15], [85, .85, .15], [150, .84, .18], [190, .85, .12], [220, .84, .115], [258, .75, .135], [300, .75, .15], [350, .75, .17], [360, .74, .17]];
function ton(h) {
  if (h === 'weiss') return { h: 220, l: .95, c: 0 };
  const i = Math.max(1, STUFEN.findIndex((s) => s[0] >= h)), [a, b] = [STUFEN[i - 1], STUFEN[i]], t = (h - a[0]) / (b[0] - a[0]);
  return { h, l: a[1] + (b[1] - a[1]) * t, c: a[2] + (b[2] - a[2]) * t };
}
let bandFarbe = null; // die Lichtfarbe als Rot, Grün, Blau (0 bis 1) für das Metallband
let farbton = (() => { const f = localStorage.getItem(FARBE), n = parseFloat(f); return f === 'weiss' ? f : n >= 0 && n <= 360 ? n : 'weiss'; })();
function faerben(h, sichern) {
  farbton = h;
  const t = ton(h), w = document.documentElement.style;
  w.setProperty('--h', t.h); w.setProperty('--l', t.l); w.setProperty('--c', t.c);
  // Bei Gold wäre Bernstein nicht mehr zu unterscheiden, dann warnt ein Korallenrot
  w.setProperty('--warn', h !== 'weiss' && h > 45 && h < 115 ? '#ff7a66' : '#ffb545');
  for (const b of $('farbwahl').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.ton === String(h)));
  const regler = $('farbton'); if (regler && h !== 'weiss') regler.value = h;
  bandFarbe = null;
  if (sichern) try { localStorage.setItem(FARBE, h); } catch (e) { /* dann gilt sie bis zum Neuladen */ }
}
$('farbwahl').append(el('div', {}, FARBEN.map(([name, h]) => { const t = ton(h); return el('button', { 'data-ton': h, onclick: () => faerben(h, true) }, el('i', { style: `--f:oklch(${t.l} ${t.c} ${t.h})` }), name); })),
  el('label', { for: 'farbton' }, 'Oder stell deine eigene Farbe ein', el('input', { id: 'farbton', type: 'range', min: 0, max: 360, step: 1, oninput: (e) => faerben(Number(e.target.value), true) })));
faerben(farbton);
function farbwahl(auf) { $('farbwahl').hidden = !auf; $('farbe').setAttribute('aria-expanded', String(auf)); }
$('farbe').append(uiIcon('palette'));
$('farbe').addEventListener('click', () => farbwahl($('farbwahl').hidden));
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.knoepfe')) farbwahl(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('farbwahl').hidden) { farbwahl(false); $('farbe').focus(); } });

$('neu-laden').append(uiIcon('refresh-cw')); $('abmelden').append(uiIcon('log-out'));
$('neu-laden').addEventListener('click', () => laden());
$('abmelden').addEventListener('click', () => abmelden());

/* ---------- Dauerbetrieb ---------- */
const TAKT = 60000;
function ticken() {
  const jetzt = new Date();
  $('uhr').textContent = jetzt.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  $('tag').textContent = `${jetzt.toLocaleDateString('de-DE', { weekday: 'long' })}\n${jetzt.toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })}`;
}
setInterval(() => { if (daten && !document.hidden) ticken(); }, 1000);

/* ---------- Metallband ----------
   Nur auf dem großen Bildschirm und nur in der Übersicht. Höchstens 30 Bilder pro Sekunde, auf langsamen Rechnern weniger. */
let band = null, stufe = 0, anteil = 0, bandSeit = 0, bandZuletzt = 0;
const gross = matchMedia('(min-width:1200px) and (min-height:640px)'), wenigBewegung = matchMedia('(prefers-reduced-motion:reduce)');
function bandGroesse() {
  if (!band) return;
  const s = Math.min(innerWidth / 1680, innerHeight / 1050), k = Math.min(1.25, s * devicePixelRatio) / (stufe === 3 ? 2 : 1), c = $('band');
  c.width = Math.round(1680 * k); c.height = Math.round(1050 * k);
}
function lichtfarbe() {
  if (farbton === 'weiss') return [1, 1, 1];
  const t = ton(farbton), g = el('canvas', { width: 1, height: 1 }).getContext('2d');
  g.fillStyle = `oklch(${t.l} ${t.c} ${t.h})`; g.fillRect(0, 0, 1, 1);
  return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3).map((x) => x / 255 * 1.12);
}
function bandMalen(jetzt) {
  requestAnimationFrame(bandMalen);
  if (!daten || seite !== 'uebersicht' || !gross.matches || jetzt - bandZuletzt < (wenigBewegung.matches ? 1000 : stufe ? 64 : 31)) return;
  bandZuletzt = jetzt;
  if (!band) { band = metall($('band')); bandSeit = jetzt; bandGroesse(); }
  const ms = Date.now(), k = daten.konten;
  anteil += (k.woche / Math.max(1, k.gesamt) - anteil) * .045;
  band.malen({ t: ms % 864e5 / 1e3, sek: ms % 6e4 / 1e3, voll: anteil, da: 1 - (1 - Math.min(1, (jetzt - bandSeit) / 1500)) ** 3, ton: bandFarbe ??= lichtfarbe() });
  stufe = band.schonen(jetzt);
}
addEventListener('resize', bandGroesse);
requestAnimationFrame(bandMalen);

// Jede Minute auffrischen, solange die Seite offen ist und niemand gerade sucht
setInterval(() => { if (daten && !document.hidden && document.activeElement?.id !== 'suche') laden(); }, TAKT);
// Nach zwei Minuten ohne Maus, Tippen oder Tasten werden Namen und Texte geschwärzt, damit im Raum niemand mitliest.
// Von 0 bis 6 Uhr ist der große Bildschirm dunkler. Wer die Maus bewegt, hat ihn eine Minute lang hell.
let ruhe = 0, bewegt = -Infinity;
const nacht = () => document.documentElement.classList.toggle('nacht', new Date().getHours() < 6 && performance.now() - bewegt > 60000);
nacht(); setInterval(nacht, 1000);
function wach(e) {
  if (e) { bewegt = performance.now(); nacht(); } // der Aufruf beim Laden ist keine Bewegung
  document.body.classList.remove('verdeckt');
  clearTimeout(ruhe);
  ruhe = setTimeout(() => { tipp(); document.body.classList.add('verdeckt'); }, 120000);
}
for (const art of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchmove']) addEventListener(art, wach, { passive: true });
wach();
// Auf dem großen Bildschirm geht der Monitor nicht von allein aus, am Handy schon
async function wachhalten() {
  if (document.hidden || !matchMedia('(min-width:1200px) and (pointer:fine)').matches) return;
  try { await navigator.wakeLock?.request('screen'); } catch (e) { /* nicht erlaubt, zum Beispiel im Energiesparmodus */ }
}
wachhalten();
document.addEventListener('visibilitychange', wachhalten);
document.addEventListener('visibilitychange', () => { if (daten && !document.hidden) laden(); });

ausHash();
if (sitzung()) laden(); else $('tor').hidden = false;
