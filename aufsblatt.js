/* NextClassmate – Aufs Blatt schreiben: Stift, Textmarker und die eigene Handschrift auf Scans, PDFs und Bildern (dateien.js).
   Das Original bleibt unverändert. Was dazukommt, liegt getrennt daneben: im Eintrag „inhalt“ unter schrift, je Seite eine Liste.
   Auch die leeren Seiten aus schreibseiten.js (art „heft“) werden hier beschrieben.
   Alle Maße sind Anteile der Seitenbreite, deshalb passt es in jeder Größe. Nichts davon verlässt das Gerät. */
'use strict';

const AU_BREIT = 1600, AU_SEITEN = 30; // Pixel je Seite beim Speichern als PDF, und bis zu welcher Länge das auf dem Handy klappt
const AU_STIFT = { stift: 0.003, marker: 0.024 };
const AU_FARBEN = { stift: [['#14286e', 'Blau'], ['#111318', 'Schwarz'], ['#c62828', 'Rot'], ['#1e7a4e', 'Grün']], marker: [['#ffd60a', 'Gelb'], ['#5fd38a', 'Grün'], ['#ff8ab8', 'Pink'], ['#6cb8ff', 'Blau']] };
const AU_GROSS = [[24, 'Klein'], [34, 'Mittel'], [48, 'Groß']]; // Zeilenhöhe auf einer Seite, die 794 breit ist (A4)
const AU_LOG = 794;

/* ---------- Zeichnen ---------- */
// Einen Strich glatt durch die Punkte ziehen. p: [x, y, x, y, …] als Anteile der Breite
function auStrich(x, s, b) {
  const p = s.p, n = p.length / 2; x.save();
  x.strokeStyle = x.fillStyle = s.f; x.lineWidth = AU_STIFT[s.t] * b; x.lineCap = x.lineJoin = 'round'; if (s.t === 'marker') x.globalAlpha = 0.38;
  x.beginPath();
  if (n < 2) { x.arc(p[0] * b, p[1] * b, x.lineWidth / 2, 0, 7); x.fill(); x.restore(); return; }
  x.moveTo(p[0] * b, p[1] * b);
  for (let i = 1; i < n - 1; i++) x.quadraticCurveTo(p[i * 2] * b, p[i * 2 + 1] * b, (p[i * 2] + p[i * 2 + 2]) / 2 * b, (p[i * 2 + 1] + p[i * 2 + 3]) / 2 * b);
  x.lineTo(p[n * 2 - 2] * b, p[n * 2 - 1] * b); x.stroke(); x.restore();
}
// Text in der eigenen Handschrift. s: { t: 'text', x, y, b (Breite), g (Zeilenhöhe), f, text }
function auZeilen(s) {
  const o = { ...fontOpts(), color: s.f }, size = s.g / 0.75 * o.scale;
  return { o, size, zeilen: layoutText(s.text, size, s.b * AU_LOG, measureCtx, o) };
}
function auText(x, s, b) {
  const { o, size, zeilen } = auZeilen(s), k = b / AU_LOG; x.save(); x.scale(k, k);
  paintLines(x, zeilen, o, { size, lineH: s.g, left: s.x * AU_LOG, top: s.y * AU_LOG, lineW: s.b * AU_LOG, seed: 1 }); x.restore();
}
function auMalen(x, b, liste) {
  for (const s of liste) if (s.t === 'marker') auStrich(x, s, b); // Textmarker liegt immer unter der Schrift
  for (const s of liste) if (s.t === 'stift') auStrich(x, s, b); else if (s.t === 'text') auText(x, s, b);
}
// Durchsichtige Fläche über einer Seite
function auFolie(platz, liste) {
  const c = el('canvas', { class: 'au-folie', 'aria-hidden': 'true' }), r = platz.getBoundingClientRect(), k = Math.min(Math.min(2.5, devicePixelRatio || 1), Math.sqrt(8e6 / Math.max(1, r.width * r.height)));
  c.width = Math.max(1, Math.round(r.width * k)); c.height = Math.max(1, Math.round(r.height * k)); auMalen(c.getContext('2d'), c.width, liste); return c;
}

