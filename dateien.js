/* NextClassmate – Ordner: Scans, PDFs, Bilder und Notizen, nur für dich. Jedes Fach hat einen Ordner, eigene kommen dazu, darin geht eine Ebene
   Unterordner. Im Ordner eines Fachs stehen auch seine Karteikarten und Lernzettel, die bleiben aber dort gespeichert, wo sie sind.
   Alles liegt in der Datenbank des Browsers auf diesem Gerät (IndexedDB), nichts wird übertragen und nichts wandert in Abgleich oder Sicherung.
   Jede Datei gehört dem Konto, mit dem sie abgelegt wurde: Meldet sich jemand anderes an, sieht er sie in der App nicht.
   PDFs zeichnet pdf.js (vendor/pdfjs), geladen erst beim ersten PDF. */
'use strict';

const DA_MAX = 50 * 1024 * 1024;
const daIch = () => { const a = getAuth(); return a?.mode === 'account' && a.userId ? a.userId : 'geraet'; };

/* ---------- Speicher: „liste“ für die Übersicht, „inhalt“ für die Dateien selbst, „ordner“ für eigene Ordner ---------- */
let daOffen = null;
function daDb() {
  return (daOffen = daOffen || new Promise((ok, fehler) => {
    const r = indexedDB.open('nextclassmate-dateien', 2); // 2: „ordner“ kam dazu
    r.onupgradeneeded = () => { for (const s of ['liste', 'inhalt', 'ordner']) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, { keyPath: 'id' }); };
    r.onsuccess = () => { r.result.onclose = r.result.onversionchange = () => { r.result.close(); daOffen = null; }; ok(r.result); };
    r.onerror = () => { daOffen = null; fehler(r.error); };
  }));
}
// tun(liste, inhalt, ordner) stellt die Anfragen und gibt auf Wunsch eine davon zurück. Fertig ist es erst, wenn alles sicher gespeichert ist
async function daTun(art, tun) {
  const t = (await daDb()).transaction(['liste', 'inhalt', 'ordner'], art);
  return new Promise((ok, fehler) => {
    const r = tun(t.objectStore('liste'), t.objectStore('inhalt'), t.objectStore('ordner'));
    t.oncomplete = () => ok(r?.result); t.onabort = t.onerror = () => fehler(t.error || new Error('Abgebrochen'));
  });
}
const daId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);
const daAlle = async () => (await daTun('readonly', (l) => l.getAll())).sort((a, b) => b.am - a.am);
const daMappen = () => daTun('readonly', (l, i, o) => o.getAll());
const daInhalt = async (id) => (await daTun('readonly', (l, i) => i.get(id)))?.teile;
const daAendern = (d) => daTun('readwrite', (l) => { l.put(d); });
const daWeg = (ids, mappen = []) => daTun('readwrite', (l, i, o) => { ids.forEach((id) => { l.delete(id); i.delete(id); }); mappen.forEach((id) => o.delete(id)); });
// Alles einer Person an eine andere Kennung geben, zum Beispiel wenn das Konto gelöscht wird
async function daUmziehen(von, an) {
  const [alle, mappen] = (await Promise.all([daAlle(), daMappen()])).map((x) => x.filter((d) => d.wer === von));
  await daTun('readwrite', (l, i, o) => { alle.forEach((d) => l.put({ ...d, wer: an })); mappen.forEach((d) => o.put({ ...d, wer: an })); });
}
async function daNeu(d, teile) {
  const neu = { ...d, id: daId(), wer: daIch(), am: Date.now(), groesse: teile.reduce((n, t) => n + t.byteLength, 0) };
  await daTun('readwrite', (l, i) => { l.put(neu); i.put({ id: neu.id, teile }); });
  navigator.storage?.persist?.().catch(() => {}); // bittet den Browser, die Dateien nicht von selbst aufzuräumen
  return neu;
}
// Für „Alle Daten löschen“ (ohne wer) und das Abmelden auf geteilten Geräten
async function daAllesWeg(wer) { try { const [d, m] = (await Promise.all([daAlle(), daMappen()])).map((l) => l.filter((x) => !wer || x.wer === wer).map((x) => x.id)); await daWeg(d, m); return true; } catch (e) { return false; } }
async function daZahl() { try { const ich = daIch(); return (await daAlle()).filter((d) => d.wer === ich).length; } catch (e) { return 0; } }
const daFehler = (e) => (e?.name === 'QuotaExceededError' ? 'Dein Speicher ist voll. Lösche alte Dateien und versuch es nochmal.' : 'Speichern hat nicht geklappt. Im privaten Modus geht es nicht.');

