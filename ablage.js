/* NextClassmate – „In den Ordner“: legt den Text aus „Meine Schrift“, eine Rechnung oder einen Graphen in „Meine Dateien“.
   Das Bild entsteht auf dem Gerät und bleibt dort, wie alles in dateien.js. */
'use strict';

const afKnopf = (tun, klasse = 'btn small-btn') => el('button', { type: 'button', class: klasse, onclick: tun }, uiIcon('folder'), ' In den Ordner');
const afName = (t) => t.replace(/\s+/g, ' ').trim().slice(0, 80);
// bild: Canvas für die Vorschau. machen() liefert erst beim Speichern { art, mime, endung, daten: ArrayBuffer, seiten }
async function afAblegen({ name, bild, mathe, machen }) {
  const S = await daStand().catch(() => null);
  if (!S) { toast(daFehler()); return; }
  const jetzt = daJetzt(), fach = mathe && S.oben.find((o) => o.key.startsWith('f:') && /^mathe/i.test(o.name))?.key, ort = fach || (S.orte.has(jetzt) ? jetzt : '');
  const mini = daMini(bild), f = daFelder(S, { name: afName(name), ort, hinweis: !fach && ort && 'Vorschlag aus deinem Stundenplan' });
  const knopf = el('button', { type: 'button', class: 'btn primary', onclick: async () => {
    knopf.disabled = true; knopf.textContent = 'Speichert …';
    try {
      const { name: n, ort: o } = f.werte(), { daten, ...rest } = await machen();
      if (daten.byteLength > DA_MAX) { fenster.close(); toast('Das ist zu groß. Es gehen höchstens 50 MB.'); return; }
      await daNeu({ ...rest, name: n, ort: o, mini }, [daten]);
      fenster.close(); buzz?.(10); toast(o ? `Liegt jetzt in „${daVollName(S.orte.get(o))}“` : 'Liegt jetzt in „Meine Dateien“');
    } catch (e) { knopf.disabled = false; knopf.textContent = 'Speichern'; toast(daFehler(e)); }
  } }, 'Speichern');
  const fenster = npDialog('In den Ordner', 'da-aendern', el('div', { class: 'np-in af-in' }, el('img', { src: mini, alt: 'Vorschau' }), f.knoten, knopf, el('p', { class: 'muted small' }, 'Bleibt auf diesem Gerät.')));
}
const afBild = (canvas) => async () => ({ art: 'bild', mime: 'image/jpeg', endung: '.jpg', daten: await (await blJpeg(canvas, 0.92)).arrayBuffer() });

/* ---------- Rechnung als Blatt ---------- */
// Safari sperrt Bilder, die aus HTML entstehen. Deshalb wird das Blatt unsichtbar gesetzt und Zeichen für Zeichen nachgezeichnet
function afBlatt(breite, ...inhalt) {
  const blatt = el('div', { class: 'af-blatt', style: `width:${breite}px`, 'aria-hidden': 'true' }, ...inhalt);
  document.body.append(blatt);
  try { return afMalen(blatt, Math.min(3, 2400 / breite)); } finally { blatt.remove(); }
}
function afMalen(blatt, k) {
  const r0 = blatt.getBoundingClientRect(), c = document.createElement('canvas'), x = c.getContext('2d');
  k = Math.min(k, Math.sqrt(12e6 / (r0.width * r0.height))); // sehr lange Rechnungen: das iPhone kann nur begrenzt große Bilder
  c.width = Math.round(r0.width * k); c.height = Math.round(r0.height * k);
  x.setTransform(k, 0, 0, k, 0, 0); x.fillStyle = '#fff'; x.fillRect(0, 0, r0.width + 1, r0.height + 1);
  const lauf = document.createTreeWalker(blatt, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  while (lauf.nextNode()) {
    const n = lauf.currentNode;
    if (n.nodeType === 3) { if (n.data.trim()) afText(x, n, r0); continue; }
    const r = n.getBoundingClientRect(), s = getComputedStyle(n), l = r.left - r0.left, t = r.top - r0.top;
    if (n instanceof SVGElement) { if (n instanceof SVGGeometryElement) afForm(x, n, s, r0, k); continue; }
    if (!r.width || !r.height) continue;
    if (n.tagName === 'CANVAS') { x.drawImage(n, l, t, r.width, r.height); continue; }
    if (!/^transparent$|, 0\)$/.test(s.backgroundColor)) { x.fillStyle = s.backgroundColor; x.beginPath(); if (x.roundRect) x.roundRect(l, t, r.width, r.height, parseFloat(s.borderTopLeftRadius) || 0); else x.rect(l, t, r.width, r.height); x.fill(); }
    const oben = parseFloat(s.borderTopWidth), unten = parseFloat(s.borderBottomWidth);
    if (oben) { x.fillStyle = s.borderTopColor; x.fillRect(l, t, r.width, oben); }
    if (unten) { x.fillStyle = s.borderBottomColor; x.fillRect(l, t + r.height - unten, r.width, unten); }
  }
  return c;
}
function afText(x, n, r0) {
  const s = getComputedStyle(n.parentElement), svg = n.parentElement instanceof SVGElement, teil = document.createRange(), zeilen = [];
  // Zeichen nach Zeilen sammeln, so wie der Browser den Text umgebrochen hat
  let i = 0;
  for (const z of n.data) {
    teil.setStart(n, i); teil.setEnd(n, i += z.length);
    const r = teil.getClientRects()[0]; if (!r || !r.width) continue;
    const z0 = zeilen[zeilen.length - 1];
    if (z0 && Math.abs(z0.r.top - r.top) < r.height / 2) z0.t += z; else zeilen.push({ r, t: z });
  }
  x.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; x.fillStyle = svg ? s.fill : s.color; x.textBaseline = 'alphabetic';
  const m = x.measureText('x'), auf = m.fontBoundingBoxAscent, h = auf + m.fontBoundingBoxDescent;
  zeilen.forEach(({ r, t }) => {
    const hoch = r.height / h, zug = svg || hoch > 1.3 ? hoch : 1; // hohe Klammern um einen Bruch sind in die Länge gezogen
    x.save(); x.translate(r.left - r0.left, r.top - r0.top + (zug !== 1 ? auf * zug : (r.height - h) / 2 + auf)); x.scale(svg ? zug : 1, zug); x.fillText(t.replace(/\s/g, ' '), 0, 0); x.restore();
  });
}
function afForm(x, n, s, r0, k) {
  const a = (name) => n[name].baseVal.value, form = n.tagName, p = new Path2D(form === 'path' ? n.getAttribute('d') : undefined), m = n.getScreenCTM();
  if (form === 'line') { p.moveTo(a('x1'), a('y1')); p.lineTo(a('x2'), a('y2')); } else if (form === 'circle') p.arc(a('cx'), a('cy'), a('r'), 0, 7); else if (form !== 'path') return;
  const ganz = new Path2D(); ganz.addPath(p, new DOMMatrix([m.a, m.b, m.c, m.d, m.e - r0.left, m.f - r0.top]));
  x.lineWidth = parseFloat(s.strokeWidth) * (n.getAttribute('vector-effect') ? 1 : m.a); x.lineCap = s.strokeLinecap; x.lineJoin = s.strokeLinejoin;
  if (s.fill !== 'none') { x.fillStyle = s.fill; x.fill(ganz); }
  if (s.stroke !== 'none') { x.strokeStyle = s.stroke; x.stroke(ganz); }
}

