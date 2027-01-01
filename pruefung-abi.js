/* NextClassmate – Prüfungsmodus: Mathe im Abitur, Grundkurs und Leistungskurs. Aufbau in pruefung.js, Hilfen in pruefung-mathe.js. Alle Aufgaben sind selbst geschrieben. */
'use strict';
const PR_A = 'Teil A, ohne Hilfsmittel', PR_B = 'Teil B, mit Hilfsmitteln';
const prNcr = (n, k) => { let x = 1; for (let i = 1; i <= k; i++) x = x * (n - k + i) / i; return x; };
const prBin = (n, p, k) => prNcr(n, k) * p ** k * (1 - p) ** (n - k), prBinS = (n, p, k) => { let s = 0; for (let i = 0; i <= k; i++) s += prBin(n, p, i); return s; };
// Normalverteilung: Fläche mit der Simpsonregel, Umkehrung durch Halbieren
const prPhi = (z) => { const N = 400, h = z / N, f = (x) => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI); let s = f(0) + f(z); for (let i = 1; i < N; i++) s += (i % 2 ? 4 : 2) * f(i * h); return .5 + s * h / 3; };
const prPhiUm = (p) => { let a = -6, b = 6; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (prPhi(m) < p) a = m; else b = m; } return (a + b) / 2; };
const prV3 = (v) => `\\begin{pmatrix} ${v.join(' \\\\ ')} \\end{pmatrix}`;
const PR_MITTEL = 'Teil A ohne Taschenrechner und Formelsammlung. In Teil B ist beides erlaubt.';

prNeu({
  id: 'abi-mathe-gk', art: 'abi', fach: 'mathe', titel: 'Mathe, Grundkurs', sub: 'Teil A ohne Hilfsmittel, Teil B mit Taschenrechner', min: 170,
  hinweis: 'Analysis, Geometrie und Stochastik, erst vier kurze Aufgaben ohne Hilfsmittel und dann drei größere.', mittel: PR_MITTEL,
  echt: 'In Brandenburg dauert die echte Prüfung 285 Minuten, spätestens nach 100 Minuten gibst du Teil A ab. Diese hier ist kürzer, das Tempo ist ähnlich.',
  aufgaben: (r) => [pragKubisch, pragIntegral, pragVektor, pragZufall, prbMedikament, prbZelt, prbBinomial].map((f) => f(r)),
});
prNeu({
  id: 'abi-mathe-lk', art: 'abi', fach: 'mathe', titel: 'Mathe, Leistungskurs', sub: 'Teil A ohne Hilfsmittel, Teil B mit Taschenrechner', min: 165,
  hinweis: 'Analysis, Geometrie und Stochastik auf erhöhtem Niveau, mit Funktionenschar, Ebenen und Hypothesentest.', mittel: PR_MITTEL,
  echt: 'In Brandenburg dauert die echte Prüfung 330 Minuten, spätestens nach 110 Minuten gibst du Teil A ab. Diese hier ist kürzer, das Tempo ist ähnlich.',
  aufgaben: (r) => [pralSchar, pralFlaeche, pralEbene, pralWissen, prblZufluss, prblSonne, prblTest].map((f) => f(r)),
});

