/* NextClassmate – Mitschüler einladen: Stundenplan per QR-Code oder Link weitergeben, oder nur die App zeigen
   Der ganze Plan steckt im Code selbst: https://nextclassmate.de/#plan/… Der Teil nach dem # bleibt im Browser, kein Server bekommt ihn.
   Mit drin: Fächer, Unterrichtszeiten, A/B-Wochen und auf Wunsch Räume. Religion, Ethik und Förderfächer nur auf Wunsch. Nie drin: eigener Name, Lehrkräfte, Noten, Aufgaben, Farben,
   „Mitbringen“ und eigene Ausfälle. Den Link öffnet openHash in app.js, die Knöpfe stehen in plan.js, Aussehen in plan.css.
   Im Link stehen nie Räume, weil Links weitergeleitet werden. Verschicken tut immer der Nutzer selbst über sein eigenes Gerät, die App sendet nichts,
   merkt sich nicht, wer wen einlädt, und belohnt es nicht. Das muss so bleiben (Werberecht, Minderjährige).
   Codes erzeugt vendor/qr/qrcode.min.js, gelesen werden sie mit vendor/qr/jsqr.min.js. Beide laden erst beim Antippen. */
'use strict';

/* ---------- Plan <-> kurzer Text ----------
   1<Tage><AB>.<Zeiten>.<Fächer>.<Räume>.<Stunden>.<Prüfzeichen>
   Tage 5 bis 7. AB: 0 aus, sonst die Woche vom 1. Januar 2024. Zeiten: je Stunde Beginn und Ende in Minuten, je zwei Zeichen.
   Stunden: je fünf Zeichen Tag, Stunde, Fach, Raum (0 = keiner), Art (1 Doppelstunde, 2 ohne Pause, 4 nur A, 8 nur B).
   Alte Codes müssen lesbar bleiben: Wer etwas ändert, zählt die erste Ziffer hoch. */