/* ---------- Seiten und Speichern ---------- */
const auHat = (schrift) => !!schrift?.some((l) => l?.length);
const auDrauf = (d) => ['scan', 'pdf', 'bild'].includes(d.art);
const auLaden = async (id) => (await daTun('readonly', (l, i) => i.get(id)))?.schrift || [];
// Zeichnet Seite für Seite auf Canvas. holen(i) → Canvas in der Breite, zu() räumt auf
async function auSeiten(d, teile) {
  if (d.art === 'heft') { const q = { papiere: d.papiere.slice(), n: d.papiere.length, holen: (i, b) => hsPapier(q.papiere[i], b), zu: () => {} }; return q; }
  if (d.art === 'pdf') { const l = await daPdfAuf(teile[0]), pdf = await l.promise; return { n: pdf.numPages, holen: (i, b) => daPdfSeite(pdf, i + 1, b), zu: () => l.destroy() }; }
  const bild = async (i, b) => {
    const im = new Image(), u = URL.createObjectURL(new Blob([teile[d.art === 'scan' ? i : 0]], { type: d.art === 'scan' ? 'image/jpeg' : d.mime }));
    try {
      im.src = u; await im.decode(); const w = im.naturalWidth || 1200, h = im.naturalHeight || 1600, k = Math.min(b / w, Math.sqrt(8e6 / (w * h))), c = document.createElement('canvas');
      c.width = Math.round(w * k); c.height = Math.round(h * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); return c;
    } finally { URL.revokeObjectURL(u); }
  };
  return { n: d.art === 'scan' ? teile.length : 1, holen: bild, zu: () => {} };
}
async function auSeiteFertig(q, i, liste, b = AU_BREIT) {
  const c = await q.holen(i, b); if (liste?.length) { await auSchriftDa(liste); auMalen(c.getContext('2d'), c.width, liste); } return c;
}
// Zeichen, die noch nicht aufgenommen sind, kommen aus einer Schrift, die erst geladen sein muss
const auSchriftDa = (liste) => (liste.some((s) => s.t === 'text') ? document.fonts?.ready : null);
// Die Datei mit allem, was darauf geschrieben wurde: Bilder als Bild, Scans und PDFs als PDF
async function auDatei(d, teile, schrift, name, weiter = () => true) {
  const q = await auSeiten(d, teile);
  try {
    if (d.art === 'bild') return new File([await blJpeg(await auSeiteFertig(q, 0, schrift[0], 2200), 0.92)], `${name}.jpg`, { type: 'image/jpeg' });
    const seiten = [];
    for (let i = 0; i < q.n; i++) {
      if (!weiter()) return null;
      if (d.art === 'scan' && !schrift[i]?.length) { seiten.push({ jpeg: teile[i], w: d.masse[i][0], h: d.masse[i][1] }); continue; }
      const c = await auSeiteFertig(q, i, schrift[i]); seiten.push({ jpeg: await (await blJpeg(c)).arrayBuffer(), w: c.width, h: c.height }); c.width = c.height = 0;
    }
    return new File([blPdf(seiten, d.name)], `${name}.pdf`, { type: 'application/pdf' });
  } finally { q.zu(); }
}

// Nur einen Teil des Inhalts ändern. Alles andere (Original, Schrift, zugehaltene Stellen) bleibt, wie es ist
const auInhalt = (i, id, neu) => { i.get(id).onsuccess = (e) => { if (e.target.result) i.put({ ...e.target.result, ...neu }); }; };