/* ---------- Grundkurs, Teil A ---------- */
function pragKubisch(r) {
  const a = r.z(1, 3), c = r.w([-2, 1, 3, 4]), k = 3 * a * a;
  return { t: 'Funktion dritten Grades', teil: PR_A, zettel: ['mathe/kurvendiskussion', 'mathe/ganzrationale-funktionen'], stamm: `Gegeben ist die Funktion $f$ mit $f(x) = x^3 - ${k}x${prG(c)}$.`, a: [
    { art: 'zahl', minus: true, menge: true, f: 'Bestimme die Extremstellen von $f$.', felder: [{ l: '$x =$', w: -a }, { l: '$x =$', w: a }], p: 2, weg: [`Richtig abgeleitet und gleich null gesetzt: $3x^2 - ${k} = 0$`], l: `$f'(x) = 3x^2 - ${k} = 0$ ergibt $x^2 = ${a * a}$, also $x = -${a}$ und $x = ${a}$.` },
    r.wahl('Welcher Extrempunkt ist der Hochpunkt?', ['Der mit der kleineren x-Koordinate', 'Der mit der größeren x-Koordinate', 'Es gibt keinen Hochpunkt'], 1, `$f''(x) = 6x$ und $f''(-${a}) = -${6 * a} < 0$, dort ist der Hochpunkt.`),
    { art: 'zahl', minus: true, f: 'Welche Steigung hat die Tangente an den Graphen an der Stelle $x = 0$?', felder: [{ l: '$m =$', w: -k }], p: 1, l: `$f'(0) = -${k}$.` },
    { art: 'zahl', minus: true, f: 'Gib den Wendepunkt $W(x|y)$ an.', felder: [{ l: '$x =$', w: 0 }, { l: '$y =$', w: c }], p: 1, l: `$f''(x) = 6x = 0$ ergibt $x = 0$. Mit $f(0) = ${c}$ ist $W(0|${c})$.` },
  ] };
}
function pragIntegral(r) {
  const k = r.w([3, 6]), m = r.w([1, 2, 4]), b = r.w([1, 2, 3]), v = k / 3 * b ** 3 + m * b, u = r.w([3, 4, 5, 6]);
  return { t: 'Integral', teil: PR_A, zettel: ['mathe/integralrechnung'], a: [
    { art: 'zahl', f: `Berechne $\\int_0^{${b}} (${k}x^2 + ${m})\\, dx$.`, felder: [{ w: v }], p: 2, weg: [`Eine richtige Stammfunktion: $${k / 3 === 1 ? '' : k / 3}x^3 + ${m === 1 ? '' : m}x$`], l: `$\\left[${k / 3 === 1 ? '' : k / 3}x^3 + ${m === 1 ? '' : m}x\\right]_0^{${b}} = ${prT(v)}$.` },
    { art: 'zahl', f: `Für welche positive Zahl $u$ gilt $\\int_0^u 2x\\, dx = ${u * u}$?`, felder: [{ l: '$u =$', w: u }], p: 2, weg: ['Integral ausgerechnet: $u^2$'], l: `$\\int_0^u 2x\\, dx = u^2 = ${u * u}$, und weil $u$ positiv ist, gilt $u = ${u}$.` },
    r.wahl('$F$ ist eine Stammfunktion von $f$. Welche Aussage stimmt immer?', ['Auch $F(x) + 5$ ist eine Stammfunktion von $f$.', '$F$ hat dieselben Nullstellen wie $f$.', '$F$ ist überall positiv.', 'Es gibt keine andere Stammfunktion.'], 1, 'Eine Konstante fällt beim Ableiten weg.'),
  ] };
}
function pragVektor(r) {
  const A = [r.z(0, 3), r.z(-2, 2), r.z(0, 3)], ab = r.w([[2, 1, 2], [1, 2, 2], [2, 2, 1]]), B = A.map((x, i) => x + ab[i]), t = r.w([1, 2, 3, 4]), u = r.w([1, 2]), v = r.w([-2, 1, 3]), w = -(u * t + v); // (u|v|1)·(t|1|w) = 0
  let D; do D = [r.z(1, 4), r.z(1, 4), r.z(1, 4)]; while (D[0] * ab[1] === D[1] * ab[0] && D[0] * ab[2] === D[2] * ab[0]); // nicht parallel zu AB
  return { t: 'Vektoren', teil: PR_A, zettel: ['mathe/vektoren'], stamm: `Gegeben sind die Punkte $A(${A.join('|')})$ und $B(${B.join('|')})$.`, a: [
    { art: 'zahl', f: 'Wie lang ist die Strecke $AB$?', felder: [{ w: 3 }], p: 1, l: `$\\overrightarrow{AB} = ${prV3(ab)}$ und $\\sqrt{${ab.map((x) => `${x}^2`).join(' + ')}} = 3$.` },
    { art: 'zahl', minus: true, f: `Für welche Zahl $t$ sind $${prV3([u, v, 1])}$ und $${prV3(['t', 1, w])}$ orthogonal?`, felder: [{ l: '$t =$', w: t }], p: 2, weg: ['Skalarprodukt gleich null gesetzt'], l: `$${u === 1 ? '' : u}t${prG(v)}${prG(w)} = 0$ ergibt $t = ${t}$.` },
    { art: 'zahl', minus: true, f: `Mit $C(${D.map((x, i) => x + B[i]).join('|')})$ entsteht das Parallelogramm $ABCD$. Gib die Koordinaten von $D$ an.`, felder: ['x', 'y', 'z'].map((n, i) => ({ l: `$${n} =$`, w: A[i] + D[i] })), p: 2, weg: ['Ansatz $\\overrightarrow{OD} = \\overrightarrow{OA} + \\overrightarrow{BC}$'], l: `$\\overrightarrow{BC} = ${prV3(D)}$. An $A$ angelegt ergibt sich $D(${A.map((x, i) => x + D[i]).join('|')})$.` },
  ] };
}
function pragZufall(r) {
  const p1 = r.w([0.2, 0.3]), p2 = r.w([0.4, 0.3]), p3 = +(1 - p1 - p2 - 0.1).toFixed(1), x = r.w([[0, 1, 2, 5], [0, 2, 4, 10]]), e = x[1] * p2 + x[2] * p3 + x[3] * 0.1, n = r.w([5, 6, 8]), q = r.w([[1, 4], [1, 5], [1, 3]]);
  return { t: 'Zufallsgröße', teil: PR_A, zettel: ['mathe/wahrscheinlichkeit', 'mathe/binomialverteilung'], stamm: `Die Zufallsgröße $X$ gibt an, wie viele Euro ein Los gewinnt.\n\n| $X$ | ${x.join(' | ')} |\n|---|---|---|---|---|\n| $P$ | ${prK(p1)} | ${prK(p2)} | $a$ | 0,1 |`, a: [
    { art: 'zahl', f: 'Bestimme $a$.', felder: [{ l: '$a =$', w: p3 }], p: 1, l: `Alle Wahrscheinlichkeiten ergeben zusammen 1, also $a = ${prT(p3)}$.` },
    { art: 'zahl', f: 'Berechne den Erwartungswert von $X$.', felder: [{ l: '$E(X) =$', e: '€', w: e }], p: 2, weg: ['Werte mit ihren Wahrscheinlichkeiten malgenommen und addiert'], l: `$${x[1]} \\cdot ${prT(p2)} + ${x[2]} \\cdot ${prT(p3)} + ${x[3]} \\cdot 0{,}1 = ${prT(e)}$.` },
    r.wahl(`Bei einem Spiel gewinnt man mit der Wahrscheinlichkeit $\\frac{${q[0]}}{${q[1]}}$. Welcher Term gibt an, wie wahrscheinlich genau 2 Gewinne bei ${n} Spielen sind?`, [`$\\binom{${n}}{2} \\cdot \\left(\\frac{1}{${q[1]}}\\right)^2 \\cdot \\left(\\frac{${q[1] - 1}}{${q[1]}}\\right)^{${n - 2}}$`, `$\\left(\\frac{1}{${q[1]}}\\right)^2 \\cdot \\left(\\frac{${q[1] - 1}}{${q[1]}}\\right)^{${n - 2}}$`, `$\\binom{${n}}{2} \\cdot \\left(\\frac{1}{${q[1]}}\\right)^{${n - 2}} \\cdot \\left(\\frac{${q[1] - 1}}{${q[1]}}\\right)^{2}$`, `$2 \\cdot \\frac{1}{${q[1]}}$`], 2, `Bernoulli-Formel: Es gibt $\\binom{${n}}{2}$ Möglichkeiten, wann die 2 Gewinne kommen, dazu 2 Gewinne und ${n - 2} Nieten.`),
  ] };
}