const PT_Z = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ', PT_AB_TAG = '2024-01-01';
const ptZwei = (n) => PT_Z[Math.floor(n / 62)] + PT_Z[n % 62], ptZahl = (s) => [...s].reduce((n, c) => n * 62 + PT_Z.indexOf(c), 0);
const ptText = (t) => encodeURIComponent(t).replace(/[-_.~!*'()]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
const ptPruef = (t) => ptZwei([...t].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 3844, 7));
const ptKurz = (t, n) => [...String(t || '').replace(/[\p{C}\s]+/gu, ' ').trim()].slice(0, n).join('').trim();

// Steht ein Name im Text? Lehrkräfte aus dem eigenen Plan, der eigene Name und alles mit „Herr“ oder „Frau“
function ptHatName(text) {
  const worte = (t) => String(t || '').toLowerCase().split(/[^\p{L}]+/u).filter((w) => w.length > 1 && !['herr', 'frau', 'hr', 'fr', 'dr', 'von', 'van', 'de'].includes(w));
  const namen = new Set([state.profile?.name, ...Object.values(state.timetable).map((c) => c?.teacher)].flatMap(worte));
  return /(^|[^\p{L}])(herrn?|frau|hr\.|fr\.|dr\.)\s*\p{L}/iu.test(text) || worte(text).some((w) => namen.has(w));
}
// Alle Stunden, die gerade gelten: Einträge nur für A oder B zählen nur, wenn A/B an ist
const ptStunden = () => Object.entries(state.timetable).map(([k, c]) => { const [d, i, w = ''] = k.split('-'); return { d: +d, i: +i, w, c }; })
  .filter((x) => x.c?.subject && x.d < state.settings.days && x.i < state.periods.length && (!x.w || abEnabled()));
const ptFaecher = () => [...new Set(ptStunden().map((x) => x.c.subject))];

// Fächer, die etwas Persönliches verraten können (Glaube, Förderung, Herkunft): erst mal nicht im Code, ein Tipp nimmt sie auf
const ptHeikel = (n) => /relig|ethik|werte (und|&|u\.) normen|praktische philo|konfirm|kommunion|förder|foerder/iu.test(n) || /(^|[^\p{L}])(reli|ev|evang\p{L}*|kath\p{L}*|rk|kr|er|islam\p{L}*|jüd\p{L}*|orth\p{L}*|alevit\p{L}*|ler|wun|lrs|daz)(?!\p{L})/iu.test(n);

function ptPacken({ ohne = new Set(), raeume = false } = {}) {
  const f = [], r = [], nr = (liste, t) => { let n = liste.indexOf(t); if (n < 0) n = liste.push(t) - 1; return n; };
  const stunden = ptStunden().filter((x) => !ohne.has(x.c.subject)).map(({ d, i, w, c }) => {
    const raum = raeume && !ptHatName(c.room) ? ptKurz(c.room, 16) : '', fach = nr(f, ptKurz(c.subject, 30));
    let ri = raum ? nr(r, raum) + 1 : 0; if (ri > 61) { r.length = 61; ri = 0; }
    if (fach > 61) return '';
    return PT_Z[d] + PT_Z[i] + PT_Z[fach] + PT_Z[ri] + PT_Z[(c.span === 2 ? 1 : 0) + (c.nobreak ? 2 : 0) + (w === 'A' ? 4 : w === 'B' ? 8 : 0)];
  }).join('');
  const t = [`1${state.settings.days}${weekOf(parseIso(PT_AB_TAG)) || 0}`, state.periods.map((p) => ptZwei(toMinutes(p.start)) + ptZwei(toMinutes(p.end))).join(''),
    f.slice(0, 62).map(ptText).join('-'), r.map(ptText).join('-'), stunden].join('.');
  return `${t}.${ptPruef(t)}`;
}
// Fremder Text: alles prüfen, bei Unsinn null. { neu: true } heißt, der Code ist aus einer neueren Version
function ptLesen(code) {
  try {
    const m = /^((\d)(?:[\w%-]*)(?:\.[\w%-]*)*)\.(\w\w)$/.exec(code);
    if (!m || code.length > 4000 || ptPruef(m[1]) !== m[3]) return null;
    if (m[2] !== '1') return { neu: true };
    const [kopf, zeiten, faecher, raeume, stunden] = m[1].split('.'), days = +kopf[1], ab = kopf[2];
    if (!(days >= 5 && days <= 7) || !/^[0AB]$/.test(ab) || !/^([\dA-Za-z]{4}){1,16}$/.test(zeiten) || !/^([\dA-Za-z]{5}){1,224}$/.test(stunden)) return null;
    const min = zeiten.match(/../g).map(ptZahl);
    if (min.some((n, i) => n > 1439 || (i % 2 ? n <= min[i - 1] : i && n < min[i - 1]))) return null;
    const periods = zeiten.match(/.{4}/g).map((_, i) => ({ start: fmtMinutes(min[i * 2]), end: fmtMinutes(min[i * 2 + 1]) }));
    const liste = (t, n) => (t ? t.split('-').map((x) => ptKurz(decodeURIComponent(x), n)) : []);
    const f = liste(faecher, 30), r = liste(raeume, 16), timetable = {};
    if (!f.length || f.some((n) => !n || n in {})) return null;
    for (const s of stunden.match(/.{5}/g)) {
      const [d, i, fi, ri, art] = [...s].map((c) => PT_Z.indexOf(c)), w = art & 4 ? '-A' : art & 8 ? '-B' : '';
      if (d >= days || i >= periods.length || !f[fi] || (ri && r[ri - 1] === undefined) || art > 11 || (w && ab === '0')) return null;
      // Schreibweise wie bei den eigenen Fächern, damit Noten und Aufgaben weiter dazu passen
      const subject = Object.keys(state.subjects).find((n) => sameSubject(n, f[fi])) || f[fi];
      timetable[`${d}-${i}${w}`] = { subject, room: ri ? r[ri - 1] : '', teacher: '', ...(art & 1 && i + 1 < periods.length ? { span: 2 } : {}), ...(art & 2 ? { nobreak: true } : {}) };
    }
    return { timetable, periods, days, ab: ab === '0' ? { enabled: false, refMonday: null, refWeek: 'A' } : { enabled: true, refMonday: PT_AB_TAG, refWeek: ab } };
  } catch (e) { return null; }
}

/* ---------- Teilen ---------- */
const dlgTeilen = el('dialog', { id: 'dlg-teilen', class: 'pt-dlg', tabindex: '-1', 'aria-labelledby': 'teilen-titel' });
const dlgHolen = el('dialog', { id: 'dlg-holen', class: 'pt-dlg', tabindex: '-1', 'aria-labelledby': 'holen-titel' });
const dlgSucher = el('dialog', { id: 'dlg-sucher', tabindex: '-1', 'aria-label': 'Plan vom Freund scannen' });
document.body.append(dlgTeilen, dlgHolen, dlgSucher);
[dlgTeilen, dlgHolen].forEach((d) => d.addEventListener('click', (e) => { if (e.target === d) d.close(); }));

function ptQr(text, name = 'QR-Code mit deinem Stundenplan') {
  const q = qrcode(0, text.length > 700 ? 'L' : 'M'); q.addData(text, 'Byte'); q.make();
  const n = q.getModuleCount(), NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
  let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  p.setAttribute('d', d); p.setAttribute('fill', '#000');
  // Rand von vier Feldern, den brauchen Kameras zum Erkennen
  Object.entries({ viewBox: `-4 -4 ${n + 8} ${n + 8}`, 'shape-rendering': 'crispEdges', role: 'img', 'aria-label': name }).forEach(([k, v]) => svg.setAttribute(k, v));
  svg.append(p); return svg;
}
// Ohne Stundenplan gibt es nur die App zum Zeigen
async function planTeilen(mitPlan = true) {
  try { if (!window.qrcode) await loadScript('vendor/qr/qrcode.min.js?v=2.0.4'); } catch (e) { toast('Das hat nicht geklappt. Prüf dein Internet und versuch es nochmal.'); return; }
  const hatPlan = ptStunden().length > 0;
  const mitName = ptFaecher().filter(ptHatName), heikel = ptFaecher().filter((n) => !mitName.includes(n) && ptHeikel(n)), wahl = { plan: hatPlan && mitPlan, ohne: new Set([...mitName, ...heikel]), raeume: false };
  const platz = el('div', { class: 'pt-qr' }), drin = el('span', {}), chips = el('div', { class: 'pt-faecher', role: 'group', 'aria-label': 'Fächer, die dabei sind' });
  const wie = el('p', { class: 'muted small' }), nurPlan = el('div', { class: 'pt-nurplan' }), art = el('div', { class: 'segmented' });
  const senden = el('button', { type: 'button', class: 'btn primary', onclick: () => ptSenden(wahl) }, uiIcon('share'), ' Link teilen');
  const zeig = () => {
    const leer = wahl.plan && ptFaecher().every((n) => wahl.ohne.has(n));
    art.replaceChildren(...[['Mit Stundenplan', true], ['Nur die App', false]].map(([t, p]) => el('button', { type: 'button', class: p === wahl.plan ? 'active' : '', 'aria-pressed': String(p === wahl.plan), onclick: () => { wahl.plan = p; buzz(5); zeig(); art.children[p ? 0 : 1].focus({ preventScroll: true }); } }, t)));
    art.hidden = !hatPlan; nurPlan.hidden = !wahl.plan; senden.disabled = leer;
    wie.textContent = wahl.plan ? 'Code scannen lassen oder Link teilen. Dein Mitschüler kann den Plan dann übernehmen und muss nichts eintippen.' : 'Code scannen lassen oder Link teilen. Damit öffnet sich nur die App, von dir ist nichts dabei.';
    platz.replaceChildren(leer ? el('p', {}, 'Wähle unten mindestens ein Fach.') : wahl.plan ? ptQr(`${APP_URL}#plan/${ptPacken(wahl)}`) : ptQr(APP_URL, 'QR-Code, der NextClassmate öffnet'));
    drin.textContent = wahl.raeume ? 'Fächer, Zeiten und im QR-Code die Räume. ' : 'Fächer und Zeiten. ';
    chips.replaceChildren(...ptFaecher().map((n) => { const an = !wahl.ohne.has(n); return el('button', { type: 'button', class: `chip-pick ${an ? 'on' : ''}`, style: `--c:${subjectColor(n)}`, 'aria-pressed': String(an),
      onclick: () => { if (an) wahl.ohne.add(n); else wahl.ohne.delete(n); buzz(5); const i = ptFaecher().indexOf(n); zeig(); chips.children[i].focus({ preventScroll: true }); } }, n); }));
  };
  nurPlan.append(...[
    el('p', { class: 'small' }, el('b', {}, 'Dabei: '), drin, el('b', {}, 'Nicht dabei: '), 'dein Name, Lehrkräfte, Noten und Aufgaben.'),
    heikel.length > 0 && el('p', { class: 'small', role: 'note' }, `Erst mal nicht dabei, weil es etwas Persönliches verraten kann: ${heikel.join(', ')}. Tippe es unten an, wenn es mit soll.`),
    mitName.length > 0 && el('p', { class: 'small', role: 'note' }, `Nicht dabei, weil ein Name drinsteht: ${mitName.join(', ')}.`),
    el('details', { class: 'dlg-more' }, el('summary', {}, 'Fächer und Räume auswählen', uiIcon('chevron-down')),
      el('p', { class: 'muted small' }, 'Tippe Fächer an, um sie wegzulassen oder mitzugeben.'), chips,
      el('label', { class: 'switch-row' }, el('span', {}, el('b', {}, 'Räume mitgeben'), el('small', {}, 'Nur im QR-Code, nie im Link')), el('input', { type: 'checkbox', class: 'switch', onchange: (e) => { wahl.raeume = e.target.checked; zeig(); } }))),
    el('p', { class: 'muted small' }, 'Gib das nur Leuten, die du kennst, und stell es nicht öffentlich ins Netz: Der Plan zeigt, wann du Unterricht hast. Hat dein Mitschüler die App schon auf dem Home-Bildschirm, scannt er dort unter „Plan vom Freund holen“.')].filter(Boolean));
  zeig();
  dlgTeilen.replaceChildren(el('div', { class: 'dlg' },
    el('h2', { id: 'teilen-titel' }, 'Mitschüler einladen'), art, wie, platz, nurPlan,
    el('div', { class: 'dlg-actions' }, el('span', { class: 'spacer' }), el('button', { type: 'button', class: 'btn', onclick: () => dlgTeilen.close() }, 'Fertig'), senden)));
  $('details', dlgTeilen).open = mitName.length + heikel.length > 0;
  dlgTeilen.showModal(); dlgTeilen.focus();
}
// Öffnet das Teilen-Menü des Geräts. An wen es geht und was dabeisteht, entscheidet der Nutzer dort selbst
function ptSenden(wahl) {
  if (wahl.plan) shareText('Stundenplan', 'Hier ist mein Stundenplan für NextClassmate. Wenn du den Link öffnest, kannst du ihn übernehmen. Die App ist kostenlos und geht ohne Konto.', `${APP_URL}#plan/${ptPacken({ ...wahl, raeume: false })}`, 'Text und Link kopiert');
  else shareText('NextClassmate', 'Das ist NextClassmate, eine App für Stundenplan, Hausaufgaben und Lernen. Sie ist kostenlos und geht ohne Konto.', APP_URL, 'Text und Link kopiert');
}

/* ---------- Plan vom Freund ansehen und übernehmen ---------- */
function ptVorschau(snap, farbe, woche) {
  return withPlan(snap, () => {
    const at = (r, c, rs = 1) => `grid-area:${r}/${c}/span ${rs}/span 1;`, teile = [];
    let ende = 0; for (let d = 0; d < snap.days; d++) lessonsOfDay(d, woche).forEach((l) => { ende = Math.max(ende, l.start + l.span); });
    for (let d = 0; d < snap.days; d++) teile.push(el('div', { class: 'tt-day', style: at(1, d + 2) }, DAY_SHORT[d]));
    snap.periods.slice(0, ende).forEach((p, i) => {
      teile.push(el('div', { class: 'tt-time', style: at(i + 2, 1) }, el('b', {}, i + 1), el('span', {}, p.start)));
      for (let d = 0; d < snap.days; d++) {
        const l = lessonAt(d, i, woche), s = l?.cell?.subject; if (l && l.start < i) continue;
        teile.push(el('div', { class: `tt-cell ${s ? 'filled' : ''}`, style: at(i + 2, d + 2, l ? l.span : 1) + (s ? `--c:${farbe[s]}` : '') },
          s && [el('span', { class: 's' }, el('span', { class: 'full' }, s), el('span', { class: 'short' }, subjectShort(s))), l.cell.room && el('span', { class: 'r' }, l.cell.room)]));
      }
    });
    return el('div', { class: 'tt-grid compact', style: `--days:${snap.days}` }, teile);
  });
}
function planHolen(code) {
  const snap = ptLesen(code);
  if (!snap) { toast('Der Code ist nicht vollständig. Scann ihn bitte nochmal.'); return; }
  if (snap.neu) { toast('Der Code kommt aus einer neueren Version. Lade die App neu und scann ihn nochmal.'); return; }
  if (ptStunden().length && [new Set(), new Set(ptFaecher().filter((n) => ptHatName(n) || ptHeikel(n)))].some((ohne) => [true, false].some((raeume) => ptPacken({ ohne, raeume }) === code))) { toast('Das ist der Plan, den du schon hast'); return; }
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
  const faecher = [...new Set(Object.values(snap.timetable).map((c) => c.subject))], belegt = Object.values(state.subjects).map((s) => s.color), farbe = {};
  faecher.forEach((n, i) => { farbe[n] = state.subjects[n]?.color || PALETTE.find((c) => !belegt.includes(c)) || PALETTE[i % PALETTE.length]; belegt.push(farbe[n]); });
  const eigener = hasOwnPlan(), platz = el('div', { class: 'pt-vorschau' });
  let woche = withPlan(snap, () => weekOf(new Date()));
  const zeig = () => platz.replaceChildren(...[
    snap.ab.enabled && el('div', { class: 'segmented' }, ['A', 'B'].map((w) => el('button', { type: 'button', class: w === woche ? 'active' : '', onclick: () => { woche = w; zeig(); } }, `${w}-Woche`))),
    ptVorschau(snap, farbe, woche)].filter(Boolean));
  zeig();
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) && !navigator.standalone;
  dlgHolen.replaceChildren(el('div', { class: 'dlg' },
    el('h2', { id: 'holen-titel' }, eigener ? 'Deinen Plan ersetzen?' : 'Plan übernehmen?'),
    el('p', { class: 'muted small' }, eigener ? 'Du hast schon einen Stundenplan. Übernimmst du diesen, kannst du deinen alten danach jederzeit zurückholen.' : 'Diesen Stundenplan hat dir jemand gegeben. Du kannst danach alles ändern.'),
    platz,
    ios && el('p', { class: 'muted small' }, 'Hast du die App schon auf dem Home-Bildschirm? Dann öffne sie dort und scann den Code unter „Plan vom Freund holen“. Safari und die App speichern getrennt.'),
    el('div', { class: 'dlg-actions' }, el('span', { class: 'spacer' }),
      el('button', { type: 'button', class: 'btn', onclick: () => dlgHolen.close() }, eigener ? 'Meinen behalten' : 'Abbrechen'),
      el('button', { type: 'button', class: 'btn primary', onclick: () => ptUebernehmen(snap, farbe) }, eigener ? 'Ersetzen' : 'Übernehmen'))));
  dlgHolen.showModal(); dlgHolen.focus();
}
const ptJetzt = () => ({ timetable: state.timetable, periods: state.periods, dayTimes: state.dayTimes, days: state.settings.days, ab: abSettings(), at: Date.now() });
function ptSetzen(p) {
  state.timetable = p.timetable; state.periods = p.periods; state.dayTimes = p.dayTimes || {}; state.settings.days = p.days; state.settings.ab = p.ab || { enabled: false, refMonday: null, refWeek: 'A' };
  ttWeek = null; ttTag = null;
}
function ptUebernehmen(snap, farbe) {
  const eigener = hasOwnPlan(), davor = state.planBackup, jetzt = planCopy(ptJetzt()), neu = Object.keys(farbe).filter((n) => !state.subjects[n]);
  if (eigener) state.planBackup = planCopy(ptJetzt());
  Object.entries(farbe).forEach(([n, color]) => { if (!state.subjects[n]) state.subjects[n] = { color }; });
  ptSetzen(planCopy(snap));
  if (!eigener) ttEinladen.neu = true;
  save(); dlgHolen.close(); showView('timetable');
  if (eigener) undoToast('Plan übernommen', () => {
    neu.forEach((n) => delete state.subjects[n]); ptSetzen(jetzt); if (davor) state.planBackup = davor; else delete state.planBackup;
    save(); render();
  }); else toast('Plan übernommen');
}
// Tauscht den jetzigen und den vorigen Plan. So geht auch beim Zurückholen nichts verloren
function ptTauschen() {
  const alt = state.planBackup;
  if (!alt || !confirm('Deinen vorigen Stundenplan zurückholen? Den jetzigen merkt sich die App.')) return;
  state.planBackup = planCopy(ptJetzt()); ptSetzen(planCopy(alt));
  save(); render(); toast('Dein voriger Plan ist wieder da');
}