/* ---------- Ordner ---------- */
// Der Ordner eines Fachs heißt „f:Mathe“ und braucht keinen Eintrag, eigene Ordner haben eine Nummer. '' heißt: ohne Ordner.
// Dateien aus Version 12.48 kennen nur ihr Fach, sie landen dadurch von selbst im richtigen Ordner
const daOrtVon = (d) => d.ort ?? (d.fach ? `f:${d.fach}` : '');
const DA_TAGE = 30, daRest = (d) => Math.max(0, Math.ceil(DA_TAGE - (Date.now() - d.weg) / 864e5));
async function daStand() {
  const wer = daIch(), [alle, mappen] = await Promise.all([daAlle(), daMappen()]), meine = alle.filter((d) => d.wer === wer), eigene = mappen.filter((m) => m.wer === wer);
  const da = meine.filter((d) => !d.weg), orte = new Map(), sort = (a, b) => a.name.localeCompare(b.name, 'de'), fest = new Set(Object.keys(state.subjects || {}));
  gradeSubjects().forEach((f) => fest.add(f)); if (!fest.size) ['Deutsch', 'Mathe', 'Englisch'].forEach((f) => fest.add(f));
  for (const k of [...meine.map(daOrtVon), ...eigene.map((m) => m.eltern)]) if (k?.startsWith('f:')) fest.add(k.slice(2)); // Fach nicht mehr im Plan: Der Ordner bleibt, solange etwas darin liegt
  const oben = [...[...fest].filter(Boolean).map((f) => ({ key: `f:${f}`, name: f, fest: true })), ...eigene.filter((m) => !m.eltern && !m.weg).map((m) => ({ key: m.id, name: m.name, m }))].sort(sort);
  for (const o of oben) {
    orte.set(o.key, o); o.unter = eigene.filter((m) => m.eltern === o.key && !m.weg).map((m) => ({ key: m.id, name: m.name, m, eltern: o, unter: [] })).sort(sort);
    o.unter.forEach((u) => orte.set(u.key, u));
  }
  const in_ = (key) => da.filter((d) => (orte.has(daOrtVon(d)) ? daOrtVon(d) : '') === key);
  return { da, oben, orte, eigene, in: in_, zahl: (o) => [o, ...o.unter].reduce((n, x) => n + in_(x.key).length, 0), korb: meine.filter((d) => d.weg).sort((a, b) => b.weg - a.weg), ohne: wer === 'geraet' ? [] : alle.filter((d) => d.wer === 'geraet' && !d.weg) };
}
const daVollName = (o) => (o.eltern ? `${o.eltern.name} / ${o.name}` : o.name);
// Das Fach, das laut Stundenplan gerade läuft
function daJetzt() { try { const s = hasOwnPlan() && dayStatus(new Date()); return s && s.art === 'stunde' ? `f:${s.v}` : ''; } catch (e) { return ''; } }
// Nach 30 Tagen im Papierkorb ist Schluss, danach verschwinden auch gelöschte Ordner, in denen nichts mehr liegt
async function daAufraeumen() {
  const [alle, mappen] = await Promise.all([daAlle(), daMappen()]), alt = alle.filter((d) => d.weg && daRest(d) === 0).map((d) => d.id), voll = new Set(alle.filter((d) => !alt.includes(d.id)).map(daOrtVon));
  mappen.forEach((m) => { if (voll.has(m.id) && m.eltern) voll.add(m.eltern); });
  const leer = mappen.filter((m) => m.weg && !voll.has(m.id)).map((m) => m.id);
  if (alt.length || leer.length) await daWeg(alt, leer);
}
setTimeout(() => { if (window.indexedDB) daAufraeumen().catch(() => {}); }, 6000);
async function daZurueckholen(d) {
  const mappen = await daMappen(), m = mappen.find((x) => x.id === daOrtVon(d)), dazu = [m, m && mappen.find((x) => x.id === m.eltern)].filter((x) => x?.weg), { weg, ...rest } = d;
  await daTun('readwrite', (l, i, o) => { l.put(rest); dazu.forEach(({ weg: w, ...x }) => o.put(x)); });
}
async function daOrdnerWeg(o, S) {
  const keys = [o, ...o.unter].map((x) => x.key), drin = S.da.filter((d) => keys.includes(daOrtVon(d)));
  if (drin.length && !confirm(`„${o.name}“ löschen? ${drin.length === 1 ? 'Eine Datei darin kommt' : `${drin.length} Dateien darin kommen`} in den Papierkorb und ${drin.length === 1 ? 'lässt' : 'lassen'} sich ${DA_TAGE} Tage lang zurückholen.`)) return;
  const weg = Date.now();
  try {
    await daTun('readwrite', (l, i, s) => { drin.forEach((d) => l.put({ ...d, weg })); [o, ...o.unter].forEach((x) => s.put({ ...x.m, weg })); });
    await daAufraeumen(); toast('Ordner gelöscht'); daAuf(o.eltern?.key || '');
  } catch (e) { toast('Löschen hat nicht geklappt'); }
}
// Neuer Ordner (eltern: Schlüssel oder '') oder, mit alt, ein anderer Name
function daOrdnerName(S, eltern, alt) {
  const feld = el('input', { type: 'text', value: alt?.name || '', maxlength: 40, autocomplete: 'off', required: true, placeholder: eltern ? 'Zum Beispiel Bruchrechnung' : 'Zum Beispiel Referate' });
  const fenster = npDialog(alt ? 'Ordner umbenennen' : eltern ? 'Neuer Unterordner' : 'Neuer Ordner', 'da-aendern', el('form', { class: 'np-in', onsubmit: async (e) => {
    e.preventDefault(); const name = feld.value.trim(); if (!name) return;
    if ((eltern ? S.orte.get(eltern).unter : S.oben).some((o) => o.key !== alt?.id && o.name.toLowerCase() === name.toLowerCase())) { toast('Diesen Ordner gibt es schon'); return; }
    const m = alt ? { ...alt, name } : { id: daId(), wer: daIch(), eltern, name };
    try { await daTun('readwrite', (l, i, o) => { o.put(m); }); fenster.close(); daAuf(m.id); } catch (x) { toast(daFehler(x)); }
  } }, el('label', { class: 'np-feld' }, el('span', {}, 'Name'), feld), el('button', { class: 'btn primary' }, alt ? 'Speichern' : 'Anlegen')));
  feld.focus();
}