/* ---------- Grundkurs, Teil B ---------- */
function prbMedikament(r) {
  const b = r.w([0.5, 0.25, 0.2]), a = r.w([8, 10, 12]), t1 = r.w([1, 2, 3]), f = (t) => a * t * Math.exp(-b * t), tm = 1 / b, T = r.w([6, 8, 10]), F = (t) => -(a / b) * (t + 1 / b) * Math.exp(-b * t), mw = (F(T) - F(0)) / T, B = prT(b), tw = 2 / b;
  const e1 = `e^{-${B}t}`;
  return { t: 'Medikament im Blut', teil: PR_B, zettel: ['mathe/e-funktion-und-ln', 'mathe/kurvendiskussion', 'mathe/integralrechnung'],
    stamm: `Die Funktion $f$ mit $f(t) = ${a}t \\cdot ${e1}$ beschreibt vereinfacht, wie viel Wirkstoff ein Medikament im Blut hat. $t$ ist die Zeit in Stunden nach der Einnahme, $f(t)$ die Konzentration in mg pro Liter.\n\n\`\`\`graph\nx: 0..${Math.round(tm * 6)}\ny: 0..${Math.ceil(f(tm) * 1.15)}\nxname: t in h\nyname: f(t)\nf: ${a}*x*exp(-${b}*x)\n\`\`\``, a: [
      { art: 'zahl', f: `Wie hoch ist die Konzentration nach ${t1} ${t1 === 1 ? 'Stunde' : 'Stunden'}? Runde auf zwei Stellen nach dem Komma.`, felder: [{ e: 'mg/l', w: f(t1), tol: 0.011 }], p: 1, l: `$f(${t1}) = ${a * t1} \\cdot e^{-${prT(b * t1)}} \\approx ${prT(f(t1), 2)}$.` },
      r.wahl("Welche Ableitung ist richtig?", [`$f'(t) = ${a}(1 - ${B}t) \\cdot ${e1}$`, `$f'(t) = -${prT(a * b)}t \\cdot ${e1}$`, `$f'(t) = ${a} \\cdot ${e1}$`, `$f'(t) = ${a}(1 + ${B}t) \\cdot ${e1}$`], 2, `Produktregel und Kettenregel: $${a} \\cdot ${e1} + ${a}t \\cdot (-${B}) \\cdot ${e1} = ${a}(1 - ${B}t) \\cdot ${e1}$.`),
      { art: 'zahl', f: 'Wann ist die Konzentration am höchsten, und wie hoch ist sie dann? Runde auf zwei Stellen nach dem Komma.', felder: [{ l: '$t =$', e: 'h', w: tm, tol: 0.006 }, { e: 'mg/l', w: f(tm), tol: 0.011 }], p: 4, weg: ["$f'(t) = 0$ angesetzt", `$t = ${prT(tm)}$ berechnet`, 'Begründet, dass es ein Hochpunkt ist (Vorzeichenwechsel oder zweite Ableitung)'], l: `$f'(t) = 0$, wenn $1 - ${B}t = 0$, denn $${e1}$ wird nie null. Also $t = ${prT(tm)}$. Davor ist $f'$ positiv, danach negativ, also ein Hochpunkt. $f(${prT(tm)}) \\approx ${prT(f(tm), 2)}$ mg/l.` },
      { art: 'zahl', f: 'Zu welchem Zeitpunkt nimmt die Konzentration am stärksten ab?', felder: [{ l: '$t =$', e: 'h', w: tw, tol: 0.006 }], p: 3, weg: ['Erkannt, dass die Wendestelle gesucht ist', `Zweite Ableitung richtig: $f''(t) = ${a}(${prT(b * b)}t - ${prT(2 * b)}) \\cdot ${e1}$`], l: `Gesucht ist die Wendestelle. $f''(t) = ${a}(${prT(b * b)}t - ${prT(2 * b)}) \\cdot ${e1} = 0$ ergibt $t = ${prT(tw)}$.` },
      { art: 'text', f: 'Wie verhält sich $f(t)$ für $t \\to \\infty$? Beschreibe, was das für das Medikament bedeutet.', p: 2, k: [['$f(t)$ geht gegen 0.', 1], ['Der Wirkstoff wird mit der Zeit fast vollständig abgebaut.', 1]], l: '$f(t)$ nähert sich 0, weil die e-Funktion schneller fällt als $t$ wächst. Nach langer Zeit ist also praktisch kein Wirkstoff mehr im Blut. Im Modell wird die Null nie ganz erreicht.' },
      { art: 'text', f: `Zeige, dass $F(t) = -${prT(a / b)}(t + ${prT(1 / b)}) \\cdot ${e1}$ eine Stammfunktion von $f$ ist.`, p: 3, k: [["Idee: $F'(t) = f(t)$ nachrechnen", 1], ['Produkt- und Kettenregel richtig angewendet', 1], ['Sauber bis $f(t)$ zusammengefasst', 1]], l: `$F'(t) = -${prT(a / b)} \\cdot ${e1} - ${prT(a / b)}(t + ${prT(1 / b)}) \\cdot (-${B}) \\cdot ${e1} = \\left(-${prT(a / b)} + ${a}t + ${prT(a / b)}\\right) \\cdot ${e1} = ${a}t \\cdot ${e1} = f(t)$.` },
      { art: 'zahl', f: `Wie hoch ist die mittlere Konzentration in den ersten ${T} Stunden? Benutze $F$ und runde auf zwei Stellen nach dem Komma.`, felder: [{ e: 'mg/l', w: mw, tol: 0.011 }], p: 3, weg: [`Richtig angesetzt: $\\frac{1}{${T}} \\int_0^{${T}} f(t)\\, dt$`, `$F(${T}) - F(0)$ richtig eingesetzt`], l: `$\\frac{1}{${T}} \\cdot (F(${T}) - F(0)) = \\frac{1}{${T}} \\cdot (${prT(F(T), 2)} + ${prT(-F(0), 2)}) \\approx ${prT(mw, 2)}$ mg/l.` },
    ] };
}
function prbZelt(r) {
  const s = r.w([4, 6, 8]), h = r.w([3, 4, 5]), kante = Math.sqrt(s * s / 2 + h * h), w = prGrad(Math.atan(2 * h / s)), d = h * s / Math.sqrt(4 * h * h + s * s), S = [s / 2, s / 2, h];
  return { t: 'Pyramidenzelt', teil: PR_B, zettel: ['mathe/ebenen', 'mathe/abstaende-und-winkel', 'mathe/vektoren'], stamm: `Ein Zelt hat die Form einer Pyramide. Der Boden ist das Quadrat $A(0|0|0)$, $B(${s}|0|0)$, $C(${s}|${s}|0)$, $D(0|${s}|0)$. Die Spitze ist $S(${S.join('|')})$. Eine Einheit ist ein Meter.`,
    bild: prSvg(170, '<path d="M50 130L190 150L280 110L160 20Z M190 150L160 20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/><path d="M50 130L140 92L280 110M140 92L160 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="5 5"/><text x="36" y="136">A</text><text x="192" y="167">B</text><text x="286" y="112">C</text><text x="126" y="90">D</text><text x="156" y="13">S</text>', 'Pyramide mit quadratischer Grundfläche'), a: [
      { art: 'zahl', f: 'Wie lang ist die Zeltstange $BS$? Runde auf zwei Stellen nach dem Komma.', felder: [{ e: 'm', w: kante, tol: 0.011 }], p: 2, weg: [`$\\overrightarrow{BS} = ${prV3([-s / 2, s / 2, h])}$ bestimmt`], l: `$|\\overrightarrow{BS}| = \\sqrt{(-${s / 2})^2 + ${s / 2}^2 + ${h}^2} \\approx ${prT(kante, 2)}$ m.` },
      r.wahl('Welche Gleichung beschreibt die Ebene durch $A$, $B$ und $S$?', [`$${2 * h}y - ${s}z = 0$`, `$${2 * h}y + ${s}z = 0$`, s === 2 * h ? `$${s}x - ${2 * h}z = 0$` : `$${s}y - ${2 * h}z = 0$`, `$${2 * h}y - ${s}z = ${s}$`], 2, `Alle drei Punkte müssen die Gleichung erfüllen. Bei $S$: $${2 * h} \\cdot ${s / 2} - ${s} \\cdot ${h} = 0$. Bei $A$ und $B$ sind $y$ und $z$ null.`),
      { art: 'zahl', f: 'Unter welchem Winkel steht die Zeltwand $ABS$ zum Boden? Runde auf eine Stelle nach dem Komma.', felder: [{ e: '°', w, tol: 0.11 }], p: 3, weg: ['Normalenvektoren von Wand und Boden bestimmt, oder ein passendes rechtwinkliges Dreieck gefunden', 'Richtigen Ansatz für den Winkel aufgestellt'], l: `Im Dreieck aus Höhe und halber Seitenlänge gilt $\\tan \\varphi = \\frac{${h}}{${s / 2}}$, also $\\varphi \\approx ${prT(w, 1)}°$. Mit Normalenvektoren kommt dasselbe heraus.` },
      { art: 'zahl', f: 'Wie viel Kubikmeter Luft passen ins Zelt? Runde auf eine Stelle nach dem Komma.', felder: [{ e: 'm³', w: s * s * h / 3, tol: 0.051 }], p: 2, weg: ['Formel $V = \\frac13 \\cdot G \\cdot h$ richtig eingesetzt'], l: `$V = \\frac13 \\cdot ${s}^2 \\cdot ${h} \\approx ${prT(s * s * h / 3, 1)}\\ \\text{m}^3$.` },
      { art: 'zahl', f: `In der Mitte des Bodens, im Punkt $M(${s / 2}|${s / 2}|0)$, steht eine Lampe. Wie weit ist sie von der Wand $ABS$ entfernt? Runde auf zwei Stellen nach dem Komma.`, felder: [{ e: 'm', w: d, tol: 0.011 }], p: 2, weg: ['Abstandsformel (Hessesche Normalenform) oder Lotfußpunkt angesetzt'], l: `$d = \\frac{|${2 * h} \\cdot ${s / 2} - ${s} \\cdot 0|}{\\sqrt{${2 * h}^2 + ${s}^2}} \\approx ${prT(d, 2)}$ m.` },
    ] };
}
function prbBinomial(r) {
  const n = r.w([20, 25, 30]), p = r.w([0.3, 0.4, 0.2]), k = Math.round(n * p) - 1, m = r.w([0.1, 0.05, 0.2]), nn = Math.ceil(Math.log(.05) / Math.log(1 - m)), J = r.w([40, 60]), jb = r.w([70, 80]), nb = r.w([30, 40]), ges = J / 100 * jb + (100 - J) / 100 * nb, bed = J / 100 * jb / ges * 100, proz = (x) => prT(100 * x, 1);
  return { t: 'Fahrrad und Schule', teil: PR_B, zettel: ['mathe/binomialverteilung', 'mathe/vierfeldertafel'], stamm: `An einer erfundenen Schule kommen ${prK(p * 100)} % der Schülerinnen und Schüler mit dem Fahrrad. ${n} Personen werden zufällig ausgewählt. $X$ zählt, wie viele davon mit dem Fahrrad kommen, und ist binomialverteilt.`, a: [
    { art: 'zahl', f: `Wie wahrscheinlich ist es, dass genau ${k} mit dem Fahrrad kommen? ${prTon}`, felder: [{ e: '%', w: 100 * prBin(n, p, k), tol: 0.11 }], p: 2, weg: ['Bernoulli-Formel richtig eingesetzt'], l: `$P(X = ${k}) = \\binom{${n}}{${k}} \\cdot ${prT(p)}^{${k}} \\cdot ${prT(1 - p)}^{${n - k}} \\approx ${proz(prBin(n, p, k))}\\,\\%$.` },
    { art: 'zahl', f: `Wie wahrscheinlich ist es, dass höchstens ${k} mit dem Fahrrad kommen? ${prTon}`, felder: [{ e: '%', w: 100 * prBinS(n, p, k), tol: 0.11 }], p: 2, weg: [`Erkannt: $P(X \\leq ${k})$, alle Werte von 0 bis ${k} aufsummiert`], l: `$P(X \\leq ${k}) \\approx ${proz(prBinS(n, p, k))}\\,\\%$.` },
    { art: 'zahl', f: 'Berechne Erwartungswert und Standardabweichung von $X$. Runde auf zwei Stellen nach dem Komma.', felder: [{ l: '$\\mu =$', w: n * p, tol: 0.006 }, { l: '$\\sigma =$', w: Math.sqrt(n * p * (1 - p)), tol: 0.011 }], p: 2, l: `$\\mu = ${n} \\cdot ${prT(p)} = ${prT(n * p)}$ und $\\sigma = \\sqrt{${n} \\cdot ${prT(p)} \\cdot ${prT(1 - p)}} \\approx ${prT(Math.sqrt(n * p * (1 - p)), 2)}$.` },
    { art: 'zahl', f: `${J} % der Radfahrenden sind in der Sekundarstufe I, von ihnen tragen ${jb} % einen Helm. Bei den übrigen Radfahrenden sind es ${nb} %. Jemand kommt mit Helm auf dem Fahrrad. Wie wahrscheinlich ist diese Person in der Sekundarstufe I? ${prTon}`, felder: [{ e: '%', w: bed, tol: 0.11 }], p: 3, weg: [`Anteil mit Helm insgesamt berechnet: ${prK(ges)} %`, 'Bedingte Wahrscheinlichkeit richtig angesetzt'], l: `Mit Helm insgesamt: $${prT(J / 100)} \\cdot ${prT(jb / 100)} + ${prT(1 - J / 100)} \\cdot ${prT(nb / 100)} = ${prT(ges / 100)}$. Gesucht ist $\\frac{${prT(J / 100 * jb / 100)}}{${prT(ges / 100)}} \\approx ${prT(bed, 1)}\\,\\%$.` },
    { art: 'zahl', f: `${prK(m * 100)} % kommen mit dem Roller. Wie viele Personen muss man mindestens auswählen, damit mit mindestens 95 % Wahrscheinlichkeit wenigstens eine davon mit dem Roller kommt?`, felder: [{ l: '$n =$', w: nn }], p: 2, weg: [`Richtig angesetzt: $1 - ${prT(1 - m)}^n \\geq 0{,}95$`], l: `$${prT(1 - m)}^n \\leq 0{,}05$, also $n \\geq \\frac{\\ln 0{,}05}{\\ln ${prT(1 - m)}} \\approx ${prT(Math.log(.05) / Math.log(1 - m), 2)}$. Man braucht mindestens ${nn} Personen.` },
  ] };
}

