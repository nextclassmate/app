// Prüfungsmodus nachrechnen: node werkzeuge/pruefung-pruefen.cjs
// Baut jede Prüfung sehr oft und prüft ohne Browser: Punkte und Teilpunkte gehen auf, die richtige Antwort gibt volle Punktzahl, keine doppelten Antworten, keine kaputten Texte, Formeln und Zettel gibt es.
const fs = require('fs'), path = require('path'), vm = require('vm'), root = path.join(__dirname, '..'), lade = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const nichts = () => {}, ctx = vm.createContext({ console, localStorage: { getItem: () => null, setItem: nichts }, document: { addEventListener: nichts }, showView: nichts, renderUeben: nichts, S_ORTE: [], module: undefined });
const dateien = [...lade('index.html').matchAll(/src="(pruefung[^?"]*\.js)/g)].map((x) => x[1]);
vm.runInContext(dateien.map(lade).join('\n').replace(/'use strict';/g, '') + '\nglobalThis.G = { PR, prZufall, prAuto, prAlle, prAufgaben, prBrauchtMich, prPunkte, prNote, prZahlen, prMin, prPasst };', ctx);
const { PR, prZufall, prAuto, prAlle, prAufgaben, prBrauchtMich, prPunkte, prNote, prZahlen, prMin, prPasst } = ctx.G, index = JSON.parse(lade('wissen/index.json')), fehler = new Set();
const k = {}; vm.runInNewContext(lade('vendor/katex/katex.min.js'), Object.assign(k, { self: k, window: k, document: undefined })); const katex = k.katex;
const f = (p, x, a, t) => fehler.add(`${p.id}, ${x.t}: ${t}  ${String(a?.f || '').slice(0, 90)}`);
for (const p of PR) {
  const summen = new Set(), kurz = new Set();
  for (let s = 1; s <= 400; s++) {
    const l = p.aufgaben(prZufall(s * 7919)); summen.add(prAlle(l)); const kl = prAufgaben(p, true, prZufall(s * 31)); kurz.add(`${prAlle(kl)} P. in ${prMin(p, kl, prAlle(l))} Min.`);
    if (JSON.stringify(p.aufgaben(prZufall(5))) !== JSON.stringify(p.aufgaben(prZufall(5)))) f(p, { t: '-' }, null, 'nicht wiederholbar');
    for (const x of l) {
      for (const z of x.zettel || []) if (!index.some((i) => `${i.f}/${i.i}` === z)) f(p, x, null, `Lernzettel ${z} fehlt`);
      for (const a of x.a) {
        const t = JSON.stringify(a); if (/NaN|undefined|\bnull[,}\]]|Infinity/.test(t + (x.stamm || ''))) f(p, x, a, 'kaputter Text ' + (t.match(/.{30}(NaN|undefined|Infinity)/)?.[0] || ''));
        if (!a.l || !Number.isInteger(a.p) || a.p < 1) f(p, x, a, 'Lösung oder Punkte fehlen');
        if (a.art === 'wahl' && (new Set(a.o).size !== a.o.length || a.o.length < 2 || a.r < 0)) f(p, x, a, 'Auswahl doppelt');
        if (a.art === 'text' && a.k.reduce((n, [, q]) => n + q, 0) !== a.p) f(p, x, a, `Kriterien ergeben ${a.k.reduce((n, [, q]) => n + q, 0)} statt ${a.p}`);
        if (a.weg && a.weg.length >= a.p) f(p, x, a, 'zu viele Teilpunkte');
        if (a.art === 'zahl' && a.felder.some((q) => !Number.isFinite(q.w))) f(p, x, a, 'keine Zahl');
        // Richtige Antwort, gerundet so weit, wie es die Toleranz verlangt, muss volle Punkte geben. Leer gibt nichts
        const st = (q) => (!q.tol ? 9 : q.tol >= .5 ? 0 : q.tol >= .05 ? 1 : 2), gut = a.art === 'wahl' ? a.r : a.art === 'zeilen' ? a.z.map((q) => q[1]) : a.art === 'wort' ? a.felder.map((q) => q.w[0]) : a.art === 'zahl' ? a.felder.map((q) => String(+q.w.toFixed(st(q))).replace('.', ',')) : null;
        if (gut !== null && prAuto(a, gut) !== a.p) f(p, x, a, `richtige Antwort gibt ${prAuto(a, gut)} von ${a.p}: ${gut}`);
        if (prAuto(a, undefined) !== 0) f(p, x, a, 'leer gibt Punkte'); if (a.menge && prAuto(a, [...gut].reverse()) !== a.p) f(p, x, a, 'Reihenfolge');
        if (prBrauchtMich(a, undefined) && prPunkte(a, undefined, Array(20).fill(true)) > a.p) f(p, x, a, 'zu viele Punkte');
        // Die Lösung nennt das Ergebnis, das auch als richtig gilt
        if (a.art === 'zahl') { const q = (a.l + ' ' + a.f).replace(/\$|\\,|\s/g, '').replace(/\{,\}/g, ','), zn = [...q.matchAll(/-?\d+(?:,\d+)?/g)].flatMap((m) => [m[0], m[0].replace(/^-/, '')]).concat([...q.matchAll(/\\frac\{?(\d+)\}?\{?(\d+)\}?/g)].map((m) => `${m[1]}/${m[2]}`)); for (const v of a.felder) if (!zn.some((n) => prPasst(n, v))) f(p, x, a, `Ergebnis ${v.w} steht nicht in der Lösung`); }
        if (x.t === 'Vektoren' && a.f.includes('Parallelogramm')) { const P = [...(x.stamm + a.f).matchAll(/\((-?\d+)\|(-?\d+)\|(-?\d+)\)/g)].map((m) => m.slice(1).map(Number)), u = P[1].map((v, i) => v - P[0][i]), w = P[2].map((v, i) => v - P[1][i]); if (u[0] * w[1] === u[1] * w[0] && u[0] * w[2] === u[2] * w[0]) f(p, x, a, 'kein echtes Parallelogramm'); }
        if (a.art === 'zeilen' && a.z.some(([, q]) => !a.o[q])) f(p, x, a, 'Spalte fehlt');
      }
      if (s <= 40) for (const m of (JSON.parse(JSON.stringify([x.stamm || '', x.a.map((a) => [a.f, a.l, a.o || '', a.weg || '', (a.k || []).map((q) => q[0]), (a.felder || []).map((q) => q.l || ''), (a.z || []).map((q) => q[0])])])).flat(9)).join('\n').split('```').filter((_, i) => i % 2 === 0).join('').matchAll(/\$([^$\n]+)\$/g)) { try { katex.renderToString(m[1], { strict: 'ignore' }); } catch (e) { f(p, x, null, `Formel ${m[1]}`); } if (/\+ -|- -|--/.test(m[1])) f(p, x, null, `Vorzeichen ${m[1]}`); }
    }
  }
  if (summen.size > 1) fehler.add(`${p.id}: Punktsumme schwankt: ${[...summen]}`);
  console.log(`${p.id}: ${[...summen].join('/')} Punkte in ${p.min} Min. Kurz: ${[...kurz].join(' | ')}`);
}
const gleich = (a, b, t) => { if (JSON.stringify(a) !== JSON.stringify(b)) fehler.add(`${t}: ${JSON.stringify(a)}`); };
gleich(prZahlen('3,5 cm'), [3.5], 'Zahl'); gleich(prZahlen('1.234,5'), [1234.5], 'Zahl'); gleich(prZahlen('1.200'), [1.2, 1200], 'Zahl'); gleich(prZahlen('−2'), [-2], 'Zahl'); gleich(prZahlen('3/4'), [.75], 'Zahl'); gleich(prZahlen('abc'), [], 'Zahl'); gleich(prZahlen('12 %'), [12], 'Zahl'); gleich(prZahlen('5 m³'), [5], 'Zahl'); gleich(prZahlen('x=4'), [4], 'Zahl'); gleich(prZahlen('7,5 m³/h'), [7.5], 'Zahl');
gleich(prZahlen('α ≈ 22,6°'), [22.6], 'Zahl'); gleich(prZahlen('ca. 5 m'), [5], 'Zahl'); gleich(prZahlen('€ 12,50'), [12.5], 'Zahl'); gleich(prZahlen('x1 = -3'), [-3], 'Zahl');
gleich([prPasst('36 %', { w: .36 }), prPasst('36', { w: .36 }), prPasst('36 %', { w: 36, e: '%' }), prPasst('2/3', { w: 2 / 3 }), prPasst('67%', { w: 2 / 3, tol: .0067 })], [true, false, true, true, true], 'Prozent');
gleich([prNote('msa', 96, 100), prNote('msa', 95, 100), prNote('msa', 45, 100), prNote('msa', 15, 100), prNote('abi', 57, 60), prNote('abi', 27, 60), prNote('abi', 0, 60)], [1, 2, 4, 6, 15, 5, 0], 'Note');
if (fehler.size) { console.error([...fehler].join('\n')); process.exit(1); } console.log('Alles in Ordnung.');