/* ---------- Kleine Helfer ---------- */
const daGroesse = (n) => (n < 1e6 ? `${Math.max(1, Math.round(n / 1e3))} KB` : `${(n / 1e6).toFixed(1).replace('.', ',')} MB`);
function daMini(c) {
  const k = 220 / Math.max(c.width, c.height), m = document.createElement('canvas'); m.width = Math.max(1, Math.round(c.width * k)); m.height = Math.max(1, Math.round(c.height * k));
  const x = m.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, m.width, m.height); return m.toDataURL('image/jpeg', 0.75);
}
function daFelder(S, { name, ort, hinweis }) {
  const n = el('input', { type: 'text', value: name, maxlength: 80, autocomplete: 'off' });
  const s = el('select', {}, el('option', { value: '' }, 'Ohne Ordner'), S.oben.flatMap((o) => [o, ...o.unter]).map((o) => el('option', { value: o.key, selected: o.key === ort }, daVollName(o))));
  return { knoten: el('div', { class: 'da-felder' }, el('label', { class: 'np-feld' }, el('span', {}, 'Name'), n), el('label', { class: 'np-feld' }, el('span', {}, 'Ordner'), s, hinweis && el('small', { class: 'muted' }, hinweis))), werte: () => ({ name: n.value.trim() || name, ort: s.value }) };
}
let daPdfjs = null;
function daPdfLaden() {
  return (daPdfjs = daPdfjs || import('./vendor/pdfjs/pdf.min.mjs').then((m) => { m.GlobalWorkerOptions.workerSrc = new URL('vendor/pdfjs/pdf.worker.min.mjs', location.href).href; return m; }).catch((e) => { daPdfjs = null; throw e; }));
}
// pdf.js behält die Daten für sich, deshalb bekommt es eine Kopie
const daPdfAuf = async (teil) => (await daPdfLaden()).getDocument({ data: new Uint8Array(teil.slice(0)), wasmUrl: new URL('vendor/pdfjs/wasm/', location.href).href });
async function daPdfSeite(pdf, nr, breite) {
  const s = await pdf.getPage(nr), v = s.getViewport({ scale: 1 }), c = document.createElement('canvas'), k = Math.min(breite / v.width, Math.sqrt(8e6 / (v.width * v.height))), v2 = s.getViewport({ scale: k });
  c.width = Math.round(v2.width); c.height = Math.round(v2.height); await s.render({ canvas: c, viewport: v2 }).promise; return c;
}