/* ---------- Leistungskurs, Teil A ---------- */
function pralSchar(r) {
  const c = r.w([1, 2, 3]), k = r.z(2, 5), C = c === 1 ? '' : c;
  return { t: 'Funktionenschar', teil: PR_A, zettel: ['mathe/kurvendiskussion', 'mathe/quadratische-funktionen'], stamm: `Für jede reelle Zahl $k$ ist $f_k(x) = x^2 - 2kx + ${C}k$ gegeben.`, a: [
    { art: 'zahl', minus: true, f: `Gib den Tiefpunkt von $f_{${k}}$ an.`, felder: [{ l: '$x =$', w: k }, { l: '$y =$', w: c * k - k * k }], p: 2, l: `$f_k'(x) = 2x - 2k = 0$ ergibt $x = k$. $f_{${k}}(${k}) = ${k * k} - ${2 * k * k} + ${c * k} = ${c * k - k * k}$, also $T(${k}|${c * k - k * k})$.` },
    r.wahl('Auf welcher Kurve liegen die Tiefpunkte aller Graphen der Schar?', [`$y = -x^2 + ${C}x$`, `$y = x^2 - ${C}x$`, `$y = -x^2 - ${C}x$`, `$y = -${C === '' ? 2 : 2 * c}x + ${c}$`], 2, `Der Tiefpunkt ist $T_k(k|${C}k - k^2)$. Mit $x = k$ folgt $y = ${C}x - x^2$.`),
    { art: 'zahl', f: 'Alle Graphen der Schar gehen durch einen gemeinsamen Punkt. Gib seine x-Koordinate an.', felder: [{ l: '$x =$', w: c / 2 }], p: 1, l: `$x^2 + k(${c} - 2x)$ hängt nicht von $k$ ab, wenn $${c} - 2x = 0$, also $x = ${prT(c / 2)}$.` },
  ] };
}
function pralFlaeche(r) {
  const a = r.w([3, 6]), k = r.w([2, 3, 4]);
  return { t: 'Fläche und Ableitung', teil: PR_A, zettel: ['mathe/integralrechnung', 'mathe/ableitungsregeln'], a: [
    { art: 'zahl', f: `Die Parabel $y = x^2$ und die Gerade $y = ${a}x$ schließen eine Fläche ein. Wie groß ist sie?`, felder: [{ e: 'FE', w: a ** 3 / 6 }], p: 3, weg: [`Schnittstellen $0$ und $${a}$ bestimmt`, `Integral aufgestellt: $\\int_0^{${a}} (${a}x - x^2)\\, dx$`], l: `$\\int_0^{${a}} (${a}x - x^2)\\, dx = \\left[\\frac{${a}}{2}x^2 - \\frac13 x^3\\right]_0^{${a}} = ${prT(a ** 3 / 2)} - ${a ** 3 / 3} = ${prT(a ** 3 / 6)}$.` },
    r.wahl(`Welche Ableitung hat $g(x) = \\ln(x^2 + ${k})$?`, [`$g'(x) = \\frac{2x}{x^2 + ${k}}$`, `$g'(x) = \\frac{1}{x^2 + ${k}}$`, `$g'(x) = \\frac{1}{2x}$`, `$g'(x) = 2x \\cdot \\ln(x^2 + ${k})$`], 2, `Kettenregel: äußere Ableitung $\\frac{1}{x^2 + ${k}}$ mal innere Ableitung $2x$.`),
  ] };
}
function pralEbene(r) {
  const d = r.w([9, 12, 15, 18]), t = r.w([1, 2]), P = r.w([[1, 0, 1], [0, 1, 1], [1, 1, 0]]), n = [1, 2, 2], rest = d - P.reduce((s, x, i) => s + x * n[i], 0), v = [rest / t % 2 ? 1 : 2, 0, 0]; v[1] = r.w([0, 1]); v[2] = (rest / t - v[0] - 2 * v[1]) / 2;
  const S = P.map((x, i) => x + t * v[i]), ganz = Number.isInteger(v[2]); if (!ganz) return pralEbene(r);
  return { t: 'Ebene und Gerade', teil: PR_A, zettel: ['mathe/ebenen', 'mathe/geraden-im-raum', 'mathe/abstaende-und-winkel'], stamm: `Gegeben sind die Ebene $E: x + 2y + 2z = ${d}$ und die Gerade $g: \\vec{x} = ${prV3(P)} + s \\cdot ${prV3(v)}$.`, a: [
    { art: 'zahl', f: 'Welchen Abstand hat der Ursprung von $E$?', felder: [{ w: d / 3 }], p: 2, weg: ['Betrag des Normalenvektors berechnet: 3'], l: `$\\frac{|0 - ${d}|}{\\sqrt{1 + 4 + 4}} = ${d / 3}$.` },
    { art: 'zahl', minus: true, f: 'Bestimme den Schnittpunkt von $g$ und $E$.', felder: ['x', 'y', 'z'].map((x, i) => ({ l: `$${x} =$`, w: S[i] })), p: 3, weg: ['Gerade in die Ebenengleichung eingesetzt', `$s = ${t}$ berechnet`], l: `Einsetzen ergibt $${d - rest} + ${v.reduce((s, x, i) => s + x * n[i], 0)}s = ${d}$, also $s = ${t}$ und der Schnittpunkt $(${S.join('|')})$.` },
  ] };
}
function pralWissen(r) {
  const g = r.w([6, 12, 18]);
  return { t: 'Stochastik ohne Rechner', teil: PR_A, zettel: ['mathe/hypothesentests', 'mathe/normalverteilung', 'mathe/wahrscheinlichkeit'], a: [
    r.zeilen('Richtig oder falsch?', ['Richtig', 'Falsch'], [['Ein Fehler 1. Art heißt: Man verwirft die Nullhypothese, obwohl sie stimmt.', 0, 'Beim Fehler 1. Art wird eine wahre Nullhypothese verworfen.'], ['Wird die Nullhypothese nicht verworfen, ist sie damit bewiesen.', 1, 'Ein Test beweist nichts, er zeigt nur, ob die Daten stark gegen die Hypothese sprechen.'], r.w([['Bei einer größeren Standardabweichung wird die Glockenkurve breiter und flacher.', 0, 'Mit größerem $\\sigma$ streuen die Werte mehr, die Kurve wird breiter und flacher.'], ['Die Glockenkurve ist symmetrisch zum Erwartungswert.', 0, 'Links und rechts vom Erwartungswert sieht die Glockenkurve gleich aus.']])], 3),
    { art: 'zahl', f: `Bei einem Würfelspiel bekommt man bei einer Sechs ${g} €, sonst nichts. Welcher Einsatz macht das Spiel fair?`, felder: [{ e: '€', w: g / 6 }], p: 2, weg: ['Ansatz: Einsatz gleich Erwartungswert der Auszahlung'], l: `$\\frac16 \\cdot ${g} = ${g / 6}$. Bei ${g / 6} € Einsatz ist das Spiel fair.` },
  ] };
}