/* ---------- Bühne: alle Seiten untereinander, mit zwei Fingern verschieben und vergrößern (auch für lernblatt.js) ---------- */
const auOrt = (e, s) => { const r = s.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.width]; };
const auRund = (v) => Math.round(v * 1e4) / 1e4;
function auBuehne(d, q, dlg, rolle, malen) {
  const blatt = (i) => el('div', { class: 'au-seite', role: 'group', 'aria-label': `Seite ${i + 1}`, 'data-nr': i, style: `aspect-ratio:${d.masse?.[i] ? d.masse[i].join('/') : '210/297'}` }), seiten = Array.from({ length: q.n }, (_, i) => blatt(i));
  const zaehlen = () => seiten.forEach((s, i) => { s.dataset.nr = i; s.setAttribute('aria-label', `Seite ${i + 1}`); });
  const breite = (s) => Math.min(2000, s.clientWidth * Math.min(2, devicePixelRatio || 1));
  const stapel = el('div', { class: 'au-stapel' }, seiten), finger = new Map(); let griff = null, zoom = 1, pencil = false; rolle.append(stapel);
  // Gezeichnet wird nur, was in der Nähe ist
  const auge = new IntersectionObserver((l) => l.forEach(async ({ target: s, isIntersecting }) => {
    s.nah = isIntersecting; const nr = +s.dataset.nr;
    if (!isIntersecting) { $$('canvas', s).forEach((c) => { c.width = c.height = 0; c.remove(); }); return; }
    if (s.malt || $('.au-grund', s)) return; s.malt = true;
    try { const c = await q.holen(nr, breite(s)); s.style.aspectRatio = `${c.width}/${c.height}`; if (s.nah && dlg.open) { c.className = 'au-grund'; s.prepend(c); await malen(+s.dataset.nr); } } catch (e) { /* Fenster zu oder Seite beschädigt */ } finally { s.malt = false; }
  }), { root: rolle, rootMargin: '80% 0px' });
  const mitte = () => { const [a, b = a] = [...finger.values()]; return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, l: Math.hypot(a[0] - b[0], a[1] - b[1]) }; };
  // Leeres Papier neu zeichnen: nach dem Vergrößern scharf, oder weil es jetzt ein anderes ist
  const grund = (nr) => { const s = seiten[nr], alt = $('.au-grund', s); if (!alt || !q.papiere) return; const c = q.holen(nr, breite(s)); c.className = 'au-grund'; alt.replaceWith(c); alt.width = alt.height = 0; };
  return {
    grund, rein: (nr) => { const s = blatt(nr); if (nr) seiten[nr - 1].after(s); else stapel.prepend(s); seiten.splice(nr, 0, s); zaehlen(); auge.observe(s); },
    raus: (nr) => { const [s] = seiten.splice(nr, 1); auge.unobserve(s); s.remove(); zaehlen(); },
    seiten, finger, auf: () => seiten.forEach((s) => auge.observe(s)),
    zu: () => { auge.disconnect(); q.zu(); $$('canvas', dlg).forEach((c) => { c.width = c.height = 0; }); },
    // Wahr heißt: Zwei Finger, oder ein Finger neben dem Stift, bewegen gerade das Blatt
    runter: (e) => {
      if (e.pointerType === 'pen') pencil = true; if (e.pointerType !== 'touch') return false;
      finger.set(e.pointerId, [e.clientX, e.clientY]); if (finger.size < 2 && !pencil) return false;
      griff = mitte(); rolle.setPointerCapture(e.pointerId); return true;
    },
    zug: (e) => {
      if (finger.has(e.pointerId)) finger.set(e.pointerId, [e.clientX, e.clientY]);
      if (!griff || !finger.has(e.pointerId)) return false;
      const n = mitte(), r = rolle.getBoundingClientRect();
      if (finger.size > 1 && griff.l > 0) { // Die Stelle zwischen den Fingern bleibt beim Vergrößern stehen
        const z = Math.min(4, Math.max(1, zoom * n.l / griff.l)), k = z / zoom, x = rolle.scrollLeft + griff.x - r.left, y = rolle.scrollTop + griff.y - r.top;
        zoom = z; stapel.style.width = `${z * 100}%`; rolle.scrollLeft = x * k - (n.x - r.left); rolle.scrollTop = y * k - (n.y - r.top);
      } else { rolle.scrollLeft -= n.x - griff.x; rolle.scrollTop -= n.y - griff.y; }
      griff = n; return true;
    },
    los: (e) => { finger.delete(e.pointerId); if (!griff) return false; if (finger.size) griff = mitte(); else { griff = null; seiten.forEach((s, i) => { if (s.nah) { grund(i); malen(i); } }); } return true; },
  };
}