/* ---------- Hinzufügen ---------- */
async function daHinzu(files, ort) {
  let ok = 0, gross = 0, fehler = '';
  for (const f of files) {
    if (f.size > DA_MAX) { gross++; continue; }
    const art = f.type === 'application/pdf' || /\.pdf$/i.test(f.name) ? 'pdf' : f.type.startsWith('image/') ? 'bild' : 'datei', punkt = f.name.lastIndexOf('.');
    try {
      let mini = null; if (art === 'bild') try { mini = daMini(await scanLoad(f)); } catch (e) { /* Format ohne Vorschau */ }
      const d = await daNeu({ name: (punkt > 0 ? f.name.slice(0, punkt) : f.name).slice(0, 80), endung: punkt > 0 ? f.name.slice(punkt) : '', ort, art, mime: f.type || 'application/octet-stream', mini }, [await f.arrayBuffer()]);
      ok++; if (art === 'pdf') daPdfVorschau(d);
    } catch (e) { fehler = daFehler(e); }
  }
  toast(fehler || (gross ? `${gross === 1 ? 'Eine Datei ist' : `${gross} Dateien sind`} zu groß. Es gehen höchstens 50 MB.` : ok === 1 ? 'Datei hinzugefügt' : `${ok} Dateien hinzugefügt`));
  renderDateien();
}
// Erste Seite und Seitenzahl nachtragen. Ohne Internet beim ersten Mal bleibt es beim Symbol
async function daPdfVorschau(d) {
  let l; try {
    l = await daPdfAuf((await daInhalt(d.id))[0]); const pdf = await l.promise, mini = daMini(await daPdfSeite(pdf, 1, 440));
    const jetzt = (await daAlle()).find((x) => x.id === d.id); // vielleicht inzwischen umbenannt oder gelöscht
    if (jetzt) { await daAendern({ ...jetzt, mini, seiten: pdf.numPages }); if (currentView === 'dateien') renderDateien(); }
  } catch (e) { /* geschützt, beschädigt oder offline */ } finally { l?.destroy(); }
}

/* ---------- Seite: Übersicht, ein Ordner oder der Papierkorb ---------- */
let daWo = '', daZiel = false, daLauf = 0, daName = '';
function daAuf(key = '') { daWo = key; daZiel = true; showView('dateien'); }
const daHash = () => (daWo ? `dateien/${encodeURIComponent(daWo)}` : 'dateien');
// Aus einem anderen Bereich kommt man immer in die Übersicht, außer ein Link nennt den Ordner
{ const o = showView; showView = function (name, ...a) { if (name === 'dateien' && !daZiel && currentView !== 'dateien') daWo = ''; daZiel = false; return o.call(this, name, ...a); }; }
let daEltern = '';
const daZurueck = () => daAuf(daWo === 'papierkorb' ? '' : daEltern);