/* ---------- Leistungskurs, Teil B ---------- */
function prblZufluss(r) {
  const b = r.w([0.5, 0.4, 0.25]), a = r.w([4, 6, 8]), f = (t) => a * t * t * Math.exp(-b * t), tm = 2 / b, w1 = (2 - Math.SQRT2) / b, w2 = (2 + Math.SQRT2) / b, F = (t) => -a * Math.exp(-b * t) * (t * t / b + 2 * t / b ** 2 + 2 / b ** 3), T = r.w([5, 6, 8]), v = F(T) - F(0), B = prT(b), ex = `e^{-${B}t}`, q1 = prT(1 / b), q2 = prT(2 / b ** 2), q3 = prT(2 / b ** 3);
  return { t: 'Regen füllt das Becken', teil: PR_B, zettel: ['mathe/e-funktion-und-ln', 'mathe/kurvendiskussion', 'mathe/integralrechnung'],
    stamm: `Nach einem Gewitter fließt Wasser in ein leeres Rückhaltebecken. Die Funktion $f$ mit $f(t) = ${a}t^2 \\cdot ${ex}$ beschreibt vereinfacht, wie schnell. $t$ ist die Zeit in Stunden, $f(t)$ der Zufluss in m³ pro Stunde.\n\n\`\`\`graph\nx: 0..${Math.round(tm * 3.5)}\ny: 0..${Math.ceil(f(tm) * 1.15)}\nxname: t in h\nyname: f(t)\nf: ${a}*x^2*exp(-${b}*x)\n\`\`\``, a: [
      { art: 'zahl', f: 'Wann ist der Zufluss am größten, und wie groß ist er dann? Runde auf eine Stelle nach dem Komma.', felder: [{ l: '$t =$', e: 'h', w: tm, tol: 0.051 }, { e: 'm³/h', w: f(tm), tol: 0.11 }], p: 4, weg: [`Richtig abgeleitet: $f'(t) = ${a}t(2 - ${B}t) \\cdot ${ex}$`, `$t = ${prT(tm)}$ berechnet`, 'Begründet, dass es ein Maximum ist'], l: `$f'(t) = ${a}t(2 - ${B}t) \\cdot ${ex}$ wird null bei $t = 0$ und $t = ${prT(tm)}$. Bei $t = ${prT(tm)}$ wechselt $f'$ von plus nach minus, also ein Maximum mit $f(${prT(tm)}) \\approx ${prT(f(tm), 1)}$ m³/h.` },
      { art: 'zahl', menge: true, f: 'Bestimme die beiden Wendestellen von $f$. Runde auf zwei Stellen nach dem Komma.', felder: [{ l: '$t =$', w: w1, tol: 0.011 }, { l: '$t =$', w: w2, tol: 0.011 }], p: 4, weg: [`Zweite Ableitung richtig: $f''(t) = ${a}(${prT(b * b)}t^2 - ${prT(4 * b)}t + 2) \\cdot ${ex}$`, 'Klammer gleich null gesetzt', 'pq-Formel oder abc-Formel richtig eingesetzt'], l: `$f''(t) = ${a}(${prT(b * b)}t^2 - ${prT(4 * b)}t + 2) \\cdot ${ex} = 0$. Die Klammer wird null bei $t = \\frac{2 \\pm \\sqrt2}{${B}}$, also $t_1 \\approx ${prT(w1, 2)}$ und $t_2 \\approx ${prT(w2, 2)}$. Dort wechselt $f''$ jeweils das Vorzeichen.` },
      r.wahl('Was passiert an der ersten Wendestelle?', ['Der Zufluss nimmt in diesem Moment am schnellsten zu.', 'Der Zufluss ist am größten.', 'Das Becken ist halb voll.', 'Es fließt kein Wasser mehr.'], 1, "An der ersten Wendestelle hat $f'$ ein Maximum, der Zufluss steigt dort am schnellsten."),
      { art: 'text', f: `Zeige, dass $F(t) = -${a}\\left(${q1}t^2 + ${q2}t + ${q3}\\right) \\cdot ${ex}$ eine Stammfunktion von $f$ ist.`, p: 4, k: [["Idee: $F'(t) = f(t)$ nachrechnen", 1], ['Klammer richtig abgeleitet', 1], ['Kettenregel bei der e-Funktion beachtet', 1], ['Sauber bis $f(t)$ zusammengefasst', 1]], l: `$F'(t) = -${a}\\left(${prT(2 / b)}t + ${q2}\\right) \\cdot ${ex} - ${a}\\left(${q1}t^2 + ${q2}t + ${q3}\\right) \\cdot (-${B}) \\cdot ${ex}$. Der zweite Teil ist $${a}\\left(t^2 + ${prT(2 / b)}t + ${q2}\\right) \\cdot ${ex}$. Zusammen bleibt $${a}t^2 \\cdot ${ex} = f(t)$.` },
      { art: 'zahl', f: `Wie viel Wasser ist in den ersten ${T} Stunden ins Becken geflossen? Runde auf ganze Kubikmeter.`, felder: [{ e: 'm³', w: v, tol: 1 }], p: 3, weg: [`Integral angesetzt: $\\int_0^{${T}} f(t)\\, dt$`, `$F(${T}) - F(0)$ richtig eingesetzt`], l: `$F(${T}) - F(0) \\approx ${prT(F(T), 1)} + ${prT(-F(0), 1)} \\approx ${prT(v, 0)}$ m³.` },
      { art: 'text', f: 'Untersuche $\\int_0^u f(t)\\, dt$ für $u \\to \\infty$ und deute das Ergebnis.', p: 2, k: [[`Der Wert nähert sich $${prT(2 * a / b ** 3)}$.`, 1], ['So viel Wasser fließt insgesamt höchstens ins Becken.', 1]], l: `$F(u)$ geht gegen 0, also nähert sich das Integral $-F(0) = ${prT(2 * a / b ** 3)}$. Insgesamt fließen im Modell also knapp ${prK(2 * a / b ** 3)} m³ Wasser ins Becken.` },
    ] };
}
function prblSonne(r) {
  const h = r.w([10, 12, 15]), q = r.w([2, 3, 4]), p = r.w([1, 2]), v = r.w([[2, 1, -2], [1, 2, -2], [2, 2, -3]]), ph = v[2] === -3 ? 12 : h, S = [p + v[0] * ph / -v[2], q + v[1] * ph / -v[2], 0], w = prGrad(Math.asin(-v[2] / Math.hypot(...v)));
  const n = [1, 0, 2], ts = r.w([1, 2]), T = [p, q, ph].map((x, i) => x + ts * v[i]), d = T[0] + 2 * T[2], nv = v[0] + 2 * v[2], ab = Math.abs(p + 2 * ph - d) / Math.sqrt(5), wd = prGrad(Math.acos(2 / Math.sqrt(5)));
  return { t: 'Mast und Schatten', teil: PR_B, zettel: ['mathe/geraden-im-raum', 'mathe/ebenen', 'mathe/abstaende-und-winkel'], stamm: `Ein senkrechter Mast steht auf dem flachen Boden (die $xy$-Ebene). Seine Spitze ist $P(${p}|${q}|${ph})$. Die Sonnenstrahlen haben die Richtung $\\vec{v} = ${prV3(v)}$. Die Fläche eines schrägen Dachs liegt in der Ebene $E: x + 2z = ${d}$. Eine Einheit ist ein Meter.`, a: [
    { art: 'zahl', f: 'Ohne das Dach: In welchem Punkt trifft der Schatten der Mastspitze den Boden?', felder: [{ l: '$x =$', w: S[0], tol: 0.006 }, { l: '$y =$', w: S[1], tol: 0.006 }], p: 3, weg: ['Geradengleichung durch $P$ mit der Richtung $\\vec{v}$ aufgestellt', 'Dritte Koordinate gleich null gesetzt'], l: `$${ph} - ${-v[2]}s = 0$ ergibt $s = ${prT(ph / -v[2])}$. Der Punkt ist $(${prT(S[0])}|${prT(S[1])}|0)$.` },
    { art: 'zahl', f: `Unter welchem Winkel treffen die Strahlen auf den Boden? ${prTon}`, felder: [{ e: '°', w, tol: 0.11 }], p: 2, weg: ['Ansatz mit Sinus und dem Normalenvektor des Bodens'], l: `$\\sin \\varphi = \\frac{${-v[2]}}{\\sqrt{${v.reduce((s, x) => s + x * x, 0)}}}$, also $\\varphi \\approx ${prT(w, 1)}°$.` },
    { art: 'zahl', f: 'In welchem Punkt trifft der Strahl durch $P$ die Dachebene $E$?', felder: ['x', 'y', 'z'].map((x, i) => ({ l: `$${x} =$`, w: T[i] })), p: 3, weg: ['Gerade in $E$ eingesetzt', `$s = ${ts}$ berechnet`], l: `$${p + 2 * ph} - ${-nv === 1 ? '' : -nv}s = ${d}$ ergibt $s = ${ts}$ und den Punkt $(${T.join('|')})$.` },
    { art: 'zahl', f: 'Welchen Abstand hat die Mastspitze von der Dachebene? Runde auf zwei Stellen nach dem Komma.', felder: [{ e: 'm', w: ab, tol: 0.011 }], p: 2, weg: ['Abstandsformel richtig eingesetzt'], l: `$\\frac{|${p} + 2 \\cdot ${ph} - ${d}|}{\\sqrt5} \\approx ${prT(ab, 2)}$ m.` },
    r.wahl('Wie stark ist das Dach gegen den Boden geneigt?', [`Etwa ${prK(wd, 1)}°`, `Etwa ${prK(90 - wd, 1)}°`, 'Genau 45°', 'Genau 30°'], 1, `Winkel zwischen den Normalenvektoren: $\\cos \\varphi = \\frac{2}{\\sqrt5}$, also etwa $${prT(wd, 1)}°$.`),
  ] };
}
function prblTest(r) {
  const n = r.w([50, 80, 100]), p0 = r.w([0.1, 0.2]), p1 = +(p0 + 0.1).toFixed(1); let k = 0; while (1 - prBinS(n, p0, k - 1) > 0.05) k++;
  const al = 1 - prBinS(n, p0, k - 1), be = prBinS(n, p1, k - 1), mu = r.w([500, 750]), si = r.w([4, 5, 8]), a = mu - si, b = mu + r.w([2, 1.5]) * si, pr1 = prPhi((b - mu) / si) - prPhi((a - mu) / si), c = mu + prPhiUm(.9) * si;
  return { t: 'Müsli auf dem Prüfstand', teil: PR_B, zettel: ['mathe/hypothesentests', 'mathe/normalverteilung', 'mathe/binomialverteilung'], stamm: `Eine Firma behauptet, dass höchstens ${prK(p0 * 100)} % ihrer Müslipackungen beschädigt ankommen. Ein Laden glaubt, dass es mehr sind, und prüft ${n} Packungen. Die Nullhypothese ist $H_0: p \\leq ${prT(p0)}$, das Signifikanzniveau 5 %.`, a: [
    { art: 'zahl', f: 'Ab wie vielen beschädigten Packungen wird $H_0$ verworfen?', felder: [{ w: k }], p: 3, weg: [`Rechtsseitigen Test erkannt: $P(X \\geq k) \\leq 0{,}05$`, `Umgeformt zu $P(X \\leq k - 1) \\geq 0{,}95$`], l: `$P(X \\geq ${k}) \\approx ${prT(100 * al, 1)}\\,\\%$, aber $P(X \\geq ${k - 1}) \\approx ${prT(100 * (1 - prBinS(n, p0, k - 2)), 1)}\\,\\%$ ist zu groß. Ab ${k} beschädigten Packungen wird verworfen.` },
    { art: 'zahl', f: `In Wirklichkeit kommen ${prK(p1 * 100)} % beschädigt an. Wie wahrscheinlich ist es, dass der Test das nicht bemerkt? Runde auf eine Stelle nach dem Komma.`, felder: [{ e: '%', w: 100 * be, tol: 0.11 }], p: 2, weg: [`Fehler 2. Art erkannt: $P(X \\leq ${k - 1})$ mit $p = ${prT(p1)}$`], l: `Der Test bemerkt nichts, wenn höchstens ${k - 1} Packungen beschädigt sind. Mit $p = ${prT(p1)}$ ist $P(X \\leq ${k - 1}) \\approx ${prT(100 * be, 1)}\\,\\%$.` },
    { art: 'text', f: 'Der Laden möchte beide Fehler kleiner machen. Was kann er tun? Begründe kurz.', p: 2, k: [['Mehr Packungen prüfen', 1], ['Begründung: Bei größerem $n$ streuen die Anteile weniger, die Verteilungen lassen sich besser trennen.', 1]], l: 'Er sollte mehr Packungen prüfen. Bei einer größeren Stichprobe schwankt der Anteil weniger um den wahren Wert. Nur das Signifikanzniveau zu ändern hilft nicht, denn dann wird ein Fehler kleiner und der andere größer.' },
    { art: 'zahl', f: `Das Gewicht der Packungen ist normalverteilt mit $\\mu = ${mu}$ g und $\\sigma = ${si}$ g. Wie viel Prozent wiegen zwischen ${prK(a)} g und ${prK(b)} g? Runde auf eine Stelle nach dem Komma.`, felder: [{ e: '%', w: 100 * pr1, tol: 0.11 }], p: 2, weg: ['Richtig angesetzt, zum Beispiel als Differenz zweier Werte der Verteilungsfunktion'], l: `$P(${prT(a)} \\leq G \\leq ${prT(b)}) \\approx ${prT(100 * pr1, 1)}\\,\\%$.` },
    { art: 'zahl', f: `Welches Gewicht unterschreiten 90 % der Packungen? Runde auf eine Stelle nach dem Komma.`, felder: [{ e: 'g', w: c, tol: 0.11 }], p: 2, weg: ['Ansatz $P(G \\leq c) = 0{,}9$'], l: `$P(G \\leq c) = 0{,}9$ ergibt $c \\approx ${mu} + 1{,}2816 \\cdot ${si} \\approx ${prT(c, 1)}$ g.` },
  ] };
}