/* ---------- Rechner ---------- */
function afRechnung() {
  const { done, expr } = calc; if (!done || done.err) return;
  const f = cxForms(done.value, expr), zeig = (t) => (f.flat ? t : cxRender(t)), schritte = cxSteps(expr);
  const bild = afBlatt(620, el('div', { class: 'af-auf' }, cxRender(expr)),
    el('div', { class: 'af-erg' }, el('b', {}, `${f.rel || '='} `, zeig(f.main)), f.alt && el('span', {}, `${f.altRel} `, zeig(f.alt))),
    schritte && el('small', {}, 'Rechenweg'), schritte && el('ol', { class: 'cx-way' }, schritte.map((s) => el('li', {}, el('span', { class: 'cx-eqs' }, '= ', cxRender(s.text)), s.why && el('small', {}, s.why)))));
  afAblegen({ name: `Rechnung ${expr}`, bild, mathe: true, machen: afBild(bild) });
}
// Gleichung, System, Ungleichung und Term: das Ergebnis mit Rechenweg, ohne Knöpfe und zugeklappte Erklärungen
function afGleichung(name, aufgaben, aus) {
  const kopie = aus.cloneNode(true);
  $$('.erk-frage', kopie).forEach((b) => { $$('.ui-i', b).forEach((i) => i.remove()); b.replaceWith(...b.childNodes); });
  $$('button, [hidden], .erk-kurz', kopie).forEach((b) => b.remove());
  const bild = afBlatt(620, aufgaben.map((t) => el('div', { class: 'af-auf' }, cxRender(t))), kopie);
  afAblegen({ name: `${name} ${aufgaben.join(', ')}`, bild, mathe: true, machen: afBild(bild) });
}
function afGraph() {
  const an = graphFns().filter((g) => g && g.fn);
  if (!an.length) { toast('Gib erst eine Funktion ein'); return; }
  const { w, h } = graphSize(), c = document.createElement('canvas'), text = (g) => calc.fx[g.i].trim().replace(/^\s*([fgh]\s*\(\s*x\s*\)|y)\s*=\s*/, ''), regler = Object.entries(graphPars()).map(([n, v]) => `${n} = ${fmtNum(v)}`);
  graphMalen(c, w, h, 3, true); c.style.cssText = `display:block;width:${w}px;height:${h}px`;
  const bild = afBlatt(w + 48, c, el('div', { class: 'af-fx' }, an.map((g) => el('div', { style: `color:${g.color}` }, cxPretty(`${g.name}(x) = ${text(g)}`))), regler.length > 0 && el('small', {}, regler.join(',  ')), calc.x.gDiff && el('small', {}, 'Gestrichelt: die Ableitung')));
  afAblegen({ name: `Graph ${an.map(text).join(', ')}`, bild, mathe: true, machen: afBild(bild) });
}