const daAnzahl = (n) => (n === 1 ? '1 Datei' : n ? `${n} Dateien` : 'Leer');
const daSymbol = (o) => { const i = subjectIcon(o.name); return i === 'book' && !o.fest ? 'folder' : i; };
const daKachel = (o, n) => el('button', { type: 'button', class: 'da-kachel', onclick: () => daAuf(o.key) }, el('span', { class: 'da-mappe', 'aria-hidden': 'true' }, uiIcon(daSymbol(o))), el('b', { class: 'keep-emo' }, o.name), el('small', {}, daAnzahl(n)));
const daZeile = (d, auf) => el('button', { type: 'button', class: 'ui-row da-zeile', onclick: auf || (() => daZeigen(d)) },
  el('span', { class: 'da-mini', 'aria-hidden': 'true' }, d.mini ? el('img', { src: d.mini, alt: '' }) : uiIcon(d.art === 'notiz' ? 'sticky-note' : 'file-text')),
  el('span', { class: 'ui-row-t' }, el('b', { class: 'keep-emo' }, d.name), el('small', { class: 'da-klein' }, d.weg ? `Noch ${daRest(d)} ${daRest(d) === 1 ? 'Tag' : 'Tage'}` : [new Date(d.am).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' }), d.seiten > 1 && `${d.seiten} Seiten`, d.art === 'notiz' ? d.kurz : daGroesse(d.groesse)].filter(Boolean).join(' · '))), uiIcon('chevron-right', 'ui-chev'));

function daHinzuWahl(S, hier) {
  const ort = hier?.key || '', wahl = el('input', { type: 'file', multiple: true, hidden: true, onchange: (e) => { const f = [...e.target.files]; fenster.close(); if (f.length) daHinzu(f, ort); } });
  const zeile = (icon, titel, text, tun) => lnZeile(icon, titel, text, () => { fenster.close(); tun(); });
  const fenster = npDialog('Hinzufügen', 'da-aendern', el('div', { class: 'da-wahl' }, wahl,
    lnZeile('file-text', 'Datei oder Bild', 'PDF, Foto oder andere Datei', () => wahl.click()),
    zeile('sticky-note', 'Notiz', 'Selbst etwas aufschreiben', () => daNotizNeu(ort)),
    !hier?.eltern && zeile('folder', hier ? 'Unterordner' : 'Ordner', hier ? `Kommt in „${hier.name}“` : 'Mit eigenem Namen', () => daOrdnerName(S, ort))));
}
async function daNotizNeu(ort) {
  try { daZeigen(await daNeu({ name: `Notiz ${daTag()}`, ort, art: 'notiz', endung: '.txt', mime: 'text/plain', kurz: '' }, [new ArrayBuffer(0)])); } catch (e) { toast(daFehler(e)); }
}
const daTag = () => `${todayIso().slice(8)}.${todayIso().slice(5, 7)}.`;

// Karteikarten und Lernzettel zu einem Ordner, der wie ein Fach heißt
function daZumFach(o) {
  const f = fachOf(o.name), stapel = state.decks.filter((d) => !d.pack && d.subject && (d.subject === o.name || (f && fachOf(d.subject) === f)));
  const w = wData(), zettel = f && wk.index ? [...new Set([...w.merk, ...w.zuletzt])].map(wFind).filter((a) => a?.f === f).slice(0, 4) : [];
  if (f && !wk.index && !wk.fail) wIndex().then(() => { if (currentView === 'dateien') renderDateien(); }).catch(() => {});
  return [
    ...(stapel.length ? lnGruppe('Karteikarten', stapel.map((d) => lnZeile('layers', d.name, d.cards.length === 1 ? '1 Karte' : `${d.cards.length} Karten`, () => { openDeckId = d.id; showView('cards'); }))) : []),
    ...(f ? lnGruppe('Lernzettel', [...zettel.map((a) => lnZeile('book-open', a.t, a.k, () => wissenOpen(a.f, a.i))), lnZeile('library', `Alle Themen in ${wName(f)}`, '', () => wissenOpen(f))]) : []),
  ];
}

async function renderDateien() {
  const ich = ++daLauf, box = $('#dateien-main'), kopf = () => { $('#view-title').textContent = daWo === 'papierkorb' ? 'Papierkorb' : daWo ? daName : 'Ordner'; $('#top-back').hidden = !daWo; $('#view-dateien .ordner-tabs').hidden = !!daWo; };
  if (daWo.startsWith('f:')) daName = daWo.slice(2); kopf();
  let S; try { S = await daStand(); } catch (e) { S = null; }
  if (ich !== daLauf || currentView !== 'dateien') return;
  if (!S) { box.replaceChildren(leerStand('folder', 'Hier geht das gerade nicht', 'Dein Browser lässt keine Dateien speichern. Im privaten Modus ist das normal.')); return; }
  if (daWo === 'papierkorb') { kopf(); daKorb(box, S); return; }
  const o = S.orte.get(daWo); if (daWo && !o) { daAuf(''); return; }
  daEltern = o?.eltern?.key || ''; daName = o?.name || ''; kopf();
  const drin = S.in(daWo), neu = el('div', { class: 'da-knoepfe' }, el('button', { type: 'button', class: 'btn primary', onclick: blattScannen }, uiIcon('camera'), ' Blatt scannen'), el('button', { type: 'button', class: 'btn', onclick: () => daHinzuWahl(S, o) }, uiIcon('plus'), ' Hinzufügen'));
  const liste = drin.length > 0 && el('div', { class: 'ui-group' }, drin.map((d) => daZeile(d)));
  if (o) {
    box.replaceChildren(...[neu,
      o.unter.length > 0 && el('div', { class: 'da-ordner' }, o.unter.map((u) => daKachel(u, S.zahl(u)))),
      liste || (!o.unter.length && leerStand('folder', 'Noch leer', 'Scanne ein Blatt oder füge eine Datei oder Notiz hinzu.')),
      ...(o.eltern ? [] : daZumFach(o)),
      o.m && el('div', { class: 'da-fuss' }, el('button', { type: 'button', class: 'nc-link', onclick: () => daOrdnerName(S, o.eltern?.key || '', o.m) }, 'Ordner umbenennen'), el('button', { type: 'button', class: 'nc-link', onclick: () => daOrdnerWeg(o, S) }, 'Ordner löschen')),
    ].flat().filter(Boolean));
    return;
  }
  box.replaceChildren(...[neu,
    S.ohne.length > 0 && el('div', { class: 'card papier da-ohne' }, el('p', {}, `${S.ohne.length === 1 ? 'Eine Datei wurde' : `${S.ohne.length} Dateien wurden`} auf diesem Gerät ohne Konto abgelegt. ${S.ohne.length === 1 ? 'Ist das deine' : 'Sind das deine'}?`), el('button', { type: 'button', class: 'btn small-btn', onclick: async () => { try { await daUmziehen('geraet', daIch()); } catch (e) { toast(daFehler(e)); } renderDateien(); } }, 'Zu meinen Ordnern')),
    el('div', { class: 'da-ordner' }, S.oben.map((x) => daKachel(x, S.zahl(x)))),
    ...(liste ? [el('h2', { class: 'ui-label' }, 'Ohne Ordner'), liste] : []),
    S.korb.length > 0 && el('div', { class: 'ui-group' }, lnZeile('trash-2', 'Papierkorb', '', () => daAuf('papierkorb'), String(S.korb.length))),
    el('p', { class: 'muted small da-hinweis' }, 'Nur für dich: Dateien und Notizen bleiben auf diesem Gerät und werden nicht hochgeladen. Sie sind deshalb auch nicht in deinem Konto und nicht in der Sicherung. Wichtiges speicherst du zusätzlich woanders.'),
  ].filter(Boolean));
}
function daKorb(box, S) {
  const wahl = (d) => {
    const tun = (f, text) => async () => { try { await f(); fenster.close(); toast(text); } catch (e) { toast('Das hat nicht geklappt. Versuch es nochmal.'); } renderDateien(); };
    const fenster = npDialog(d.name, 'da-aendern', el('div', { class: 'np-in' }, el('p', { class: 'muted' }, `Wird in ${daRest(d)} ${daRest(d) === 1 ? 'Tag' : 'Tagen'} endgültig gelöscht.`), el('button', { type: 'button', class: 'btn primary', onclick: tun(() => daZurueckholen(d), 'Wieder da') }, 'Zurückholen'), el('button', { type: 'button', class: 'btn danger', onclick: tun(async () => { await daWeg([d.id]); await daAufraeumen(); }, 'Endgültig gelöscht') }, 'Endgültig löschen')));
  };
  if (!S.korb.length) { box.replaceChildren(leerStand('trash-2', 'Der Papierkorb ist leer', `Was du löschst, bleibt hier noch ${DA_TAGE} Tage.`)); return; }
  box.replaceChildren(el('div', { class: 'ui-group' }, S.korb.map((d) => daZeile(d, () => wahl(d)))),
    el('div', { class: 'da-fuss' }, el('button', { type: 'button', class: 'nc-link', onclick: async () => { if (!confirm(`Alles im Papierkorb endgültig löschen? Das sind ${daAnzahl(S.korb.length)}.`)) return; try { await daWeg(S.korb.map((d) => d.id)); await daAufraeumen(); } catch (e) { toast('Löschen hat nicht geklappt'); } renderDateien(); } }, 'Papierkorb leeren')));
}

/* ---------- Eine Datei ansehen ---------- */
async function daZeigen(d) {
  const dlg = el('dialog', { class: 'da-voll', tabindex: '-1', 'aria-label': d.name }), titel = el('b', { class: 'keep-emo' }, d.name), blatt = el('div', { class: 'da-blatt' }, el('p', { class: 'sc-status', role: 'status' }, 'Wird geöffnet …')), adressen = [];
  let datei = null, lader = null, zu = false;
  const adresse = (b) => { const u = URL.createObjectURL(b); adressen.push(u); return u; };
  // Auf iPhone und iPad führt der einzige Weg zu „In Dateien sichern“ und GoodNotes über das Menü des Geräts, ein Download würde dort die App verlassen
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const laden = () => { const a = el('a', { href: URL.createObjectURL(datei), download: datei.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
  // Die Datei liegt schon bereit, bevor jemand tippt: Safari öffnet das Menü nur direkt nach dem Tippen
  const sichern = el('button', { type: 'button', class: 'btn', disabled: true, onclick: async () => {
    if (!ios || !navigator.canShare?.({ files: [datei] })) { laden(); return; }
    try { await navigator.share({ files: [datei] }); } catch (e) { if (e.name !== 'AbortError') laden(); }
  } }, uiIcon('download'), ' Auf dem Gerät speichern');
  const aendern = async () => {
    let S; try { S = await daStand(); } catch (e) { return; }
    const f = daFelder(S, { name: d.name, ort: daOrtVon(d) }), fenster = npDialog('Datei ändern', 'da-aendern', el('form', { class: 'np-in', onsubmit: async (e) => {
      e.preventDefault(); const neu = { ...d, ...f.werte() };
      try { await daAendern(neu); d = neu; titel.textContent = d.name; dlg.setAttribute('aria-label', d.name); bereit(); fenster.close(); renderDateien(); } catch (x) { toast(daFehler(x)); }
    } }, f.knoten, el('button', { class: 'btn primary' }, 'Speichern')));
  };
  const loeschen = async () => {
    try { await notizFertig?.(); d = { ...d, weg: Date.now() }; await daAendern(d); dlg.close(); toast('Im Papierkorb'); renderDateien(); } catch (e) { toast('Löschen hat nicht geklappt'); }
  };
  let teile = null, notizFertig = null;
  const bereit = () => {
    if (!teile) return; const name = d.name.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').trim() || 'Datei';
    datei = d.art === 'scan' ? new File([blPdf(teile.map((jpeg, i) => ({ jpeg, w: d.masse[i][0], h: d.masse[i][1] })), d.name)], `${name}.pdf`, { type: 'application/pdf' }) : new File(teile, name + (d.endung || ''), { type: d.mime });
    sichern.disabled = false;
  };
  dlg.append(el('header', { class: 'sc-top' }, el('button', { type: 'button', class: 'sc-x', 'aria-label': 'Schließen', onclick: () => dlg.close() }, uiIcon('x')), titel,
    el('button', { type: 'button', class: 'sc-x', 'aria-label': 'Name und Ordner ändern', onclick: aendern }, uiIcon('pencil')), el('button', { type: 'button', class: 'sc-x', 'aria-label': 'Löschen', onclick: loeschen }, uiIcon('trash-2'))),
    blatt, el('footer', { class: 'sc-foot' }, sichern, ['scan', 'pdf'].includes(d.art) && el('p', { class: 'muted small' }, 'Fremde Arbeitsblätter und Buchseiten sind nur für dich, nicht zum Weitergeben.')));
  dlg.addEventListener('close', () => { zu = true; adressen.forEach((u) => URL.revokeObjectURL(u)); lader?.destroy(); dlg.remove(); });
  document.body.append(dlg); dlg.showModal(); dlg.focus();
  const nichts = (t) => blatt.replaceChildren(leerStand('file-text', 'Keine Vorschau', t));
  try { teile = await daInhalt(d.id); if (!teile) throw new Error('Inhalt fehlt'); bereit(); } catch (e) { teile = null; if (!zu) nichts('Diese Datei lässt sich nicht mehr öffnen.'); return; }
  if (zu) return;
  if (d.art === 'notiz') {
    const feld = el('textarea', { class: 'da-notiz', maxlength: 50000, placeholder: 'Schreib los …', 'aria-label': 'Notiz' }); feld.value = new TextDecoder().decode(teile[0]);
    let uhr = 0, alt = feld.value, kette = Promise.resolve();
    // Speichert von selbst: kurz nach dem Tippen, beim Schließen und wenn die App in den Hintergrund geht
    notizFertig = () => {
      clearTimeout(uhr); const text = feld.value; if (text === alt) return kette; alt = text;
      const b = new TextEncoder().encode(text).buffer; d = { ...d, am: Date.now(), groesse: b.byteLength, kurz: text.trim().split('\n')[0].slice(0, 60) }; teile = [b]; bereit(); const neu = d;
      return (kette = kette.catch(() => {}).then(() => daTun('readwrite', (l, i) => { l.put(neu); i.put({ id: neu.id, teile: [b] }); })).catch((e) => { alt = null; toast(daFehler(e)); }));
    };
    const weg = () => { if (document.hidden) notizFertig(); };
    feld.addEventListener('input', () => { clearTimeout(uhr); uhr = setTimeout(notizFertig, 600); }); document.addEventListener('visibilitychange', weg);
    dlg.addEventListener('close', async () => { document.removeEventListener('visibilitychange', weg); if (d.weg) return; await notizFertig(); if (!feld.value.trim()) await daWeg([d.id]).catch(() => {}); renderDateien(); });
    blatt.replaceChildren(feld); if (!feld.value) feld.focus();
  } else if (d.art === 'scan') blatt.replaceChildren(...teile.map((t, i) => el('img', { src: adresse(new Blob([t], { type: 'image/jpeg' })), alt: `Seite ${i + 1}`, width: d.masse[i][0], height: d.masse[i][1] })));
  else if (d.art === 'bild') blatt.replaceChildren(el('img', { src: adresse(new Blob(teile, { type: d.mime })), alt: d.name, onerror: () => nichts('Dieses Bildformat kann dein Browser nicht zeigen. Über „Auf dem Gerät speichern“ öffnest du es in einer anderen App.') }));
  else if (d.art === 'pdf') {
    try {
      lader = await daPdfAuf(teile[0]); if (zu) { lader.destroy(); return; }
      const pdf = await lader.promise, v = (await pdf.getPage(1)).getViewport({ scale: 1 });
      // Gezeichnet wird nur, was in der Nähe ist. Weit entfernte Seiten geben ihren Speicher wieder frei
      const auge = new IntersectionObserver((l) => l.forEach(async ({ target: s, isIntersecting }) => {
        s.nah = isIntersecting;
        if (!isIntersecting) { const c = $('canvas', s); if (c) { c.width = c.height = 0; c.remove(); } return; }
        if (s.malt || $('canvas', s)) return; s.malt = true;
        try { const c = await daPdfSeite(pdf, +s.dataset.nr, s.clientWidth * Math.min(2.5, devicePixelRatio || 1)); s.style.aspectRatio = `${c.width}/${c.height}`; if (s.nah && !zu) s.replaceChildren(c); } catch (e) { /* Fenster zu oder Seite beschädigt */ } finally { s.malt = false; }
      }), { root: blatt, rootMargin: '120% 0px' });
      blatt.replaceChildren(...Array.from({ length: pdf.numPages }, (_, i) => el('div', { class: 'da-pdf', role: 'img', 'aria-label': `Seite ${i + 1}`, 'data-nr': i + 1, style: `aspect-ratio:${v.width}/${v.height}` })));
      $$('.da-pdf', blatt).forEach((s) => auge.observe(s));
      if (!d.mini) daPdfVorschau(d);
    } catch (e) { if (!zu) nichts(e?.name === 'PasswordException' ? 'Dieses PDF ist mit einem Passwort geschützt. Öffne es über „Auf dem Gerät speichern“ in einer anderen App.' : navigator.onLine === false ? 'Beim ersten PDF brauchst du kurz Internet. Deine Datei ist trotzdem da.' : 'Dieses PDF lässt sich hier nicht zeigen. Öffne es über „Auf dem Gerät speichern“ in einer anderen App.'); }
  } else nichts('Vorschauen gibt es für PDFs und Bilder. Über „Auf dem Gerät speichern“ öffnest du die Datei in einer anderen App.');
}
