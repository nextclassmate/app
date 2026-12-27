// Lernwege nachrechnen: node werkzeuge/lernweg-pruefen.cjs
// Prüft ohne Browser, ob jede Aufgabe lösbar ist: Antwort in der Auswahl, keine doppelten Antworten, Messbecher und Brüche stimmen, Gleichungen gehen auf, Zettel gibt es.
const fs = require('fs'), path = require('path'), vm = require('vm'), root = path.join(__dirname, '..');
const misch = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const ctx = vm.createContext({ console, window: { addEventListener() {} }, document: { addEventListener() {} }, fq: { mix: misch, pick: (a) => a[Math.floor(Math.random() * a.length)] }, state: { settings: {} }, currentView: '' });
const lade = (f) => fs.readFileSync(path.join(root, f), 'utf8');
vm.runInContext(['lernweg.js', 'lernweg-spiele.js', 'lernweg-mathe.js', 'lernweg-deutsch.js', 'lernweg-englisch.js', 'lernweg-bio.js'].map(lade).join('\n').replace(/'use strict';/g, '') + '\nglobalThis.G = { LW, LW_ART, lwPlus, lwKuerz, lwWaageSchritte };', ctx);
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
      if (q.art === 'waage') { const x = (q.d - q.b) / (q.a - q.c); if (!Number.isInteger(x) || q.a <= q.c) f(w, s, q, 'Waage'); }
      if (q.art === 'becher') { const ziel = lwKuerz(q.ziel).join('/'); let l = [[0, 1]], ok = false; for (let i = 0; i < 5 && !ok; i++) { l = l.flatMap((a) => q.kellen.map((b) => lwPlus(a, b))).filter((a) => a[0] / a[1] <= 1.1); ok = l.some((a) => a.join('/') === ziel); } if (!ok) f(w, s, q, 'Becher nicht lösbar'); }
      for (const b of brueche(q.info)) f(w, s, q, `Rechnung stimmt nicht: ${b}`);
    }
  }
}
console.log(`${LW.length} Lernwege, ${LW.reduce((a, w) => a + w.stationen.length, 0)} Stationen, ${n} verschiedene Aufgaben geprüft`);
if (fehler.size) { console.log([...fehler].join('\n')); process.exit(1); } console.log('Alles in Ordnung');
