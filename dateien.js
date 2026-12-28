/* NextClassmate – Meine Dateien: Scans, PDFs und Bilder, nur für dich. Alles liegt in der Datenbank des Browsers auf diesem Gerät
   (IndexedDB), nichts wird übertragen und nichts wandert in Abgleich oder Sicherung. Jede Datei gehört dem Konto, mit dem sie abgelegt wurde:
   Meldet sich jemand anderes an, sieht er sie in der App nicht. PDFs zeichnet pdf.js (vendor/pdfjs), geladen erst beim ersten PDF. */
'use strict';

const DA_MAX = 50 * 1024 * 1024;
const daIch = () => { const a = getAuth(); return a?.mode === 'account' && a.userId ? a.userId : 'geraet'; };

/* ---------- Speicher: „liste“ für die Übersicht, „inhalt“ für die Dateien selbst ---------- */
let daOffen = null;
function daDb() {
  return (daOffen = daOffen || new Promise((ok, fehler) => {
    const r = indexedDB.open('nextclassmate-dateien', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('liste', { keyPath: 'id' }); r.result.createObjectStore('inhalt', { keyPath: 'id' }); };
    r.onsuccess = () => { r.result.onclose = r.result.onversionchange = () => { r.result.close(); daOffen = null; }; ok(r.result); };
    r.onerror = () => { daOffen = null; fehler(r.error); };
  }));
}
// tun(liste, inhalt) stellt die Anfragen und gibt auf Wunsch eine davon zurück. Fertig ist es erst, wenn alles sicher gespeichert ist
async function daTun(art, tun) {
  const t = (await daDb()).transaction(['liste', 'inhalt'], art);
  return new Promise((ok, fehler) => {
    const r = tun(t.objectStore('liste'), t.objectStore('inhalt'));
    t.oncomplete = () => ok(r?.result); t.onabort = t.onerror = () => fehler(t.error || new Error('Abgebrochen'));
  });
}
const daAlle = async () => (await daTun('readonly', (l) => l.getAll())).sort((a, b) => b.am - a.am);
const daInhalt = async (id) => (await daTun('readonly', (l, i) => i.get(id)))?.teile;
const daAendern = (d) => daTun('readwrite', (l) => { l.put(d); });
const daWeg = (ids) => daTun('readwrite', (l, i) => { ids.forEach((id) => { l.delete(id); i.delete(id); }); });
// Alles einer Person an eine andere Kennung geben, zum Beispiel wenn das Konto gelöscht wird
async function daUmziehen(von, an) { const alle = (await daAlle()).filter((d) => d.wer === von); await daTun('readwrite', (l) => { alle.forEach((d) => l.put({ ...d, wer: an })); }); }
async function daNeu(d, teile) {
  const neu = { ...d, id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`, wer: daIch(), am: Date.now(), groesse: teile.reduce((n, t) => n + t.byteLength, 0) };
  await daTun('readwrite', (l, i) => { l.put(neu); i.put({ id: neu.id, teile }); });
  navigator.storage?.persist?.().catch(() => {}); // bittet den Browser, die Dateien nicht von selbst aufzuräumen
  return neu;
}
// Für „Alle Daten löschen“ (ohne wer) und das Abmelden auf geteilten Geräten
async function daAllesWeg(wer) { try { await daWeg((await daAlle()).filter((d) => !wer || d.wer === wer).map((d) => d.id)); return true; } catch (e) { return false; } }
async function daZahl() { try { const ich = daIch(); return (await daAlle()).filter((d) => d.wer === ich).length; } catch (e) { return 0; } }
const daFehler = (e) => (e?.name === 'QuotaExceededError' ? 'Dein Speicher ist voll. Lösche alte Dateien und versuch es nochmal.' : 'Speichern hat nicht geklappt. Im privaten Modus geht es nicht.');

/* ---------- Kleine Helfer ---------- */
const daGroesse = (n) => (n < 1e6 ? `${Math.max(1, Math.round(n / 1e3))} KB` : `${(n / 1e6).toFixed(1).replace('.', ',')} MB`);
function daMini(c) {
  const k = 220 / Math.max(c.width, c.height), m = document.createElement('canvas'); m.width = Math.max(1, Math.round(c.width * k)); m.height = Math.max(1, Math.round(c.height * k));
  const x = m.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, m.width, m.height); return m.toDataURL('image/jpeg', 0.75);
}
function daFelder({ name, fach }) {
  const faecher = [...new Set([...gradeSubjects(), fach].filter(Boolean))];
  const n = el('input', { type: 'text', value: name, maxlength: 80, autocomplete: 'off' }), s = el('select', {}, el('option', { value: '' }, 'Ohne Fach'), faecher.map((f) => el('option', { value: f, selected: f === fach }, f)));
  return { knoten: el('div', { class: 'da-felder' }, el('label', { class: 'np-feld' }, el('span', {}, 'Name'), n), faecher.length > 0 && el('label', { class: 'np-feld' }, el('span', {}, 'Fach'), s)), werte: () => ({ name: n.value.trim() || name, fach: s.value }) };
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
async function daHinzu(files) {
  let ok = 0, gross = 0, fehler = '';
  for (const f of files) {
    if (f.size > DA_MAX) { gross++; continue; }
    const art = f.type === 'application/pdf' || /\.pdf$/i.test(f.name) ? 'pdf' : f.type.startsWith('image/') ? 'bild' : 'datei', punkt = f.name.lastIndexOf('.');
    try {
      let mini = null; if (art === 'bild') try { mini = daMini(await scanLoad(f)); } catch (e) { /* Format ohne Vorschau */ }
      const d = await daNeu({ name: (punkt > 0 ? f.name.slice(0, punkt) : f.name).slice(0, 80), endung: punkt > 0 ? f.name.slice(punkt) : '', fach: daFach || '', art, mime: f.type || 'application/octet-stream', mini }, [await f.arrayBuffer()]);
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

/* ---------- Seite ---------- */
let daFach = '', daLauf = 0;
const daZeile = (d) => el('button', { type: 'button', class: 'ui-row da-zeile', onclick: () => daZeigen(d) },
  el('span', { class: 'da-mini', 'aria-hidden': 'true' }, d.mini ? el('img', { src: d.mini, alt: '' }) : uiIcon('file-text')),
  el('span', { class: 'ui-row-t' }, el('b', { class: 'keep-emo' }, d.name), el('small', {}, [d.fach, d.seiten > 1 && `${d.seiten} Seiten`, new Date(d.am).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' }), daGroesse(d.groesse)].filter(Boolean).join(' · '))), uiIcon('chevron-right', 'ui-chev'));
async function renderDateien() {
  const ich = ++daLauf, box = $('#dateien-main'); let alle;
  try { alle = await daAlle(); } catch (e) { alle = null; }
  if (ich !== daLauf) return;
  if (!alle) { box.replaceChildren(leerStand('folder', 'Hier geht das gerade nicht', 'Dein Browser lässt keine Dateien speichern. Im privaten Modus ist das normal.')); return; }
  const wer = daIch(), meine = alle.filter((d) => d.wer === wer), ohne = wer === 'geraet' ? [] : alle.filter((d) => d.wer === 'geraet'), faecher = [...new Set(meine.map((d) => d.fach).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'de'));
  if (daFach && !faecher.includes(daFach)) daFach = '';
  const wahl = el('input', { type: 'file', multiple: true, hidden: true, onchange: (e) => { const f = [...e.target.files]; e.target.value = ''; if (f.length) daHinzu(f); } });
  box.replaceChildren(...[
    el('div', { class: 'da-knoepfe' }, el('button', { type: 'button', class: 'btn primary', onclick: blattScannen }, uiIcon('camera'), ' Blatt scannen'), el('button', { type: 'button', class: 'btn', onclick: () => wahl.click() }, uiIcon('plus'), ' Datei hinzufügen'), wahl),
    ohne.length > 0 && el('div', { class: 'card papier da-ohne' }, el('p', {}, `${ohne.length === 1 ? 'Eine Datei wurde' : `${ohne.length} Dateien wurden`} auf diesem Gerät ohne Konto abgelegt. ${ohne.length === 1 ? 'Ist das deine' : 'Sind das deine'}?`), el('button', { type: 'button', class: 'btn small-btn', onclick: async () => { try { await daUmziehen('geraet', wer); } catch (e) { toast(daFehler(e)); } renderDateien(); } }, 'Zu meinen Dateien')),
    faecher.length > 1 && el('div', { class: 'nc-chips', role: 'group', 'aria-label': 'Fach' }, ['', ...faecher].map((f) => el('button', { type: 'button', class: f === daFach ? 'active' : '', 'aria-pressed': String(f === daFach), onclick: () => { daFach = f; renderDateien(); } }, f || 'Alle'))),
    meine.length ? el('div', { class: 'ui-group' }, meine.filter((d) => !daFach || d.fach === daFach).map(daZeile)) : leerStand('folder', 'Noch keine Dateien', 'Scanne ein Arbeitsblatt oder leg ein PDF oder Bild ab.'),
    el('p', { class: 'muted small da-hinweis' }, 'Nur für dich: Deine Dateien bleiben auf diesem Gerät und werden nicht hochgeladen. Sie sind deshalb auch nicht in deinem Konto und nicht in der Sicherung. Wichtiges sicherst du über „Teilen“ zusätzlich woanders.'),
  ].filter(Boolean));
}

/* ---------- Eine Datei ansehen ---------- */
async function daZeigen(d) {
  const dlg = el('dialog', { class: 'da-voll', tabindex: '-1', 'aria-label': d.name }), titel = el('b', { class: 'keep-emo' }, d.name), blatt = el('div', { class: 'da-blatt' }, el('p', { class: 'sc-status', role: 'status' }, 'Wird geöffnet …')), adressen = [];
  let datei = null, lader = null, zu = false;
  const adresse = (b) => { const u = URL.createObjectURL(b); adressen.push(u); return u; };
  const sichern = () => { const a = el('a', { href: URL.createObjectURL(datei), download: datei.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
  // Die Datei liegt schon bereit, bevor jemand tippt: Safari erlaubt das Teilen nur direkt nach dem Tippen
  const teilen = el('button', { type: 'button', class: 'btn primary', disabled: true, onclick: async () => {
    if (!navigator.canShare?.({ files: [datei] })) { sichern(); return; }
    try { await navigator.share({ files: [datei] }); } catch (e) { if (e.name !== 'AbortError') sichern(); }
  } }, uiIcon('share-2'), ' Teilen oder sichern');
  const aendern = () => {
    const f = daFelder(d), fenster = npDialog('Datei ändern', 'da-aendern', el('form', { class: 'np-in', onsubmit: async (e) => {
      e.preventDefault(); const neu = { ...d, ...f.werte() };
      try { await daAendern(neu); d = neu; titel.textContent = d.name; dlg.setAttribute('aria-label', d.name); bereit(); fenster.close(); renderDateien(); } catch (x) { toast(daFehler(x)); }
    } }, f.knoten, el('button', { class: 'btn primary' }, 'Speichern')));
  };
  const loeschen = async () => {
    if (!confirm(`„${d.name}“ löschen? Das kann nicht rückgängig gemacht werden.`)) return;
    try { await daWeg([d.id]); dlg.close(); toast('Datei gelöscht'); renderDateien(); } catch (e) { toast('Löschen hat nicht geklappt'); }
  };
  let teile = null;
  const bereit = () => {
    if (!teile) return; const name = d.name.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').trim() || 'Datei';
    datei = d.art === 'scan' ? new File([blPdf(teile.map((jpeg, i) => ({ jpeg, w: d.masse[i][0], h: d.masse[i][1] })), d.name)], `${name}.pdf`, { type: 'application/pdf' }) : new File(teile, name + (d.endung || ''), { type: d.mime });
    teilen.disabled = false;
  };
  dlg.append(el('header', { class: 'sc-top' }, el('button', { type: 'button', class: 'sc-x', 'aria-label': 'Schließen', onclick: () => dlg.close() }, uiIcon('x')), titel,
    el('button', { type: 'button', class: 'sc-x', 'aria-label': 'Name und Fach ändern', onclick: aendern }, uiIcon('pencil')), el('button', { type: 'button', class: 'sc-x', 'aria-label': 'Löschen', onclick: loeschen }, uiIcon('trash-2'))),
    blatt, el('footer', { class: 'sc-foot' }, teilen, ['scan', 'pdf'].includes(d.art) && el('p', { class: 'muted small' }, 'Fremde Arbeitsblätter und Buchseiten sind nur für dich, nicht zum Weitergeben.')));
  dlg.addEventListener('close', () => { zu = true; adressen.forEach((u) => URL.revokeObjectURL(u)); lader?.destroy(); dlg.remove(); });
  document.body.append(dlg); dlg.showModal(); dlg.focus();
  const nichts = (t) => blatt.replaceChildren(leerStand('file-text', 'Keine Vorschau', t));
  try { teile = await daInhalt(d.id); if (!teile) throw new Error('Inhalt fehlt'); bereit(); } catch (e) { teile = null; if (!zu) nichts('Diese Datei lässt sich nicht mehr öffnen.'); return; }
  if (zu) return;
  if (d.art === 'scan') blatt.replaceChildren(...teile.map((t, i) => el('img', { src: adresse(new Blob([t], { type: 'image/jpeg' })), alt: `Seite ${i + 1}`, width: d.masse[i][0], height: d.masse[i][1] })));
  else if (d.art === 'bild') blatt.replaceChildren(el('img', { src: adresse(new Blob(teile, { type: d.mime })), alt: d.name, onerror: () => nichts('Dieses Bildformat kann dein Browser nicht zeigen. Über „Teilen oder sichern“ öffnest du es in einer anderen App.') }));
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
    } catch (e) { if (!zu) nichts(e?.name === 'PasswordException' ? 'Dieses PDF ist mit einem Passwort geschützt. Öffne es über „Teilen oder sichern“ in einer anderen App.' : navigator.onLine === false ? 'Beim ersten PDF brauchst du kurz Internet. Deine Datei ist trotzdem da.' : 'Dieses PDF lässt sich hier nicht zeigen. Öffne es über „Teilen oder sichern“ in einer anderen App.'); }
  } else nichts('Vorschauen gibt es für PDFs und Bilder. Über „Teilen oder sichern“ öffnest du die Datei in einer anderen App.');
}
