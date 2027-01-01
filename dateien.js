/* NextClassmate – Ordner: Scans, PDFs, Bilder und Notizen, nur für dich. Jedes Fach aus dem Stundenplan hat einen Ordner, eigene kommen dazu, darin geht eine Ebene
   Unterordner. Im Ordner eines Fachs stehen auch seine Karteikarten und Lernzettel, die bleiben aber dort gespeichert, wo sie sind.
   Themen aus dem Lernstoff liegen als Verweis im Ordner (art „thema“, ziel „mathe/pythagoras“).
   Alles liegt in der Datenbank des Browsers auf diesem Gerät (IndexedDB), nichts wird übertragen und nichts wandert in Abgleich oder Sicherung.
   Jede Datei gehört dem Konto, mit dem sie abgelegt wurde: Meldet sich jemand anderes an, sieht er sie in der App nicht.
   Seiten zum Schreiben (art „heft“) kommen aus schreibseiten.js.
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
// Ein gelöschter Fachordner bekommt einen Eintrag mit fach und aus (Zeitpunkt), das Fach selbst bleibt in Plan und Noten unberührt
const DA_TAGE = 30, daRest = (d) => Math.max(0, Math.ceil(DA_TAGE - (Date.now() - d.weg) / 864e5));
const daPlanFaecher = () => [...new Set(Object.values(state.timetable || {}).map((c) => c?.subject).filter(Boolean))];
async function daStand() {
  const wer = daIch(), [alle, mappen] = await Promise.all([daAlle(), daMappen()]), meine = alle.filter((d) => d.wer === wer), mir = mappen.filter((m) => m.wer === wer), eigene = mir.filter((m) => !m.fach), aus = mir.filter((m) => m.fach);
  const da = meine.filter((d) => !d.weg), orte = new Map(), sort = (a, b) => a.name.localeCompare(b.name, 'de'), fest = new Set();
  for (const k of [...da.map(daOrtVon), ...eigene.filter((m) => !m.weg).map((m) => m.eltern)]) if (k?.startsWith('f:')) fest.add(k.slice(2)); // Fach nicht im Stundenplan: Der Ordner bleibt, solange etwas darin liegt
  daPlanFaecher().forEach((f) => { if (![...fest].some((x) => x.toLowerCase() === f.toLowerCase())) fest.add(f); });
  aus.forEach((m) => fest.delete(m.name));
  const oben = [...[...fest].filter(Boolean).map((f) => ({ key: `f:${f}`, name: f, fest: true })), ...eigene.filter((m) => !m.eltern && !m.weg).map((m) => ({ key: m.id, name: m.name, m }))].sort(sort);
  for (const o of oben) {
    orte.set(o.key, o); o.unter = eigene.filter((m) => m.eltern === o.key && !m.weg).map((m) => ({ key: m.id, name: m.name, m, eltern: o, unter: [] })).sort(sort);
    o.unter.forEach((u) => orte.set(u.key, u));
  }
  const in_ = (key) => da.filter((d) => (orte.has(daOrtVon(d)) ? daOrtVon(d) : '') === key);
  // Gelöschte Ordner im Papierkorb. Ein Unterordner, der mit seinem Ordner gelöscht wurde, steht nicht extra da
  const wegMit = (m) => { const z = m.weg || m.aus, k = [m.fach || m.id, ...eigene.filter((u) => u.eltern === (m.fach || m.id) && u.weg === z).map((u) => u.id)]; return { m, weg: z, unter: eigene.filter((u) => k.includes(u.id) && u !== m), drin: meine.filter((d) => d.weg === z && k.includes(daOrtVon(d))) }; };
  const korbOrdner = [...eigene.filter((m) => m.weg && !mir.some((x) => (x.fach || x.id) === m.eltern && (x.weg || x.aus) === m.weg)), ...aus.filter((m) => daRest({ weg: m.aus }) > 0)].map(wegMit).sort((a, b) => b.weg - a.weg);
  return { da, oben, orte, eigene, aus, korbOrdner, in: in_, alles: (o) => [o, ...o.unter].flatMap((x) => in_(x.key)), korb: meine.filter((d) => d.weg).sort((a, b) => b.weg - a.weg), ohne: wer === 'geraet' ? [] : alle.filter((d) => d.wer === 'geraet' && !d.weg) };
}
const daVollName = (o) => (o.eltern ? `${o.eltern.name} / ${o.name}` : o.name);
// Das Fach, das laut Stundenplan gerade läuft
function daJetzt() { try { const s = hasOwnPlan() && dayStatus(new Date()); return s && s.art === 'stunde' ? `f:${s.v}` : ''; } catch (e) { return ''; } }
// Nach 30 Tagen im Papierkorb ist Schluss, danach verschwinden auch gelöschte Ordner, in denen nichts mehr liegt
async function daAufraeumen() {
  const [alle, mappen] = await Promise.all([daAlle(), daMappen()]), alt = alle.filter((d) => d.weg && daRest(d) === 0).map((d) => d.id), voll = new Set(alle.filter((d) => !alt.includes(d.id)).map(daOrtVon));
  mappen.forEach((m) => { if (voll.has(m.id) && m.eltern) voll.add(m.eltern); });
  const leer = mappen.filter((m) => m.weg && daRest(m) === 0 && !voll.has(m.id)).map((m) => m.id);
  if (alt.length || leer.length) await daWeg(alt, leer);
}
setTimeout(() => { if (window.indexedDB) daAufraeumen().catch(() => {}); }, 6000);
async function daZurueckholen(d) {
  const { weg, ...rest } = d, her = daHer(await daMappen(), daOrtVon(d)); await daTun('readwrite', (l, i, o) => { l.put(rest); her(o); });
}
// Macht den Weg zu einem Ordner wieder sichtbar: ihn selbst und den Ordner darüber
function daHer(mappen, key) {
  const wer = daIch(), finde = (k) => mappen.find((x) => x.wer === wer && (x.fach || x.id) === k), m = finde(key), dazu = [m, m?.eltern && finde(m.eltern)].filter(Boolean);
  return (o) => dazu.forEach((x) => { if (x.fach) o.delete(x.id); else if (x.weg) { const { weg, ...rest } = x; o.put(rest); } });
}
// Einen gelöschten Ordner zurückholen, mit allem, was zusammen mit ihm gelöscht wurde
async function daOrdnerZurueck({ m, unter, drin }) {
  const her = daHer(await daMappen(), m.fach || m.id), ohne = ({ weg, ...x }) => x;
  // Ein leerer Fachordner, dessen Fach nicht mehr im Stundenplan steht, kommt als eigener Ordner zurück
  const neu = m.fach && !drin.length && !unter.length && !daPlanFaecher().includes(m.name) && { id: daId(), wer: daIch(), eltern: '', name: m.name };
  await daTun('readwrite', (l, i, o) => { drin.forEach((d) => l.put(ohne(d))); unter.forEach((u) => o.put(ohne(u))); her(o); if (neu) o.put(neu); });
  return neu ? neu.id : m.fach || m.id;
}
const daFachZurueck = (S, m) => daOrdnerZurueck(S.korbOrdner.find((x) => x.m === m) || { m, unter: [], drin: [] });
async function daOrdnerWeg(o, S) {
  const drin = S.alles(o);
  if (!confirm(`„${o.name}“ löschen? ${o.m ? '' : 'Dein Fach bleibt mit Stundenplan und Noten erhalten. '}${drin.length ? `Der Ordner und was darin liegt (${daAnzahl(drin)}) kommen` : 'Der Ordner kommt'} in den Papierkorb. Dort kannst du ihn ${DA_TAGE} Tage lang zurückholen.`)) return;
  const weg = Date.now();
  try {
    await daTun('readwrite', (l, i, s) => { drin.forEach((d) => l.put({ ...d, weg })); [o, ...o.unter].forEach((x) => s.put(x.m ? { ...x.m, weg } : { id: daId(), wer: daIch(), fach: x.key, name: x.name, aus: weg })); });
    toast('Ordner ist im Papierkorb'); daAuf(o.eltern?.key || '');
  } catch (e) { toast('Löschen hat nicht geklappt'); }
}
// Neuer Ordner (eltern: Schlüssel oder '') oder, mit alt, ein anderer Name
function daOrdnerName(S, eltern, alt) {
  const feld = el('input', { type: 'text', value: alt?.name || '', maxlength: 40, autocomplete: 'off', required: true, placeholder: eltern ? 'Zum Beispiel Bruchrechnung' : 'Zum Beispiel Referate' });
  const holen = async (m) => { try { const key = await daFachZurueck(S, m); fenster.close(); daAuf(key); } catch (e) { toast(daFehler(e)); } };
  const fenster = npDialog(alt ? 'Ordner umbenennen' : eltern ? 'Neuer Unterordner' : 'Neuer Ordner', 'da-aendern', el('form', { class: 'np-in', onsubmit: async (e) => {
    e.preventDefault(); const name = feld.value.trim(); if (!name) return;
    const altes = !eltern && !alt && S.aus.find((x) => x.name.toLowerCase() === name.toLowerCase()); if (altes) { holen(altes); return; }
    if ((eltern ? S.orte.get(eltern).unter : S.oben).some((o) => o.key !== alt?.id && o.name.toLowerCase() === name.toLowerCase())) { toast('Diesen Ordner gibt es schon'); return; }
    const m = alt ? { ...alt, name } : { id: daId(), wer: daIch(), eltern, name };
    try { await daTun('readwrite', (l, i, o) => { o.put(m); }); fenster.close(); daAuf(m.id); } catch (x) { toast(daFehler(x)); }
  } }, el('label', { class: 'np-feld' }, el('span', {}, 'Name'), feld), el('button', { class: 'btn primary' }, alt ? 'Speichern' : 'Anlegen'),
    !alt && !eltern && S.aus.length > 0 && el('div', { class: 'da-felder' }, el('p', { class: 'muted' }, 'Oder einen gelöschten Fachordner zurückholen:'), el('div', { class: 'da-chips' }, S.aus.map((m) => el('button', { type: 'button', class: 'btn', onclick: () => holen(m) }, m.name))))));
  feld.focus();
}

/* ---------- Kleine Helfer ---------- */
const daGroesse = (n) => (n < 1e6 ? `${Math.max(1, Math.round(n / 1e3))} KB` : `${(n / 1e6).toFixed(1).replace('.', ',')} MB`);
function daMini(c) {
  const k = 220 / Math.max(c.width, c.height), m = document.createElement('canvas'); m.width = Math.max(1, Math.round(c.width * k)); m.height = Math.max(1, Math.round(c.height * k));
  const x = m.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, m.width, m.height); return m.toDataURL('image/jpeg', 0.75);
}
// Name für einen neuen Scan: „Mathe, 28. Dezember“, beim zweiten am selben Tag „Mathe, 28. Dezember (2)“
function daScanName(S, ort, sonst = 'Scan') {
  const o = S.orte.get(ort), da = new Set(S.in(ort).map((d) => d.name)), name = `${(o?.name || sonst).slice(0, 50)}, ${new Date().toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })}`;
  let n = 1; while (da.has(n > 1 ? `${name} (${n})` : name)) n++; return n > 1 ? `${name} (${n})` : name;
}
// name ist ein Text oder eine Funktion, die zum Ordner einen Namen macht. Wer selbst einen tippt, behält ihn
function daFelder(S, { name, ort, hinweis }) {
  const vonSelbst = typeof name === 'function' && name; let eigen = false; if (vonSelbst) name = vonSelbst(S.orte.has(ort) ? ort : '');
  const n = el('input', { type: 'text', value: name, maxlength: 80, autocomplete: 'off', oninput: () => { eigen = !!n.value.trim(); } });
  const s = el('select', {}, el('option', { value: '' }, 'Ohne Ordner'), S.oben.flatMap((o) => [o, ...o.unter]).map((o) => el('option', { value: o.key, selected: o.key === ort }, daVollName(o))));
  if (vonSelbst) s.addEventListener('change', () => { name = vonSelbst(s.value); if (!eigen) n.value = name; });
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

const daAnzahl = (l) => { const n = l.length, t = l.filter((d) => d.art === 'thema').length; return !n ? 'Leer' : t === n ? wPl(n, 'Thema', 'Themen') : t ? `${n} Einträge` : wPl(n, 'Datei', 'Dateien'); };
const daSymbol = (o) => { const i = subjectIcon(o.name); return i === 'book' && !o.fest ? 'folder' : i; };
const daKachel = (o, l) => el('button', { type: 'button', class: 'da-kachel', onclick: () => daAuf(o.key) }, el('span', { class: 'da-mappe', 'aria-hidden': 'true' }, uiIcon(daSymbol(o))), el('b', { class: 'keep-emo' }, o.name), el('small', {}, daAnzahl(l)));
// Letzte Kachel: ein eigener Ordner, damit niemand unter „Hinzufügen“ danach suchen muss
const daNeuKachel = (S, eltern = '') => el('button', { type: 'button', class: 'da-kachel da-neu', onclick: () => daOrdnerName(S, eltern) }, el('span', { class: 'da-mappe', 'aria-hidden': 'true' }, uiIcon('plus')), el('b', {}, eltern ? 'Neuer Unterordner' : 'Neuer Ordner'));
const daZeile = (d, auf) => el('button', { type: 'button', class: 'ui-row da-zeile', onclick: auf || (() => daZeigen(d)) },
  el('span', { class: 'da-mini', 'aria-hidden': 'true' }, d.mini ? el('img', { src: d.mini, alt: '' }) : uiIcon({ notiz: 'sticky-note', thema: 'book-open', heft: 'pen-line' }[d.art] || 'file-text')),
  el('span', { class: 'ui-row-t' }, el('b', { class: 'keep-emo' }, d.name), el('small', { class: 'da-klein' }, d.weg ? `Noch ${wPl(daRest(d), 'Tag', 'Tage')}` : d.art === 'thema' ? `Thema aus ${wName(d.ziel.split('/')[0])}` : [new Date(d.am).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' }), (d.seiten > 1 || d.art === 'heft') && wPl(d.seiten, 'Seite', 'Seiten'), d.art === 'notiz' ? d.kurz : d.art !== 'heft' && daGroesse(d.groesse)].filter(Boolean).join(' · '))), uiIcon('chevron-right', 'ui-chev'));

// Ein Thema aus dem Lernstoff: Tippen öffnet es, daneben lässt es sich verschieben und entfernen
let daVon = null;
const daThemaAuf = (d) => { const [f, i] = d.ziel.split('/'); wissenOpen(f, i); daVon = { ort: daWo, ziel: d.ziel }; };
const daThemaZeile = (d) => el('div', { class: 'da-thema' }, daZeile(d, () => daThemaAuf(d)), el('button', { type: 'button', class: 'nc-icon', 'aria-label': `${d.name}: verschieben oder entfernen`, onclick: () => daThemaAendern(d) }, uiIcon('ellipsis')));
async function daThemaAendern(d) {
  let S; try { S = await daStand(); } catch (e) { return; }
  const wahl = el('select', {}, el('option', { value: '' }, 'Ohne Ordner'), S.oben.flatMap((o) => [o, ...o.unter]).map((o) => el('option', { value: o.key, selected: o.key === daOrtVon(d) }, daVollName(o))));
  const tun = (f) => async () => { try { await f(); fenster.close(); } catch (e) { toast(daFehler(e)); } renderDateien(); };
  const fenster = npDialog(d.name, 'da-aendern', el('div', { class: 'np-in' }, el('label', { class: 'np-feld' }, el('span', {}, 'Ordner'), wahl),
    el('button', { type: 'button', class: 'btn primary', onclick: tun(() => daAendern({ ...d, ort: wahl.value })) }, 'Speichern'),
    el('button', { type: 'button', class: 'btn danger', onclick: tun(() => daWeg([d.id])) }, 'Aus dem Ordner nehmen'),
    el('p', { class: 'np-klein' }, 'Das Thema selbst bleibt unter „Lernplan“ bei „Themen“.')));
}
// Themen aussuchen: antippen legt sie in den Ordner, noch einmal antippen nimmt sie wieder heraus
async function daThemaWahl(S, hier) {
  try { await wIndex(); } catch (e) { toast('Die Themen lassen sich gerade nicht laden. Versuch es nochmal.'); return; }
  const ort = hier?.key || '', drin = new Map(S.in(ort).filter((d) => d.art === 'thema').map((d) => [d.ziel, d])), klasse = +state.profile?.grade || 0;
  const faecher = [...new Set(wk.index.map((a) => a.f))].sort((a, b) => wName(a).localeCompare(wName(b), 'de')), eigenes = fachOf(hier?.eltern?.name || hier?.name || '');
  const suche = el('input', { type: 'search', placeholder: 'Thema suchen', 'aria-label': 'Thema suchen', autocomplete: 'off', oninput: () => zeig() });
  const fach = el('select', { 'aria-label': 'Fach', onchange: () => zeig() }, el('option', { value: '' }, 'Alle Fächer'), faecher.map((f) => el('option', { value: f, selected: f === eigenes }, wName(f))));
  const liste = el('div', { class: 'da-themen' }), passt = (a) => klasse >= a.v && klasse <= a.z;
  const zeile = (a) => {
    const ziel = `${a.f}/${a.i}`, k = el('button', { type: 'button', class: 'ui-row', 'aria-pressed': String(drin.has(ziel)), onclick: async () => {
      if (k.disabled) return; k.disabled = true;
      try { const alt = drin.get(ziel); if (alt) { await daWeg([alt.id]); drin.delete(ziel); } else drin.set(ziel, await daNeu({ name: a.t, ort, art: 'thema', ziel }, [])); } catch (e) { toast(daFehler(e)); }
      k.disabled = false; k.setAttribute('aria-pressed', String(drin.has(ziel))); zeichen();
    } }, el('span', { class: 'ui-row-t' }, el('b', {}, a.t), el('small', {}, [!fach.value && wName(a.f), wLevel(a)].filter(Boolean).join(' · ')))), zeichen = () => { $('.ui-i', k)?.remove(); k.append(uiIcon(drin.has(ziel) ? 'check' : 'plus')); };
    zeichen(); return k;
  };
  const zeig = () => {
    const w = suche.value.trim().toLowerCase().split(/\s+/).filter(Boolean), l = wk.index.filter((a) => (!fach.value || a.f === fach.value) && w.every((x) => `${a.t} ${a.b} ${a.s}`.toLowerCase().includes(x)));
    l.sort((a, b) => w.length && (w.every((x) => b.t.toLowerCase().includes(x)) - w.every((x) => a.t.toLowerCase().includes(x))) || passt(b) - passt(a)); // Treffer im Titel zuerst, dann die eigene Klasse
    liste.replaceChildren(...(l.length ? [el('div', { class: 'ui-group' }, l.slice(0, 60).map(zeile)), l.length > 60 && el('p', { class: 'muted small' }, 'Such nach einem Wort oder wähl ein Fach, um mehr zu finden.')] : [el('p', { class: 'muted' }, 'Dazu gibt es noch kein Thema.')]).filter(Boolean)); liste.scrollTop = 0;
  };
  const fenster = npDialog('Themen hinzufügen', 'da-aendern da-themenwahl', el('div', { class: 'np-in' }, el('div', { class: 'da-suche' }, suche, fach), liste, el('button', { type: 'button', class: 'btn primary', onclick: () => fenster.close() }, 'Fertig')));
  fenster.addEventListener('close', () => renderDateien()); zeig();
}
function daHinzuWahl(S, hier) {
  const ort = hier?.key || '', wahl = el('input', { type: 'file', multiple: true, hidden: true, onchange: (e) => { const f = [...e.target.files]; fenster.close(); if (f.length) daHinzu(f, ort); } });
  const zeile = (icon, titel, text, tun) => lnZeile(icon, titel, text, () => { fenster.close(); tun(); });
  const fenster = npDialog('Hinzufügen', 'da-aendern', el('div', { class: 'da-wahl' }, wahl,
    zeile('book-open', 'Thema', 'Aus dem Lernstoff der App', () => daThemaWahl(S, hier)),
    lnZeile('file-text', 'Datei oder Bild', 'PDF, Foto oder andere Datei', () => wahl.click()),
    zeile('sticky-note', 'Notiz', 'Mit der Tastatur tippen', () => daNotizNeu(ort)),
    !hier?.eltern && zeile('folder', hier ? 'Unterordner' : 'Ordner', hier ? `Kommt in „${hier.name}“` : 'Mit eigenem Namen', () => daOrdnerName(S, ort))));
}
async function daNotizNeu(ort) {
  try { daZeigen(await daNeu({ name: `Notiz ${daTag()}`, ort, art: 'notiz', endung: '.txt', mime: 'text/plain', kurz: '' }, [new ArrayBuffer(0)])); } catch (e) { toast(daFehler(e)); }
}
const daTag = () => `${todayIso().slice(8)}.${todayIso().slice(5, 7)}.`;

// Karteikarten und Lernzettel zu einem Ordner, der wie ein Fach heißt
function daZumFach(o, drin) {
  const f = fachOf(o.name), stapel = state.decks.filter((d) => !d.pack && d.subject && (d.subject === o.name || (f && fachOf(d.subject) === f)));
  const w = wData(), zettel = f && wk.index ? [...new Set([...w.merk, ...w.zuletzt])].map(wFind).filter((a) => a?.f === f && !drin.some((d) => d.ziel === `${a.f}/${a.i}`)).slice(0, 4) : [];
  if (f && !wk.index && !wk.fail) wIndex().then(() => { if (currentView === 'dateien') renderDateien(); }).catch(() => {});
  return [
    ...(stapel.length ? lnGruppe('Karteikarten', stapel.map((d) => lnZeile('layers', d.name, d.cards.length === 1 ? '1 Karte' : `${d.cards.length} Karten`, () => { openDeckId = d.id; showView('cards'); }))) : []),
    ...(f ? lnGruppe('Lernzettel', [...zettel.map((a) => lnZeile('book-open', a.t, a.k, () => wissenOpen(a.f, a.i))), lnZeile('library', `Alle Themen in ${wName(f)}`, '', () => wissenOpen(f))]) : []),
  ];
}

// „Bearbeiten“ oben rechts: in jedem Ordner an derselben Stelle
async function daOrdnerMenue() {
  let S; try { S = await daStand(); } catch (e) { return; }
  const o = S.orte.get(daWo); if (!o) return;
  const zeile = (icon, titel, text, tun) => lnZeile(icon, titel, text, () => { fenster.close(); tun(); });
  const fenster = npDialog(o.name, 'da-aendern', el('div', { class: 'da-wahl' }, o.m && zeile('pencil', 'Umbenennen', '', () => daOrdnerName(S, o.eltern?.key || '', o.m)),
    zeile('trash-2', 'Ordner löschen', o.m ? `Lässt sich ${DA_TAGE} Tage lang zurückholen` : 'Dein Fach mit Stundenplan und Noten bleibt', () => daOrdnerWeg(o, S))));
}
$('#ordner-edit').addEventListener('click', daOrdnerMenue);
// Die wichtigsten Tools gleich in der Übersicht, alle anderen stehen im Reiter daneben
function daTools() {
  const k = (art, titel, bild, auf) => toKachel(art, titel, '', bild, auf);
  return el('section', { class: 'da-tools' }, el('div', { class: 'da-kopf' }, el('h2', { class: 'ui-label' }, 'Tools'), el('button', { type: 'button', class: 'nc-link', onclick: () => showView('werkzeuge') }, 'Alle Tools')),
    el('div', { class: 'da-toolreihe' }, k('rechner', 'Rechner', toRechner(), () => rechnerAuf()), k('fokus', 'Fokus', toFokus(fokusW.min), () => showView('fokus')), k('schrift', 'Schrift', toSchrift(), () => showView('font')), biKachel('referat', 'Referat', '', () => refStart())));
}

async function renderDateien() {
  if (currentView !== 'dateien') return; // eine Datei lässt sich auch aus der Suche öffnen
  const ich = ++daLauf, box = $('#dateien-main'), kopf = () => { $('#view-title').textContent = daWo === 'papierkorb' ? 'Papierkorb' : daWo ? daName : 'Ordner'; $('#top-back').hidden = !daWo; $('#ordner-edit').hidden = !daWo || daWo === 'papierkorb'; $('#view-dateien .ordner-tabs').hidden = !!daWo; };
  if (daWo.startsWith('f:')) daName = daWo.slice(2); kopf();
  let S; try { S = await daStand(); } catch (e) { S = null; }
  if (ich !== daLauf || currentView !== 'dateien') return;
  if (!S) { box.replaceChildren(leerStand('folder', 'Hier geht das gerade nicht', 'Dein Browser lässt keine Dateien speichern. Im privaten Modus ist das normal.')); return; }
  if (daWo === 'papierkorb') { kopf(); daKorb(box, S); return; }
  const o = S.orte.get(daWo); if (daWo && !o) { daAuf(''); return; }
  daEltern = o?.eltern?.key || ''; daName = o?.name || ''; kopf();
  const drin = S.in(daWo), neu = el('div', { class: 'da-knoepfe' }, el('button', { type: 'button', class: 'btn primary', onclick: blattScannen }, uiIcon('camera'), ' Blatt scannen'), el('button', { type: 'button', class: 'btn', onclick: () => hsNeu(daWo) }, uiIcon('pen-line'), ' Schreiben'), el('button', { type: 'button', class: 'btn', onclick: () => daHinzuWahl(S, o) }, uiIcon('plus'), ' Hinzufügen'));
  const liste = drin.length > 0 && el('div', { class: 'ui-group' }, drin.map((d) => (d.art === 'thema' ? daThemaZeile(d) : daZeile(d))));
  if (o) {
    box.replaceChildren(...[neu,
      o.unter.length > 0 && el('div', { class: 'da-ordner' }, o.unter.map((u) => daKachel(u, S.alles(u))), daNeuKachel(S, o.key)),
      liste || (!o.unter.length && leerStand('folder', 'Noch leer', 'Scanne ein Blatt, schreib etwas oder leg Themen und Dateien hinein.', el('button', { type: 'button', class: 'btn', onclick: () => daThemaWahl(S, o) }, 'Themen aussuchen'))),
      ...(o.eltern ? [] : daZumFach(o, drin)),
    ].flat().filter(Boolean));
    return;
  }
  box.replaceChildren(...[neu,
    S.ohne.length > 0 && el('div', { class: 'card papier da-ohne' }, el('p', {}, `${S.ohne.length === 1 ? 'Eine Datei wurde' : `${S.ohne.length} Dateien wurden`} auf diesem Gerät ohne Konto abgelegt. ${S.ohne.length === 1 ? 'Ist das deine' : 'Sind das deine'}?`), el('button', { type: 'button', class: 'btn small-btn', onclick: async () => { try { await daUmziehen('geraet', daIch()); } catch (e) { toast(daFehler(e)); } renderDateien(); } }, 'Zu meinen Ordnern')),
    daTools(), el('h2', { class: 'ui-label' }, 'Deine Ordner'),
    el('div', { class: 'da-ordner' }, S.oben.map((x) => daKachel(x, S.alles(x))), daNeuKachel(S)),
    !hasOwnPlan() ? leerStand('calendar-days', S.oben.length ? 'Mehr Ordner aus deinem Stundenplan' : 'Deine Ordner kommen aus dem Stundenplan', 'Trag deine Fächer ein, dann bekommt jedes von selbst einen Ordner.', el('button', { type: 'button', class: 'btn', onclick: () => showView('timetable') }, 'Zum Stundenplan')) : !S.oben.length && leerStand('folder', 'Kein Ordner da', 'Über „Neuer Ordner“ legst du einen an oder holst einen gelöschten zurück.'),
    ...(liste ? [el('h2', { class: 'ui-label' }, 'Ohne Ordner'), liste] : []),
    S.korb.length + S.korbOrdner.length > 0 && el('div', { class: 'ui-group' }, lnZeile('trash-2', 'Papierkorb', '', () => daAuf('papierkorb'), String(S.korb.length + S.korbOrdner.length))),
    el('section', { class: 'card papier da-geraet' }, el('h3', {}, 'Nur auf diesem Gerät'),
      el('p', {}, 'Alles hier bleibt auf dem Gerät, auf dem du es hinzugefügt hast: eigene Ordner, Scans, geschriebene Seiten, Dateien, Notizen und Themen. Es wird nicht hochgeladen.'),
      el('p', {}, 'Auf einem zweiten Gerät siehst du es nicht, auch wenn du dort mit demselben Konto angemeldet bist. Löschst oder änderst du hier einen Ordner, bleibt er auf dem anderen Gerät, wie er war. Nimm für deine Ordner deshalb am besten immer dasselbe Gerät, zum Beispiel dein iPad.'),
      el('p', {}, 'In der Sicherung sind sie auch nicht. Wichtiges öffnest du und speicherst es zusätzlich woanders.')),
  ].filter(Boolean));
}
function daKorb(box, S) {
  // d ist eine Datei oder, mit m, ein Ordner
  const wahl = (d) => {
    const o = d.m && d, zurueck = () => (o ? daOrdnerZurueck(o) : daZurueckholen(d));
    const endgueltig = () => (o ? daTun('readwrite', (l, i, s) => { o.drin.forEach((x) => { l.delete(x.id); i.delete(x.id); }); o.unter.forEach((x) => s.delete(x.id)); if (o.m.fach) s.put({ ...o.m, aus: 1 }); else s.delete(o.m.id); }) : daWeg([d.id]));
    const tun = (f, text) => async () => { try { await f(); fenster.close(); toast(text); } catch (e) { toast('Das hat nicht geklappt. Versuch es nochmal.'); } renderDateien(); };
    const fenster = npDialog(o ? o.m.name : d.name, 'da-aendern', el('div', { class: 'np-in' }, el('p', { class: 'muted' }, `${o?.drin.length ? `Mit Inhalt: ${daAnzahl(o.drin)}. ` : ''}Wird in ${wPl(daRest(d), 'Tag', 'Tagen')} endgültig gelöscht.`), el('button', { type: 'button', class: 'btn primary', onclick: tun(zurueck, 'Wieder da') }, 'Zurückholen'), el('button', { type: 'button', class: 'btn danger', onclick: tun(endgueltig, 'Endgültig gelöscht') }, 'Endgültig löschen')));
  };
  if (!S.korb.length && !S.korbOrdner.length) { box.replaceChildren(leerStand('trash-2', 'Der Papierkorb ist leer', `Was du löschst, bleibt hier noch ${DA_TAGE} Tage.`)); return; }
  box.replaceChildren(el('div', { class: 'ui-group' }, S.korbOrdner.map((o) => lnZeile('folder', o.m.name, `Ordner · Noch ${wPl(daRest(o), 'Tag', 'Tage')}`, () => wahl(o))), S.korb.map((d) => daZeile(d, () => wahl(d)))),
    el('div', { class: 'da-fuss' }, el('button', { type: 'button', class: 'nc-link', onclick: async () => { if (!confirm(`Alles im Papierkorb endgültig löschen?`)) return; try { const alt = S.eigene.filter((m) => m.weg).map((m) => m.id); await daTun('readwrite', (l, i, s) => { S.korb.forEach((d) => { l.delete(d.id); i.delete(d.id); }); alt.forEach((id) => s.delete(id)); S.aus.forEach((m) => s.put({ ...m, aus: 1 })); }); } catch (e) { toast('Löschen hat nicht geklappt'); } renderDateien(); } }, 'Papierkorb leeren')));
}

/* ---------- Suche über die Lupe (wissen.js): Namen, Ordner und der Text der Notizen, alles auf dem Gerät ---------- */
let daFund = null;
async function daSucheLaden() {
  try {
    const S = await daStand(), l = [];
    for (const ort of ['', ...S.orte.keys()]) for (const d of S.in(ort)) if (d.art !== 'thema') l.push({ d, wo: ort ? daVollName(S.orte.get(ort)) : '', text: d.art === 'notiz' ? new TextDecoder().decode((await daInhalt(d.id))?.[0] || new ArrayBuffer(0)) : '' });
    daFund = { ordner: [...S.orte.values()], l: l.map((x) => ({ d: x.d, n: sNorm(`${x.d.name} ${x.wo} ${x.text}`).replace(/\s+/g, ' ') })) };
  } catch (e) { daFund = null; }
}
function daSuche(q) {
  const w = sNorm(q).split(' ').filter(Boolean); if (!daFund || !w.length) return { ordner: [], dateien: [] };
  return { ordner: daFund.ordner.filter((o) => sNorm(o.name).startsWith(w.join(' '))).slice(0, 4), dateien: daFund.l.filter((x) => w.every((k) => ` ${x.n}`.includes(` ${k}`))).slice(0, 8).map((x) => x.d) };
}

/* ---------- Eine Datei ansehen ---------- */
// Was „Lernen“ bei Scans, PDFs und Bildern anbietet: [Zeichen, Name, Text, (Datei, zurueck) => …]. Das Fenster der Datei ist dann schon zu, zurueck(Datei) öffnet es wieder
const DA_LERNEN = [
  ['eye-off', 'Abfragen', (d) => (d.decken ? `${wPl(d.decken, 'Stelle', 'Stellen')} zugehalten` : 'Lösungen zuhalten und antippen'), (d, zurueck) => blattAbfragen(d, zurueck)],
  ['layers', 'Karteikarte machen', 'Frage und Antwort auf dem Blatt markieren', (d, zurueck) => blattKarte(d, zurueck)],
];
// Auf iPhone und iPad führt der einzige Weg zu „In Dateien sichern“ und Goodnotes über das Menü des Geräts, ein Download würde dort die App verlassen
const daIos = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const daLaden = (f) => { const a = el('a', { href: URL.createObjectURL(f), download: f.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
// Die Datei muss schon bereitliegen, bevor jemand tippt: Safari öffnet das Menü nur direkt nach dem Tippen
async function daTeilen(f) {
  if (!daIos || !navigator.canShare?.({ files: [f] })) { daLaden(f); return; }
  try { await navigator.share({ files: [f] }); } catch (e) { if (e.name !== 'AbortError') daLaden(f); }
}
const daDateiName = (d) => d.name.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').trim() || 'Datei';
// Name und Ordner ändern. dann bekommt die geänderte Datei
async function daAendernFenster(d, dann) {
  let S; try { S = await daStand(); } catch (e) { return; }
  const f = daFelder(S, { name: d.name, ort: daOrtVon(d) }), fenster = npDialog('Datei ändern', 'da-aendern', el('form', { class: 'np-in', onsubmit: async (e) => {
    e.preventDefault(); const neu = { ...d, ...f.werte() };
    try { await daAendern(neu); dann(neu); fenster.close(); renderDateien(); } catch (x) { toast(daFehler(x)); }
  } }, f.knoten, el('button', { class: 'btn primary' }, 'Speichern')));
}
async function daZeigen(d) {
  if (d.art === 'heft') { hsAuf(d); return; } // eigene Seiten gehen gleich zum Weiterschreiben auf
  const dlg = el('dialog', { class: 'da-voll', tabindex: '-1', 'aria-label': d.name }), titel = el('b', { class: 'keep-emo' }, d.name), blatt = el('div', { class: 'da-blatt' }, el('p', { class: 'sc-status', role: 'status' }, 'Wird geöffnet …')), adressen = [];
  let datei = null, lader = null, zu = false;
  const adresse = (b) => { const u = URL.createObjectURL(b); adressen.push(u); return u; };
  const ios = daIos, menue = daTeilen;
  const sichern = el('button', { type: 'button', class: 'btn', disabled: true, onclick: () => menue(datei) }, uiIcon('download'), ' Speichern');
  // Eine Website kann keine Datei direkt an Goodnotes geben, das geht nur über das Menü des Geräts. Auf dem Mac bleibt der Download
  const goodnotes = (ios || /Mac/.test(navigator.userAgent)) && ['scan', 'pdf', 'bild'].includes(d.art) && el('button', { type: 'button', class: 'btn primary', disabled: true, onclick: () => menue(datei) }, uiIcon('notebook-pen'), ios ? ' In Goodnotes öffnen' : ' Für Goodnotes laden');
  // Aufs Blatt schreiben (aufsblatt.js). Das Original bleibt und lässt sich weiter einzeln speichern
  let schrift = [], original = null;
  const schreiben = auDrauf(d) && el('button', { type: 'button', class: 'btn', disabled: true, onclick: () => { dlg.close(); aufsBlatt(d, (neu) => { renderDateien(); daZeigen(neu); }); } }, uiIcon('pen-line'), ' Beschriften');
  const lernen = auDrauf(d) && el('button', { type: 'button', class: 'btn', disabled: true, onclick: () => {
    const wieder = (neu) => { renderDateien(); daZeigen(neu || d); };
    const fenster = npDialog('Mit dem Blatt lernen', 'da-aendern', el('div', { class: 'da-wahl' }, DA_LERNEN.map(([icon, name, text, tun]) => lnZeile(icon, name, typeof text === 'function' ? text(d) : text, () => { fenster.close(); dlg.close(); tun(d, wieder); }))));
  } }, uiIcon('graduation-cap'), ' Lernen');
  const nurOriginal = el('button', { type: 'button', class: 'nc-link', hidden: true, onclick: () => menue(original) }, 'Original ohne deine Schrift speichern');
  const aendern = () => daAendernFenster(d, (neu) => { d = neu; titel.textContent = d.name; dlg.setAttribute('aria-label', d.name); bereit(); });
  const loeschen = async () => {
    try { await notizFertig?.(); d = { ...d, weg: Date.now() }; await daAendern(d); dlg.close(); toast('Im Papierkorb'); renderDateien(); } catch (e) { toast('Löschen hat nicht geklappt'); }
  };
  let teile = null, notizFertig = null, lauf = null;
  const bereit = () => {
    if (!teile) return; const name = daDateiName(d);
    original = d.art === 'scan' ? new File([blPdf(teile.map((jpeg, i) => ({ jpeg, w: d.masse[i][0], h: d.masse[i][1] })), d.name)], `${name}.pdf`, { type: 'application/pdf' }) : new File(teile, name + (d.endung || ''), { type: d.mime });
    const frei = (f) => { datei = f; sichern.disabled = false; if (goodnotes) goodnotes.disabled = false; };
    nurOriginal.hidden = !auHat(schrift); if (nurOriginal.hidden) { frei(original); return; }
    sichern.disabled = true; if (goodnotes) goodnotes.disabled = true;
    const mein = (lauf = {}); auDatei(d, teile, schrift, name, () => !zu && lauf === mein).then((f) => { if (f && lauf === mein) frei(f); }).catch(() => { if (!zu) toast('Deine Schrift lässt sich gerade nicht mitspeichern. Versuch es nochmal.'); });
  };
  dlg.append(el('header', { class: 'sc-top' }, el('button', { type: 'button', class: 'sc-x', 'aria-label': 'Schließen', onclick: () => dlg.close() }, uiIcon('x')), titel,
    el('button', { type: 'button', class: 'sc-x', 'aria-label': 'Name und Ordner ändern', onclick: aendern }, uiIcon('pencil')), el('button', { type: 'button', class: 'sc-x', 'aria-label': 'Löschen', onclick: loeschen }, uiIcon('trash-2'))),
    blatt, el('footer', { class: 'sc-foot' }, goodnotes, goodnotes && el('p', { class: 'muted small' }, ios ? 'Tippe im Menü auf Goodnotes. Fehlt es dort, tippe auf „Mehr“.' : 'Zieh die geladene Datei danach in Goodnotes.'), schreiben ? el('div', { class: 'da-drei' }, schreiben, lernen, sichern) : sichern, nurOriginal, ['scan', 'pdf'].includes(d.art) && el('p', { class: 'muted small' }, 'Fremde Arbeitsblätter und Buchseiten sind nur für dich, nicht zum Weitergeben.')));
  dlg.addEventListener('close', () => { zu = true; adressen.forEach((u) => URL.revokeObjectURL(u)); lader?.destroy(); dlg.remove(); });
  document.body.append(dlg); dlg.showModal(); dlg.focus();
  // Das Bild einer Seite mit dem, was darauf geschrieben wurde
  const drauf = (i, img) => {
    if (!schrift[i]?.length) return img;
    const s = el('div', { class: 'da-drauf' }, img), lege = async () => { await auSchriftDa(schrift[i]); if (!zu) s.append(auFolie(s, schrift[i])); };
    if (img.complete && img.naturalWidth) setTimeout(lege); else img.addEventListener('load', lege);
    return s;
  };
  const nichts = (t) => blatt.replaceChildren(leerStand('file-text', 'Keine Vorschau', t));
  try { teile = await daInhalt(d.id); if (!teile) throw new Error('Inhalt fehlt'); if (d.schrift) schrift = await auLaden(d.id); bereit(); if (schreiben) schreiben.disabled = lernen.disabled = false; } catch (e) { teile = null; if (!zu) nichts('Diese Datei lässt sich nicht mehr öffnen.'); return; }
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
  } else if (d.art === 'scan') blatt.replaceChildren(...teile.map((t, i) => drauf(i, el('img', { src: adresse(new Blob([t], { type: 'image/jpeg' })), alt: `Seite ${i + 1}`, width: d.masse[i][0], height: d.masse[i][1] }))));
  else if (d.art === 'bild') blatt.replaceChildren(drauf(0, el('img', { src: adresse(new Blob(teile, { type: d.mime })), alt: d.name, onerror: () => { if (schreiben) schreiben.disabled = lernen.disabled = true; nichts('Dieses Bildformat kann dein Browser nicht zeigen. Über „Speichern“ öffnest du es in einer anderen App.'); } })));
  else if (d.art === 'pdf') {
    try {
      lader = await daPdfAuf(teile[0]); if (zu) { lader.destroy(); return; }
      const pdf = await lader.promise, v = (await pdf.getPage(1)).getViewport({ scale: 1 });
      // Gezeichnet wird nur, was in der Nähe ist. Weit entfernte Seiten geben ihren Speicher wieder frei
      const auge = new IntersectionObserver((l) => l.forEach(async ({ target: s, isIntersecting }) => {
        s.nah = isIntersecting;
        if (!isIntersecting) { $$('canvas', s).forEach((c) => { c.width = c.height = 0; c.remove(); }); return; }
        if (s.malt || $('canvas', s)) return; s.malt = true;
        try { const c = await daPdfSeite(pdf, +s.dataset.nr, s.clientWidth * Math.min(2.5, devicePixelRatio || 1)); s.style.aspectRatio = `${c.width}/${c.height}`; if (s.nah && !zu) { s.replaceChildren(c); const l = schrift[s.dataset.nr - 1]; if (l?.length) { await auSchriftDa(l); if (s.nah && !zu) s.append(auFolie(s, l)); } } } catch (e) { /* Fenster zu oder Seite beschädigt */ } finally { s.malt = false; }
      }), { root: blatt, rootMargin: '120% 0px' });
      blatt.replaceChildren(...Array.from({ length: pdf.numPages }, (_, i) => el('div', { class: 'da-pdf', role: 'img', 'aria-label': `Seite ${i + 1}`, 'data-nr': i + 1, style: `aspect-ratio:${v.width}/${v.height}` })));
      $$('.da-pdf', blatt).forEach((s) => auge.observe(s));
      if (!d.mini) daPdfVorschau(d);
    } catch (e) { if (!zu) nichts(e?.name === 'PasswordException' ? 'Dieses PDF ist mit einem Passwort geschützt. Öffne es über „Speichern“ in einer anderen App.' : navigator.onLine === false ? 'Beim ersten PDF brauchst du kurz Internet. Deine Datei ist trotzdem da.' : 'Dieses PDF lässt sich hier nicht zeigen. Öffne es über „Speichern“ in einer anderen App.'); }
  } else nichts('Vorschauen gibt es für PDFs und Bilder. Über „Speichern“ öffnest du die Datei in einer anderen App.');
}