/* ---------- Fenster zum Schreiben ---------- */
// frisch: gerade erst angelegte Seiten. Bleiben sie leer, verschwinden sie beim Schließen wieder
async function aufsBlatt(d, fertig, frisch) {
  let q, schrift, teile; try { teile = await daInhalt(d.id); schrift = (await auLaden(d.id)).slice(); q = await auSeiten(d, teile); } catch (e) { toast('Diese Datei lässt sich hier nicht beschriften.'); return; }
  if (q.n > AU_SEITEN) { q.zu(); toast(`Schreiben geht bei Dateien bis ${AU_SEITEN} Seiten`); return; }
  const w = { zeug: 'stift', f: { stift: AU_FARBEN.stift[0][0], marker: AU_FARBEN.marker[0][0] }, zurueck: [], neu: false };
  const dlg = el('dialog', { class: 'da-voll au', tabindex: '-1', 'aria-label': `${d.name} beschriften` }), rolle = el('div', { class: 'au-rolle' }), leiste = el('div', { class: 'au-leiste' });
  const undo = el('button', { type: 'button', class: 'sc-x', 'aria-label': 'Rückgängig', disabled: true, onclick: () => { const z = w.zurueck.pop(); if (!z) return; schrift[z[0]] = z[1]; geaendert(); undo.disabled = !w.zurueck.length; if (wahl?.nr === z[0]) wahlWeg(); malen(z[0]); } }, uiIcon('undo-2'));
  // Eigene Seiten sichern sich beim Schreiben von selbst. Bei Scans und PDFs erst am Ende, dort müsste jedes Mal die ganze Datei mit
  let uhr = 0; const geaendert = () => { w.neu = true; if (d.art !== 'heft') return; clearTimeout(uhr); uhr = setTimeout(() => { if (dlg.zu) return; if (strich) geaendert(); else sichern().catch((e) => toast(daFehler(e))); }, 2500); };
  // dazu: nur ein neuer Strich mit dem Stift. Der kommt oben drauf, die Seite muss dafür nicht neu gezeichnet werden
  const setze = (nr, liste, dazu) => {
    w.zurueck.push([nr, schrift[nr] || []]); if (w.zurueck.length > 60) w.zurueck.shift(); schrift[nr] = liste; geaendert(); undo.disabled = false;
    const c = dazu?.t === 'stift' && $('.au-folie:not(.live)', seiten[nr]); if (c) auStrich(c.getContext('2d'), dazu, c.width); else malen(nr);
  };

  const buehne = auBuehne(d, q, dlg, rolle, async (nr) => { await auSchriftDa(schrift[nr] || []); malen(nr); }), { seiten } = buehne;
  function malen(nr) { const s = seiten[nr]; if (!s.nah) return; const neu = auFolie(s, schrift[nr] || []), alt = $('.au-folie:not(.live)', s); if (alt) { alt.replaceWith(neu); alt.width = alt.height = 0; } else s.append(neu); }

  /* --- Stift, Marker, Radierer --- */
  let strich = null, live = null; const ort = auOrt, rund = auRund;
  // Schnell gewischt liegen die Punkte weit auseinander, dazwischen wird auch radiert
  const wisch = (x, y) => { const [a, b] = strich.ort, n = Math.ceil(Math.hypot(x - a, y - b) / 0.012); for (let i = 1; i <= n; i++) radiere(a + (x - a) * i / n, b + (y - b) * i / n); strich.ort = [x, y]; };
  // Die Fläche für den Strich, der gerade entsteht, bleibt liegen: Beim schnellen Schreiben wäre eine neue je Strich zu langsam
  const leeren = () => { if (live) live.getContext('2d').clearRect(0, 0, live.width, live.height); };
  const liveAuf = (s) => { if (live?.parentNode === s && live.breit === s.clientWidth) { s.append(live); return; } if (live) { live.remove(); live.width = live.height = 0; } live = auFolie(s, []); live.breit = s.clientWidth; live.classList.add('live'); s.append(live); };
  const abbruch = () => { leeren(); if (strich?.weg && strich.vor !== strich.jetzt) { schrift[strich.nr] = strich.vor; malen(strich.nr); } strich = null; };
  const radiere = (x, y) => {
    const vorher = schrift[strich.nr] || [], r = 0.014, bleibt = vorher.filter((s) => {
      if (s.t === 'text') return !(x > s.x && x < s.x + s.b && y > s.y && y < s.y + auZeilen(s).zeilen.length * s.g / AU_LOG);
      const nahe = r + AU_STIFT[s.t] / 2;
      for (let i = 0; i < s.p.length; i += 2) {
        const ax = s.p[i], ay = s.p[i + 1], bx = s.p[i + 2] ?? ax, by = s.p[i + 3] ?? ay, l = (bx - ax) ** 2 + (by - ay) ** 2, t = l ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l)) : 0;
        if (Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)) < nahe) return false;
      }
      return true;
    });
    if (bleibt.length !== vorher.length) { schrift[strich.nr] = strich.jetzt = bleibt; if (!strich.malt) { const z = strich; z.malt = true; requestAnimationFrame(() => { z.malt = false; if (strich === z) malen(z.nr); }); } }
  };
  const zeichneLive = () => { if (live) live.wartet = false; if (!live || !strich?.s) return; const x = live.getContext('2d'); x.clearRect(0, 0, live.width, live.height); auStrich(x, strich.s, live.width); };
  rolle.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.au-text') || e.button > 0) return;
    if (e.pointerType === 'touch' && strich?.pen) return; // Handballen, während der Stift schreibt
    if (buehne.runter(e)) { abbruch(); return; }
    const s = e.target.closest('.au-seite'); if (!s) return;
    e.preventDefault(); if (wahl) { wahlWeg(); return; }
    if (strich) abbruch(); // der Handballen lag schon da, bevor der Stift kam
    const nr = +s.dataset.nr, [x, y] = ort(e, s);
    if (w.zeug === 'text') { textFenster(nr, x, y); return; }
    rolle.setPointerCapture(e.pointerId);
    if (w.zeug === 'weg') { strich = { weg: true, id: e.pointerId, nr, seite: s, vor: schrift[nr] || [], pen: e.pointerType === 'pen' }; strich.jetzt = strich.vor; strich.ort = [x, y]; radiere(x, y); return; }
    strich = { id: e.pointerId, nr, seite: s, pen: e.pointerType === 'pen', s: { t: w.zeug, f: w.f[w.zeug], p: [rund(x), rund(y)] } };
    liveAuf(s); zeichneLive();
  });
  rolle.addEventListener('pointermove', (e) => {
    if (buehne.zug(e)) return;
    if (!strich || e.pointerId !== strich.id) return;
    const punkte = e.getCoalescedEvents?.() || []; (punkte.length ? punkte : [e]).forEach((p) => {
      const [x, y] = ort(p, strich.seite); if (strich.weg) { wisch(x, y); return; }
      const l = strich.s.p, n = l.length; if (Math.hypot(x - l[n - 2], y - l[n - 1]) > 0.0012) l.push(rund(x), rund(y));
    });
    if (live && !live.wartet) { live.wartet = true; requestAnimationFrame(zeichneLive); }
  });
  const los = (e) => {
    if (buehne.los(e)) return;
    if (!strich || e.pointerId !== strich.id) return;
    if (e.type === 'pointercancel') { abbruch(); return; }
    const z = strich; strich = null;
    if (z.weg) { if (z.jetzt !== z.vor) { schrift[z.nr] = z.vor; setze(z.nr, z.jetzt); } } else { setze(z.nr, [...(schrift[z.nr] || []), z.s], z.s); leeren(); }
  };
  rolle.addEventListener('pointerup', los); rolle.addEventListener('pointercancel', los);
  rolle.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false }); // sonst scrollt Safari mit dem Apple Pencil

  /* --- Text in der eigenen Handschrift: tippen, setzen, verschieben, ändern --- */
  let wahl = null; const wahlWeg = () => { wahl?.knoten.remove(); wahl = null; };
  function textFenster(nr, x, y, alt) {
    const feld = el('textarea', { maxlength: 1500, rows: 4, placeholder: 'Schreib etwas …', 'aria-label': 'Text' }), z = { g: alt?.g || AU_GROSS[1][0], f: alt?.f || w.f.stift }; feld.value = alt?.text || '';
    const fenster = npDialog(alt ? 'Text ändern' : 'In deiner Schrift', 'da-aendern', el('form', { class: 'np-in', onsubmit: (e) => {
      e.preventDefault(); const text = feld.value.replace(/\s+$/, ''); fenster.close(); if (!text.trim()) return;
      const lx = alt ? alt.x : Math.min(rund(x), 0.7), s = { t: 'text', x: lx, y: alt ? alt.y : rund(Math.max(0, y - z.g / AU_LOG / 2)), b: rund(0.97 - lx), g: z.g, f: z.f, text }, l = schrift[nr] || [];
      setze(nr, alt ? l.map((t) => (t === alt ? s : t)) : [...l, s]); textWahl(nr, s);
    } }, el('label', { class: 'np-feld' }, el('span', {}, 'Text'), feld), npWahl('Größe', AU_GROSS, () => z.g, (g) => { z.g = g; }), farben('stift', () => z.f, (f) => { z.f = f; }),
      el('p', { class: 'np-klein' }, 'Der Text erscheint in der Schrift aus „Meine Schrift“.'), el('button', { class: 'btn primary' }, alt ? 'Ändern' : 'Aufs Blatt')));
    feld.focus();
  }
  function textWahl(nr, s) {
    wahlWeg(); const seite = seiten[nr], hoch = () => auZeilen(s).zeilen.length * s.g / AU_LOG;
    const knopf = (icon, name, tun) => el('button', { type: 'button', class: 'sc-x', 'aria-label': name, onclick: tun }, uiIcon(icon));
    const box = el('div', { class: 'au-text' }, el('span', { class: 'au-text-k' }, knopf('pencil', 'Text ändern', () => { const alt = s; wahlWeg(); textFenster(nr, 0, 0, alt); }), knopf('trash-2', 'Text löschen', () => { const alt = s; wahlWeg(); setze(nr, (schrift[nr] || []).filter((t) => t !== alt)); })));
    const lege = (x, y) => { const v = seite.clientHeight / seite.clientWidth; box.style.cssText = `left:${x * 100}%;top:${y / v * 100}%;width:${s.b * 100}%;height:${hoch() / v * 100}%`; box.classList.toggle('unten', y < 0.09); };
    lege(s.x, s.y); let zug = null;
    box.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; e.preventDefault(); e.stopPropagation(); box.setPointerCapture(e.pointerId); const [x, y] = ort(e, seite); zug = { dx: x - s.x, dy: y - s.y, x: s.x, y: s.y }; });
    box.addEventListener('pointermove', (e) => { if (!zug) return; const [x, y] = ort(e, seite), v = seite.clientHeight / seite.clientWidth; zug.x = rund(Math.min(0.92, Math.max(0, x - zug.dx))); zug.y = rund(Math.min(v - s.g / AU_LOG, Math.max(0, y - zug.dy))); lege(zug.x, zug.y); });
    const ab = () => { if (!zug) return; const { x, y } = zug; zug = null; if (x === s.x && y === s.y) return; const neu = { ...s, x, y, b: rund(Math.max(0.08, 0.97 - x)) }; setze(nr, (schrift[nr] || []).map((t) => (t === s ? neu : t))); textWahl(nr, neu); };
    box.addEventListener('pointerup', ab); box.addEventListener('pointercancel', ab);
    seite.append(box); wahl = { nr, knoten: box };
  }
  // Mit „Meine Schrift“ auf einen Text tippen wählt ihn aus
  rolle.addEventListener('pointerdown', (e) => {
    if (w.zeug !== 'text' || wahl || buehne.finger.size > 1) return; const s = e.target.closest('.au-seite'); if (!s || e.target.closest('.au-text')) return;
    const nr = +s.dataset.nr, [x, y] = ort(e, s), t = (schrift[nr] || []).findLast((k) => k.t === 'text' && x > k.x && x < k.x + k.b && y > k.y && y < k.y + auZeilen(k).zeilen.length * k.g / AU_LOG);
    if (t) { e.preventDefault(); e.stopImmediatePropagation(); buehne.finger.clear(); textWahl(nr, t); }
  }, { capture: true });

  /* --- Leiste --- */
  function farben(art, an, tun) {
    const k = el('div', { class: 'au-farben', role: 'group', 'aria-label': 'Farbe' }, AU_FARBEN[art].map(([f, n]) => el('button', { type: 'button', 'aria-label': n, 'aria-pressed': String(f === an()), style: `--f:${f}`, onclick: (e) => { tun(f); $$('button', k).forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); } }))); return k;
  }
  const zeichneLeiste = () => {
    const zeug = [['stift', 'pen-line', 'Stift'], ['marker', 'highlighter', 'Marker'], ['weg', 'eraser', 'Radierer'], ['text', 'signature', 'Meine Schrift']].map(([k, i, n]) => el('button', { type: 'button', 'aria-pressed': String(w.zeug === k), onclick: () => { w.zeug = k; wahlWeg(); zeichneLeiste(); } }, uiIcon(i), el('span', {}, n)));
    leiste.replaceChildren(el('div', { class: 'au-unter' }, AU_FARBEN[w.zeug] ? farben(w.zeug, () => w.f[w.zeug], (f) => { w.f[w.zeug] = f; }) : el('p', {}, w.zeug === 'text' ? 'Tippe dorthin, wo dein Text stehen soll' : 'Wisch über das, was weg soll')), el('div', { class: 'au-zeug', role: 'group', 'aria-label': 'Werkzeug' }, zeug));
  };
  zeichneLeiste();

  /* --- Sichern --- */
  let kette = Promise.resolve();
  const sichern = () => {
    clearTimeout(uhr); if (!w.neu) return kette; w.neu = false; const stand = schrift.slice(), heft = q.papiere && { papiere: q.papiere.slice(), seiten: q.n, masse: hsMasse(q.papiere), am: Date.now() };
    return (kette = kette.catch(() => {}).then(async () => {
      const mini = daMini(await auSeiteFertig(q, 0, stand[0], 440)), da = (await daAlle()).find((x) => x.id === d.id); if (!da) return;
      await daTun('readwrite', (l, i) => { l.put({ ...da, ...heft, mini, schrift: auHat(stand) }); auInhalt(i, d.id, { schrift: stand }); }); d = { ...da, ...heft, mini, schrift: auHat(stand) };
    }).catch((e) => { w.neu = true; throw e; }));
  };
  const zu = async () => { if (dlg.zu) return; dlg.zu = true; try { if (frisch && q.n === 1 && !auHat(schrift)) { clearTimeout(uhr); await kette.catch(() => {}); await daWeg([d.id]); toast('Leere Seite nicht gespeichert'); } else await sichern(); dlg.close(); } catch (e) { dlg.zu = false; toast(daFehler(e)); } };
  const weg = () => { if (document.hidden) sichern().catch(() => {}); };
  document.addEventListener('visibilitychange', weg);
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); zu(); });
  dlg.addEventListener('close', () => { clearTimeout(uhr); document.removeEventListener('visibilitychange', weg); buehne.zu(); dlg.remove(); fertig(d); });
  const titel = el('b', { class: 'keep-emo' }, d.name), mehr = q.papiere && hsWerkzeug({ q, buehne, rolle, dlg, sichern, neu: geaendert, d: () => d, setD: (neu) => { d = neu; titel.textContent = d.name; frisch = false; },
    // Kommt eine Seite dazu oder weg, rücken die Seiten dahinter weiter, auch beim Rückgängigmachen
    rein: (nr) => { wahlWeg(); while (schrift.length < nr) schrift.push([]); schrift.splice(nr, 0, []); w.zurueck.forEach((z) => { if (z[0] >= nr) z[0]++; }); },
    raus: (nr) => { wahlWeg(); schrift.splice(nr, 1); w.zurueck = w.zurueck.filter((z) => z[0] !== nr); w.zurueck.forEach((z) => { if (z[0] > nr) z[0]--; }); undo.disabled = !w.zurueck.length; } });
  dlg.append(el('header', { class: 'sc-top' }, undo, titel, mehr, el('button', { type: 'button', class: 'btn primary', onclick: zu }, 'Fertig')), rolle, leiste);
  document.body.append(dlg); dlg.showModal(); dlg.focus(); buehne.auf();
}
