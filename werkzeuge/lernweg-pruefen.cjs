// Lernwege nachrechnen: node werkzeuge/lernweg-pruefen.cjs
// Prüft ohne Browser, ob jede Aufgabe lösbar ist: Antwort in der Auswahl, keine doppelten Antworten, Messbecher und Brüche stimmen, Gleichungen gehen auf, Zettel gibt es.
const fs = require('fs'), path = require('path'), vm = require('vm'), root = path.join(__dirname, '..');
const misch = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const ctx = vm.createContext({ console, window: { addEventListener() {} }, document: { addEventListener() {} }, fq: { mix: misch, pick: (a) => a[Math.floor(Math.random() * a.length)] }, state: { settings: {} }, currentView: '' });
const lade = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const dateien = [...lade('index.html').matchAll(/src="(lernweg[^?"]*\.js)/g)].map((x) => x[1]); // so, wie die App sie lädt
vm.runInContext(dateien.map(lade).join('\n').replace(/'use strict';/g, '') + '\nglobalThis.G = { LW, LW_ART, lwPlus, lwKuerz, lwWaageSchritte };', ctx);
global.window = {}; require('../geo-maps.js'); const KARTEN = global.window.GEO_MAPS;
const { LW, LW_ART, lwPlus, lwKuerz } = ctx.G, index = JSON.parse(lade('wissen/index.json')), fehler = new Set(), da = new Set(); let n = 0;
const f = (w, s, q, t) => fehler.add(`${w.id}/${s.id}: ${t}  ${JSON.stringify(q).slice(0, 150)}`), doppelt = (l) => new Set(l).size !== l.length;
const zahl = (t) => { const b = t.match(/^\{(\d+)\|(\d+)\}$/); return b ? b[1] / b[2] : NaN; };
// Jede Gleichung der Form {a|b} ± {c|d} = {e|f} in den Erklärungen muss stimmen
function brueche(t) { const aus = []; for (const teil of String(t || '').replace(/\*/g, '').split(/(?<=\})\s*[.,](?=\s|$)|, also |und (?=\{)/)) { if (!/=/.test(teil) || /von|x/.test(teil)) continue; const s = teil.split('=').map((x) => (x.match(/[\d{}|+−·:.,\s]+/g) || []).join('').trim()).filter((x) => /\{/.test(x) && !/[+−·:]$/.test(x)); const werte = s.map((x) => { try { return Function(`return ${x.replace(/\{([^|]+)\|([^}]+)\}/g, '(($1)/($2))').replace(/−/g, '-').replace(/·/g, '*').replace(/:/g, '/').replace(/,/g, '.').replace(/\.\s*$/, '')}`)(); } catch (e) { return NaN; } }).filter(Number.isFinite); if (werte.some((x) => Math.abs(x - werte[0]) > 1e-9)) aus.push(teil); } return aus; }
for (const w of LW) {
  if (doppelt(w.stationen.map((s) => s.id))) fehler.add(`${w.id}: doppelte Station`);
  for (const z of w.zettel) if (!index.some((x) => `${x.f}/${x.i}` === z)) fehler.add(`${w.id}: Lernzettel ${z} fehlt`);
  for (const s of w.stationen) {
    if (s.film) continue;
    for (let r = 0; r < 60; r++) for (const q of s.fragen()) {
      const k = JSON.stringify(q); if (da.has(k)) continue; da.add(k); n++;
      if (!LW_ART[q.art]) f(w, s, q, 'Spielart fehlt'); if (!q.info) f(w, s, q, 'keine Erklärung');
      if (q.art === 'wahl' && (!q.opts.includes(q.ans) || doppelt(q.opts))) f(w, s, q, 'Auswahl');
      if (q.art === 'wahl' && Number.isFinite(zahl(q.ans)) && q.opts.filter((o) => Math.abs(zahl(o) - zahl(q.ans)) < 1e-9).length > 1) f(w, s, q, 'zwei gleich große Brüche');
      if (q.art === 'korb' && !q.koerbe[q.ans]) f(w, s, q, 'Korb'); if (q.art === 'komma' && !/, /.test(q.satz)) f(w, s, q, 'kein Komma');
      if (q.art === 'finden' && (!q.teile[q.ans] || (q.fix && (doppelt(q.fix) || q.fix.includes(q.teile[q.ans]))))) f(w, s, q, 'Fehlersuche');
      if (['fangen', 'regen'].includes(q.art) && doppelt([...q.gut, ...q.schlecht])) f(w, s, q, 'Blase doppelt'); if (q.art === 'bild' && !q.bilder.some((b) => b[0] === q.ans)) f(w, s, q, 'Bild');
      if (q.art === 'raster' && (q.ans > q.felder || !Number.isInteger(q.ans) || q.felder % q.spalten)) f(w, s, q, 'Raster'); if (q.art === 'tippen' && q.num && !/^-?\d+([.,]\d+)?(\/\d+)?$/.test(q.ans)) f(w, s, q, 'Zahl');
      if (q.art === 'karte' && !KARTEN[q.karte].items.some((x) => x[0] === q.ans)) f(w, s, q, 'Ort nicht auf der Karte');
      if (q.art === 'punkte' && (!q.punkte.some((p) => p[0] === q.ans) || doppelt(q.punkte.map((p) => p[0])))) f(w, s, q, 'Stelle');
      if (q.art === 'zeit' && doppelt(q.karten.map((x) => x[1]))) f(w, s, q, 'zwei Karten mit demselben Jahr');
      if (q.art === 'memo' && (doppelt(q.paare.map((x) => x[0])) || doppelt(q.paare.map((x) => x[1])) || q.paare.length > 6)) f(w, s, q, 'Memo');
      if (q.art === 'paare' && (doppelt(q.pairs.map((x) => x[0])) || doppelt(q.pairs.map((x) => x[1])))) f(w, s, q, 'Paare doppelt');
      if (q.art === 'regler') { // mindestens eine Einstellung löst die Aufgabe, der Anfang noch nicht
        let l = [{}]; for (const r of q.regler) { const n = Math.round((r.max - r.min) / (r.schritt || 1)); l = l.flatMap((a) => Array.from({ length: n + 1 }, (_, i) => ({ ...a, [r.k]: Math.round((r.min + i * (r.schritt || 1)) * 1000) / 1000 }))); }
        if (!l.some((v) => q.pruef(v))) f(w, s, q, 'Regler nicht lösbar'); if (q.pruef(Object.fromEntries(q.regler.map((r) => [r.k, r.start])))) f(w, s, q, 'Regler schon gelöst'); for (const x of [null, 'gut', 'schlecht']) if (/NaN|undefined/.test(q.bild(l[0], x) + q.bild(l[l.length - 1], x))) f(w, s, q, 'Bild kaputt');
      }
      if (q.art === 'ordnen' && !q.satz && doppelt(q.items)) f(w, s, q, 'Reihenfolge doppelt');
      if (/NaN|undefined/.test(k)) f(w, s, q, 'kaputter Text');
      if (q.art === 'waage') { const x = (q.d - q.b) / (q.a - q.c); if (!Number.isInteger(x) || q.a <= q.c) f(w, s, q, 'Waage'); }
      if (q.art === 'becher') { const ziel = lwKuerz(q.ziel).join('/'); let l = [[0, 1]], ok = false; for (let i = 0; i < 5 && !ok; i++) { l = l.flatMap((a) => q.kellen.map((b) => lwPlus(a, b))).filter((a) => a[0] / a[1] <= 1.1); ok = l.some((a) => a.join('/') === ziel); } if (!ok) f(w, s, q, 'Becher nicht lösbar'); }
      for (const b of brueche(q.info)) f(w, s, q, `Rechnung stimmt nicht: ${b}`);
    }
  }
}
console.log(`${LW.length} Lernwege, ${LW.reduce((a, w) => a + w.stationen.length, 0)} Stationen, ${n} verschiedene Aufgaben geprüft`);
if (fehler.size) { console.log([...fehler].join('\n')); process.exit(1); } console.log('Alles in Ordnung');
