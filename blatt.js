/* NextClassmate – Arbeitsblatt scannen: Foto, Ecken, sauberes Blatt, mehrere Seiten, fertig als PDF.
   Fenster, Zuschneiden und Entzerrung kommen aus scan.js, abgelegt wird das Ergebnis in dateien.js. Kein Foto verlässt das Gerät. */
'use strict';

const BL_LANG = 2200; // längste Seite in Pixeln: auf A4 gut 180 Punkte pro Zoll, das reicht zum Lesen und Drucken
const BL_MAX = 20; // Seiten pro Scan: für Arbeitsblätter, nicht für ganze Bücher (Nutzungsbedingungen, Punkt 4a)
const BL_HINWEIS_KEY = 'schulplaner.scanHinweis'; // wer den Hinweis vor dem ersten Scan bestätigt hat
const BL_ARTEN = [['foto', 'Original'], ['sauber', 'Sauber'], ['sw', 'Schwarzweiß']];

/* ---------- Bild ---------- */
// Das Viereck aus dem Foto gerade ziehen, in Farbe. Ist es fast so geformt wie A4, bekommt es genau dieses Verhältnis
function blGerade(c, q) {
  let w = Math.max(scanDist(q[0], q[1]), scanDist(q[3], q[2])), h = Math.max(scanDist(q[0], q[3]), scanDist(q[1], q[2]));
  const a4 = Math.SQRT2, v = Math.max(w, h) / Math.min(w, h);
  if (Math.abs(v / a4 - 1) < 0.14) { if (h > w) h = w * a4; else w = h * a4; }
  const k = Math.min(BL_LANG / Math.max(w, h), 1.5); w = Math.max(8, Math.round(w * k)); h = Math.max(8, Math.round(h * k));
  const A = [], b = [];
  [[0, 0], [w - 1, 0], [w - 1, h - 1], [0, h - 1]].forEach(([x, y], i) => {
    A.push([x, y, 1, 0, 0, 0, -q[i].x * x, -q[i].x * y], [0, 0, 0, x, y, 1, -q[i].y * x, -q[i].y * y]); b.push(q[i].x, q[i].y);
  });
  const m = scanSolve(A, b), W = c.width, H = c.height, aus = document.createElement('canvas');
  if (!m) return c;
  const s = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data;
  aus.width = w; aus.height = h;
  const x2 = aus.getContext('2d', { willReadFrequently: true }), bild = x2.createImageData(w, h), d = bild.data;
  for (let y = 0, j = 0; y < h; y++) for (let x = 0; x < w; x++, j += 4) {
    const z = m[6] * x + m[7] * y + 1, u = Math.min(W - 1.001, Math.max(0, (m[0] * x + m[1] * y + m[2]) / z)), t = Math.min(H - 1.001, Math.max(0, (m[3] * x + m[4] * y + m[5]) / z));
    const x0 = u | 0, y0 = t | 0, fx = u - x0, fy = t - y0, p = (y0 * W + x0) * 4, r = p + W * 4;
    for (let n = 0; n < 3; n++) d[j + n] = (s[p + n] * (1 - fx) + s[p + 4 + n] * fx) * (1 - fy) + (s[r + n] * (1 - fx) + s[r + 4 + n] * fx) * fy;
    d[j + 3] = 255;
  }
  x2.putImageData(bild, 0, 0);
  return aus;
}
// Schatten und Gelbstich entfernen, Farben behalten: Jede Stelle wird mit dem Papier in ihrer Umgebung verglichen
function blSauber(c) {
  const w = c.width, h = c.height, x = c.getContext('2d', { willReadFrequently: true }), bild = x.getImageData(0, 0, w, h), d = bild.data;
  const T = Math.max(12, Math.round(Math.max(w, h) / 40)), tw = Math.ceil(w / T), th = Math.ceil(h / T), hs = new Uint32Array(tw * th * 64);
  const hell = (i) => (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8;
  for (let y = 0; y < h; y += 2) for (let u = 0; u < w; u += 2) hs[(((y / T) | 0) * tw + ((u / T) | 0)) * 64 + (hell((y * w + u) * 4) >> 2)]++;
  const papier = new Float32Array(tw * th);
  for (let ty = 0; ty < th; ty++) for (let tx = 0; tx < tw; tx++) {
    const sum = new Float64Array(64); let n = 0;
    for (let yy = Math.max(0, ty - 2); yy <= Math.min(th - 1, ty + 2); yy++) for (let xx = Math.max(0, tx - 2); xx <= Math.min(tw - 1, tx + 2); xx++) {
      const o = (yy * tw + xx) * 64; for (let b = 0; b < 64; b++) { sum[b] += hs[o + b]; n += hs[o + b]; }
    }
    let b = 63, weg = n * 0.2; while (b > 0 && weg > sum[b]) weg -= sum[b--];
    papier[ty * tw + tx] = b * 4 + 2;
  }
  // Große dunkle Bilder sind kein Papier: Dort gilt mindestens gut die Hälfte vom hellsten Papier
  const sortiert = [...papier].sort((a, b) => a - b), unten = sortiert[Math.floor(sortiert.length * 0.9)] * 0.55;
  for (let i = 0; i < papier.length; i++) papier[i] = Math.max(papier[i], unten, 24);
  const farbe = [0, 0, 0]; let zahl = 0;
  for (let y = 0; y < h; y += 5) for (let u = 0; u < w; u += 5) {
    const i = (y * w + u) * 4, l = hell(i), p = papier[((y / T) | 0) * tw + ((u / T) | 0)];
    if (l > p * 0.92) { zahl++; for (let n = 0; n < 3; n++) farbe[n] += d[i + n] / l; }
  }
  const stich = farbe.map((f) => (zahl ? Math.min(1.35, Math.max(0.6, f / zahl)) : 1));
  for (let y = 0, i = 0; y < h; y++) {
    const fy = Math.min(th - 1, Math.max(0, (y + 0.5) / T - 0.5)), y0 = fy | 0, y1 = Math.min(th - 1, y0 + 1), ky = fy - y0;
    for (let u = 0; u < w; u++, i += 4) {
      const fx = Math.min(tw - 1, Math.max(0, (u + 0.5) / T - 0.5)), x0 = fx | 0, x1 = Math.min(tw - 1, x0 + 1), kx = fx - x0;
      const p = (papier[y0 * tw + x0] * (1 - kx) + papier[y0 * tw + x1] * kx) * (1 - ky) + (papier[y1 * tw + x0] * (1 - kx) + papier[y1 * tw + x1] * kx) * ky;
      const r = (d[i] / (p * stich[0]) - 0.14) / 0.76, g = (d[i + 1] / (p * stich[1]) - 0.14) / 0.76, b = (d[i + 2] / (p * stich[2]) - 0.14) / 0.76, top = Math.max(r, g, b);
      // Farbige Kästen behalten ihren Ton, statt beim Aufhellen auszubleichen. Fast graue Stellen sind Papier und werden weiß
      const teiler = top > 1 ? 1 + (top - 1) * Math.min(1, Math.max(0, (top - Math.min(r, g, b) - 0.06) / 0.12)) : 1;
      d[i] = 255 * r / teiler; d[i + 1] = 255 * g / teiler; d[i + 2] = 255 * b / teiler; // das Feld begrenzt selbst auf 0 bis 255
    }
  }
  const aus = document.createElement('canvas'); aus.width = w; aus.height = h; aus.getContext('2d').putImageData(bild, 0, 0);
  return aus;
}
const blArt = (c, art) => (art === 'foto' ? c : art === 'sw' ? scanToCanvas(scanClean(scanGray(c))) : blSauber(c));
const blJpeg = (c, guete = 0.84) => new Promise((ok, fehler) => { c.toBlob((b) => (b ? ok(b) : fehler(new Error('Bild nicht gespeichert'))), 'image/jpeg', guete); });

/* ---------- PDF: jede Seite ist ein JPEG auf A4 ---------- */
// seiten: [{ jpeg: ArrayBuffer, w, h }]
function blPdf(seiten, titel) {
  const enc = new TextEncoder(), teile = [], ab = []; let pos = 0;
  const raus = (x) => { const b = typeof x === 'string' ? enc.encode(x) : new Uint8Array(x); teile.push(b); pos += b.length; };
  const obj = (id, inhalt, daten) => { ab[id] = pos; raus(`${id} 0 obj\n${inhalt}\n`); if (daten) { raus('stream\n'); raus(daten); raus('\nendstream\n'); } raus('endobj\n'); };
  const z = (n) => String(+n.toFixed(2)), name = `<feff${Array.from({ length: titel.length }, (_, i) => titel.charCodeAt(i).toString(16).padStart(4, '0')).join('')}>`;
  raus('%PDF-1.4\n'); raus(new Uint8Array([37, 226, 227, 207, 211, 10]));
  seiten.forEach((s, i) => {
    const [W, H] = s.w > s.h ? [842, 595] : [595, 842], k = Math.min(W / s.w, H / s.h), b = s.w * k, h = s.h * k, id = 4 + i * 3, malen = enc.encode(`q ${z(b)} 0 0 ${z(h)} ${z((W - b) / 2)} ${z((H - h) / 2)} cm /B Do Q`);
    obj(id, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</XObject<</B ${id + 2} 0 R>>>>/Contents ${id + 1} 0 R>>`);
    obj(id + 1, `<</Length ${malen.length}>>`, malen);
    obj(id + 2, `<</Type/XObject/Subtype/Image/Width ${s.w}/Height ${s.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${s.jpeg.byteLength}>>`, s.jpeg);
  });
  obj(1, '<</Type/Catalog/Pages 2 0 R/Lang(de-DE)>>');
  obj(2, `<</Type/Pages/Count ${seiten.length}/Kids[${seiten.map((_, i) => `${4 + i * 3} 0 R`).join(' ')}]>>`);
  obj(3, `<</Title${name}/Creator(NextClassmate)>>`);
  const x = pos;
  raus(`xref\n0 ${ab.length}\n0000000000 65535 f \n${ab.slice(1).map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<</Size ${ab.length}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${x}\n%%EOF\n`);
  return new Blob(teile, { type: 'application/pdf' });
}

/* ---------- Ablauf ---------- */
// vorab (freiwillig): { name, ort, dann }. dann bekommt die gespeicherte Datei, sonst öffnet sich der Ordner
function blattScannen(vorab) {
  const job = {
    title: 'Blatt scannen', action: 'Weiter', icon: 'arrow-right', seiten: [], art: 'foto', vorab: vorab?.dann ? vorab : null,
    tips: ['Leg das Blatt flach auf einen dunklen Tisch', 'Fotografier von oben, mit gutem Licht', `Du kannst bis zu ${BL_MAX} Seiten hintereinander scannen`],
    weiter: blSeite,
    zu: () => { if (!scanJob.seiten.length && !scanJob.canvas || confirm('Scan verwerfen? Die Seiten sind noch nicht gespeichert.')) dlgScan.close(); },
  };
  openScan(job);
  if (localStorage.getItem(BL_HINWEIS_KEY) !== daIch()) blHinweis();
}
// Nico zeigt auf ein einzelnes Blatt, über das ein Lichtstreifen läuft. Auf dem Blatt stehen nur Striche, kein echter Inhalt
function blNicoBild() {
  const blatt = el('span', { class: 'bl-szene-blatt' });
  blatt.innerHTML = '<svg viewBox="0 0 150 196"><rect class="p" x="15" y="15" width="120" height="166" rx="5"/><path class="t" d="M30 38H88"/><path class="z" d="M30 58H120M30 72H112M30 86H120M30 146H120M30 160H92"/><path class="d" d="M34 130V100L78 130Z"/><circle class="d" cx="104" cy="115" r="14"/><path class="e" d="M4 28V10A6 6 0 0 1 10 4H28M122 4H140A6 6 0 0 1 146 10V28M146 168V186A6 6 0 0 1 140 192H122M28 192H10A6 6 0 0 1 4 186V168"/></svg><i></i>';
  return el('div', { class: 'bl-szene', 'aria-hidden': 'true' }, nicoBild('zeigt'), blatt);
}
// Vor dem ersten Scan, für jedes Konto auf dem Gerät einmal
function blHinweis() {
  scanFrame([
    blNicoBild(), el('h2', { class: 'bl-frage' }, 'Nur für dich'),
    el('ul', { class: 'sc-tips' }, [['check', 'Scanne einzelne Seiten, keine ganzen Bücher und keine Musiknoten.'], ['x', 'Scans von fremden Blättern und Büchern darfst du nicht weitergeben, auch nicht an deine Klasse.'], ['check', 'Deine eigenen Notizen darfst du weitergeben.']].map(([i, t]) => el('li', { class: i === 'x' ? 'nein' : null }, uiIcon(i), t))),
  ], [
    el('button', { type: 'button', class: 'btn primary', onclick: () => { try { localStorage.setItem(BL_HINWEIS_KEY, daIch()); } catch (e) { /* voll: dann kommt der Hinweis wieder */ } scanPick(); } }, 'Verstanden'),
    el('p', { class: 'muted small' }, 'Das steht auch in den ', el('a', { href: 'rechtliches.html#scanner-regeln', target: '_blank', rel: 'noopener' }, 'Nutzungsbedingungen'), '.'),
  ]);
}
// Kurz warten, damit der Hinweis zu sehen ist, bevor das Rechnen beginnt
const blPause = () => new Promise((ok) => { setTimeout(ok, 60); });
async function blSeite() {
  const job = scanJob;
  scanFrame([el('p', { class: 'sc-status', role: 'status' }, 'Dein Blatt wird gerade gemacht …')]); await blPause();
  if (scanJob !== job) return;
  let gerade; try { gerade = blGerade(job.canvas, job.quad); } catch (e) { console.error('Blatt', e); scanCrop('Da ist etwas schiefgegangen. Versuch es nochmal.'); return; }
  const fertig = {}, platz = el('div', { class: 'bl-seite' }), nr = job.seiten.length + 1, voll = nr >= BL_MAX;
  const zeig = () => { const c = fertig[job.art] || (fertig[job.art] = blArt(gerade, job.art)); c.setAttribute('role', 'img'); c.setAttribute('aria-label', `Seite ${nr}, ${BL_ARTEN.find(([k]) => k === job.art)[1]}`); platz.style.setProperty('--ar', c.width / c.height); platz.replaceChildren(c); };
  const merken = async () => {
    const c = fertig[job.art], jpeg = await (await blJpeg(c)).arrayBuffer();
    job.seiten.push({ jpeg, w: c.width, h: c.height, mini: job.seiten.length ? null : daMini(c) }); job.canvas = null; job.quad = null;
  };
  // Doppelt tippen darf die Seite nicht zweimal ablegen
  let laeuft = false;
  const dann = (tun) => async () => { if (laeuft) return; laeuft = true; try { await merken(); if (scanJob === job) tun(); } catch (e) { laeuft = false; console.error('Blatt', e); toast('Die Seite konnte nicht gemerkt werden. Versuch es nochmal.'); } };
  scanFrame([nr > 1 && el('p', { class: 'sc-hint' }, voll ? `Seite ${nr}, mehr passen nicht in einen Scan` : `Seite ${nr}`), platz], [
    npWahl('Aussehen', BL_ARTEN, () => job.art, (k) => { job.art = k; zeig(); }),
    el('div', { class: 'sc-tools' },
      el('button', { type: 'button', class: 'btn', onclick: () => scanCrop() }, 'Ecken ändern'),
      !voll && el('button', { type: 'button', class: 'btn', onclick: dann(() => { job.title = `Seite ${job.seiten.length + 1} scannen`; scanPick(); }) }, uiIcon('plus'), ' Noch eine Seite')),
    el('button', { type: 'button', class: 'btn primary', onclick: dann(blSichern) }, 'Fertig'),
  ]);
  zeig();
}
async function blSichern() {
  const job = scanJob, n = job.seiten.length, S = await daStand().catch(() => null), hier = currentView === 'dateien' && S?.orte.has(daWo) ? daWo : '', jetzt = daJetzt();
  if (scanJob !== job) return;
  if (!S) { toast(daFehler()); return; }
  const v = job.vorab; if (v?.ort?.startsWith('f:') && !S.orte.has(v.ort)) { const o = { key: v.ort, name: v.ort.slice(2), fest: true, unter: [] }; S.oben.push(o); S.orte.set(o.key, o); }
  const f = daFelder(S, v ? { name: v.name, ort: v.ort } : { name: (ort) => daScanName(S, ort), ort: hier || jetzt, hinweis: !hier && S.orte.has(jetzt) && 'Vorschlag aus deinem Stundenplan' });
  job.title = 'Speichern';
  const knopf = el('button', { type: 'button', class: 'btn primary', onclick: async () => {
    knopf.disabled = true;
    try {
      const { name, ort } = f.werte();
      const neu = await daNeu({ name, ort, art: 'scan', mime: 'application/pdf', seiten: n, masse: job.seiten.map((s) => [s.w, s.h]), mini: job.seiten[0].mini }, job.seiten.map((s) => s.jpeg));
      if (scanJob === job) dlgScan.close();
      toast('Gespeichert'); if (v) v.dann(neu); else daAuf(ort);
    } catch (e) { knopf.disabled = false; toast(daFehler(e)); }
  } }, 'Speichern');
  scanFrame([el('div', { class: 'bl-sichern' }, el('img', { src: job.seiten[0].mini, alt: '' }), el('p', { class: 'muted' }, n === 1 ? 'Eine Seite' : `${n} Seiten`), f.knoten)],
    [knopf, el('p', { class: 'muted small' }, 'Bleibt auf diesem Gerät. Fremde Blätter darfst du nicht weitergeben.')]);
}