/* ---------- In der App scannen (nötig auf dem iPhone, dort speichern Safari und die App getrennt) ---------- */
let ptKamera = null;
const ptAus = () => { ptKamera?.getTracks().forEach((t) => t.stop()); ptKamera = null; };
dlgSucher.addEventListener('close', ptAus);
document.addEventListener('visibilitychange', () => { if (document.hidden && dlgSucher.open) dlgSucher.close(); });
function ptSuche(canvas) {
  const { width: w, height: h } = canvas, fund = w && h && jsQR(canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' });
  return fund ? fund.data : null;
}
async function planScannen() {
  const hinweis = el('p', { class: 'sc-hint', role: 'status' }, 'Halte die Kamera auf den Code deines Freundes.'), video = el('video', { playsinline: true, muted: true, 'aria-label': 'Kamerabild' });
  const datei = el('input', { type: 'file', accept: 'image/*', hidden: true }), rahmen = el('div', { class: 'pt-sucher' }, video);
  video.muted = true;
  const fund = (text) => {
    const m = /#plan\/([\w.%-]+)$/.exec(text || '');
    if (!m || !ptLesen(m[1])) { hinweis.textContent = m ? 'Der Code ist nicht vollständig. Versuch es nochmal.' : 'Das ist kein Stundenplan-Code von NextClassmate.'; return false; }
    dlgSucher.close(); buzz(20); planHolen(m[1]); return true;
  };
  datei.addEventListener('change', async () => {
    if (!datei.files[0]) return;
    try { await bereit; const text = ptSuche(await scanLoad(datei.files[0])); if (text) fund(text); else hinweis.textContent = 'Auf dem Bild ist kein Code zu erkennen.'; } catch (e) { hinweis.textContent = 'Das Bild lässt sich nicht öffnen.'; }
    datei.value = '';
  });
  dlgSucher.replaceChildren(
    el('header', { class: 'sc-top' }, el('button', { type: 'button', class: 'sc-x', 'aria-label': 'Schließen', onclick: () => dlgSucher.close() }, uiIcon('x')), el('b', {}, 'Plan vom Freund holen')),
    el('div', { class: 'sc-body' }, rahmen, hinweis),
    el('footer', { class: 'sc-foot' }, datei, el('button', { type: 'button', class: 'btn', onclick: () => datei.click() }, uiIcon('image'), ' Bild auswählen'), el('p', { class: 'muted small' }, 'Das Kamerabild bleibt auf deinem Gerät und wird nicht gespeichert.')));
  dlgSucher.showModal(); dlgSucher.focus();
  const bereit = window.jsQR ? Promise.resolve() : loadScript('vendor/qr/jsqr.min.js?v=1.4.0');
  try { await bereit; } catch (e) { hinweis.textContent = 'Das hat nicht geklappt. Prüf dein Internet und versuch es nochmal.'; return; }
  let strom;
  try { strom = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 1280 } }, audio: false }); } catch (e) {
    rahmen.hidden = true; hinweis.textContent = e.name === 'NotAllowedError' ? 'Die App darf die Kamera nicht benutzen. Erlaube sie in den Einstellungen deines Browsers oder wähle ein Bild vom Code aus.' : 'Hier geht keine Kamera. Wähle ein Bild vom Code aus.'; return;
  }
  // Inzwischen zugemacht oder neu geöffnet: Kamera sofort wieder aus
  if (!dlgSucher.open || !video.isConnected) { strom.getTracks().forEach((t) => t.stop()); return; }
  ptAus(); ptKamera = strom; video.srcObject = strom; video.play().catch(() => {});
  const c = document.createElement('canvas');
  const schau = () => {
    if (ptKamera !== strom) return;
    if (video.videoWidth) {
      const k = Math.min(1, 900 / Math.max(video.videoWidth, video.videoHeight)); c.width = Math.round(video.videoWidth * k); c.height = Math.round(video.videoHeight * k);
      c.getContext('2d', { willReadFrequently: true }).drawImage(video, 0, 0, c.width, c.height);
      const text = ptSuche(c); if (text && fund(text)) return;
    }
    setTimeout(schau, 150);
  };
  schau();
}
