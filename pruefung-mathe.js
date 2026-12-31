/* NextClassmate – Prüfungsmodus: Mathe für Klasse 10 (MSA). Aufbau in pruefung.js. Die Zahlen sind jedes Mal andere, alle Aufgaben sind selbst geschrieben. */
'use strict';
// „+ 3x“, „− x“ oder nichts, wenn die Zahl 0 ist
const prG = (n, x = '') => (n === 0 ? '' : ` ${n < 0 ? '-' : '+'} ${Math.abs(n) === 1 && x ? '' : prT(Math.abs(n))}${x}`);
const prEuro = (n) => n.toFixed(2).replace('.', ','), prRad = (g) => g * Math.PI / 180, prGrad = (x) => x * 180 / Math.PI;
const prSvg = (h, inhalt, label) => `<svg viewBox="0 0 320 ${h}" role="img" aria-label="${label}">${inhalt}</svg>`;
const prTon = 'Runde auf eine Stelle nach dem Komma.';

prNeu({
  id: 'msa-mathe', art: 'msa', fach: 'mathe', titel: 'Mathe, Klasse 10', sub: 'Funktionen, Geometrie, Wachstum, Zufall. Jedes Mal neue Zahlen.', min: 135,
  hinweis: 'Sieben Aufgaben quer durch den Stoff bis Klasse 10, angelehnt an die Anforderungen für den mittleren Schulabschluss.',
  mittel: 'Erlaubt sind Taschenrechner, Formelsammlung und Lineal.', echt: 'In Brandenburg dauert die Prüfung 135 Minuten. Andere Länder haben andere Zeiten, manche auch einen Teil ohne Taschenrechner.',
  aufgaben: (r) => [prmBasis, prmTarif, prmParabel, prmDreieck, prmKoerper, prmZins, prmZufall].map((f) => f(r)),
});

function prmBasis(r) {
  const preis = r.w([80, 120, 150, 240, 60]), proz = r.w([15, 20, 25, 35]), neu = preis * (100 - proz) / 100, m2 = r.w([0.3, 1.2, 2.5, 0.45]), a = r.z(2, 5), b = r.z(1, 4), c = r.z(1, a - 1), x = r.z(2, 9), d = a * (x - b) - c * x, s = r.z(3, 9), rot = r.z(2, 5), bl = r.w([3, 5, 7].filter((n) => n !== rot)), mant = r.w([3.4, 5.2, 7.1]), kaputt = r.w([4, 5, 6]);
  return { t: 'Grundlagen', zettel: ['mathe/prozentrechnung', 'mathe/gleichungen-loesen', 'mathe/terme-und-binomische-formeln'], a: [
    { art: 'zahl', f: `Ein Rucksack kostet ${preis} €. Im Angebot ist er ${proz} % günstiger. Wie viel kostet er jetzt?`, felder: [{ e: '€', w: neu, tol: 0.004 }], p: 2, weg: [`Den Faktor oder den Rabatt richtig bestimmt, also $${prT(1 - proz / 100)}$ oder $${prT(preis - neu)}$ €`], l: `Es bleiben ${100 - proz} % übrig: $${preis} \\cdot ${prT(1 - proz / 100)} = ${prT(neu)}$. Der Rucksack kostet ${prEuro(neu)} €.` },
    { art: 'zahl', f: `Rechne um: $${prT(m2)}\\ \\text{m}^2 =$ ?`, felder: [{ e: 'cm²', w: m2 * 1e4 }], p: 1, l: `$1\\ \\text{m}^2 = 10\\,000\\ \\text{cm}^2$, also sind es $${prT(m2 * 1e4)}\\ \\text{cm}^2$.` },
    r.wahl(`Welche Zahl ist gleich $${prT(mant * 10 ** -kaputt, 9)}$?`, [`$${prT(mant)} \\cdot 10^{-${kaputt}}$`, `$${prT(mant)} \\cdot 10^{-${kaputt - 1}}$`, `$${prT(mant)} \\cdot 10^{${kaputt}}$`, `$${prT(mant)} \\cdot 10^{-${kaputt + 1}}$`], 1, `Das Komma rückt ${kaputt} Stellen nach rechts, der Exponent ist also $-${kaputt}$.`),
    { art: 'zahl', minus: true, f: `Löse die Gleichung $${a}(x - ${b}) = ${c === 1 ? '' : c}x${prG(d)}$.`, felder: [{ l: '$x =$', w: x }], p: 2, weg: [`Die Klammer richtig aufgelöst: $${a}x - ${a * b}$`], l: `$${a}x - ${a * b} = ${c === 1 ? '' : c}x${prG(d)}$, also $${a - c === 1 ? '' : a - c}x = ${d + a * b}$ und $x = ${x}$.` },
    r.wahl(`Welcher Term ist gleich $(x + ${s})^2 - x^2$?`, [`$${2 * s}x + ${s * s}$`, `$${s * s}$`, `$${s}x + ${s * s}$`, `$${2 * s}x + ${2 * s}$`], 1, `Erste binomische Formel: $x^2 + ${2 * s}x + ${s * s} - x^2 = ${2 * s}x + ${s * s}$.`),
    { art: 'zahl', f: `In einem Beutel sind ${rot} rote und ${bl} blaue Kugeln. Du ziehst eine Kugel. Wie groß ist die Wahrscheinlichkeit für Rot? Gib einen Bruch oder eine gerundete Dezimalzahl an.`, felder: [{ w: rot / (rot + bl), tol: 0.0051 }], p: 1, l: `${rot} von ${rot + bl} Kugeln sind rot: $P = \\frac{${rot}}{${rot + bl}} \\approx ${prT(rot / (rot + bl), 3)}$.` },
    { art: 'zeilen', f: 'Richtig oder falsch?', o: ['Richtig', 'Falsch'], z: r.mix([['$\\sqrt{50}$ liegt zwischen 7 und 8.', 0], ['$(-3)^2$ ist dasselbe wie $-3^2$.', 1], ['Jede Raute ist auch ein Parallelogramm.', 0], ['Die Hälfte von $2^{10}$ ist $1^{10}$.', 1]]).slice(0, 2), p: 2, l: '$7^2 = 49$ und $8^2 = 64$, darum liegt $\\sqrt{50}$ dazwischen. $(-3)^2 = 9$, aber $-3^2 = -9$. Bei einer Raute sind gegenüberliegende Seiten parallel, sie ist also ein Parallelogramm. Die Hälfte von $2^{10}$ ist $2^9$.' },
  ] };
}
function prmTarif(r) {
  const s = r.w([20, 30, 40, 50]), k1 = r.w([0.3, 0.35, 0.4]), dk = r.w([0.1, 0.15, 0.2]), k2 = +(k1 - dk).toFixed(2), g1 = r.z(2, 5), g2 = +(g1 + dk * s).toFixed(2), x = r.w([10, 12, 15]), y = +(g1 + k1 * x).toFixed(2), da = s + r.w([15, 25]), m = r.w([2, 3, -2, -3]), x1 = r.z(-2, 1), y1 = r.z(-3, 4), dx = r.w([2, 3, 4]), b = y1 - m * x1;
  return { t: 'E-Scooter leihen', zettel: ['mathe/lineare-funktionen', 'mathe/lineare-gleichungssysteme'],
    stamm: `Zwei Anbieter verleihen E-Scooter. $x$ ist die Fahrzeit in Minuten, $y$ der Preis in Euro.\n\n| | Grundpreis | je Minute |\n|---|---|---|\n| Tarif A | ${prEuro(g1)} € | ${prEuro(k1)} € |\n| Tarif B | ${prEuro(g2)} € | ${prEuro(k2)} € |\n\n\`\`\`graph\nx: 0..${s + 30}\ny: 0..${Math.ceil(g1 + k1 * (s + 30))}\nxname: x in min\nyname: y in €\nf: ${g1} + ${k1}*x | Tarif A\nf: ${g2} + ${k2}*x | Tarif B\n\`\`\``, a: [
      { art: 'zahl', f: `Wie viel kostet eine Fahrt von ${x} Minuten im Tarif A?`, felder: [{ e: '€', w: y, tol: 0.004 }], p: 1, l: `$${prT(g1)} + ${prT(k1)} \\cdot ${x} = ${prT(y)}$, also ${prEuro(y)} €.` },
      r.wahl('Welche Gleichung gehört zu Tarif B?', [`$y = ${prT(k2)}x + ${prT(g2)}$`, `$y = ${prT(g2)}x + ${prT(k2)}$`, `$y = ${prT(+(k2 + g2).toFixed(2))}x$`, `$y = ${prT(g2)} - ${prT(k2)}x$`], 1, 'Der Preis je Minute ist die Steigung, der Grundpreis der y-Achsenabschnitt.'),
      { art: 'zahl', f: 'Bei welcher Fahrzeit kosten beide Tarife gleich viel, und wie viel ist das?', felder: [{ e: 'Minuten', w: s }, { e: '€', w: g1 + k1 * s, tol: 0.004 }], p: 3, weg: ['Beide Terme gleichgesetzt', `Die Zeit richtig berechnet: ${s} Minuten`], l: `$${prT(g1)} + ${prT(k1)}x = ${prT(g2)} + ${prT(k2)}x$, also $${prT(dk)}x = ${prT(+(g2 - g1).toFixed(2))}$ und $x = ${s}$. Eingesetzt: $${prT(g1)} + ${prT(k1)} \\cdot ${s} = ${prT(g1 + k1 * s)}$, also ${prEuro(g1 + k1 * s)} €.` },
      r.wahl(`Tim fährt ${da} Minuten. Was ist günstiger?`, ['Tarif B', 'Tarif A', 'Beide kosten gleich viel'], 1, `Nach ${s} Minuten liegt die Gerade von Tarif B unter der von Tarif A. Der kleinere Minutenpreis gleicht den höheren Grundpreis aus.`),
      { art: 'text', f: 'Was bedeutet die Steigung der Geraden hier im Alltag? Antworte in einem Satz.', p: 1, k: [['Die Steigung ist der Preis für jede weitere Minute.', 1]], l: 'Die Steigung gibt an, um wie viel Euro die Fahrt mit jeder Minute teurer wird.' },
      { art: 'zahl', minus: true, f: `Eine andere Gerade geht durch $P(${x1}|${y1})$ und $Q(${x1 + dx}|${y1 + m * dx})$. Bestimme $m$ und $b$ in $y = mx + b$.`, felder: [{ l: '$m =$', w: m }, { l: '$b =$', w: b }], p: 2, l: `$m = \\frac{${y1 + m * dx} - (${y1})}{${x1 + dx} - (${x1})} = ${m}$. Mit $P$: $${y1} = ${m} \\cdot (${x1}) + b$, also $b = ${b}$.` },
    ] };
}
function prmParabel(r) {
  const n1 = r.z(-4, 1), h = r.z(1, 3), n2 = n1 + 2 * h, p = -(n1 + n2), q = n1 * n2, xs = n1 + h, ys = -h * h, ux = r.w([1, 2, 3]), uy = r.w([1, 2, 4]), px = n2 + 1, py = px * px + p * px + q, ok = r.w([true, false]), g = (x, y) => `$g(x) = ${x === 0 ? 'x^2' : `(x${prG(-x)})^2`}${prG(y)}$`;
  const f = `x^2${prG(p, 'x')}${prG(q)}`;
  return { t: 'Parabel', zettel: ['mathe/quadratische-funktionen'], stamm: `Gegeben ist die Funktion $f(x) = ${f}$.`, a: [
    { art: 'zahl', minus: true, menge: true, f: 'Berechne die Nullstellen.', felder: [{ l: '$x =$', w: n1 }, { l: '$x =$', w: n2 }], p: 3, weg: ['Die Funktion gleich null gesetzt', 'Richtig in die pq-Formel eingesetzt oder ausgeklammert'], l: `$${f} = 0$. Die pq-Formel liefert $x_{1,2} = ${prT(-p / 2)} \\pm \\sqrt{${h * h}}$, also $x_1 = ${n1}$ und $x_2 = ${n2}$.` },
    { art: 'zahl', minus: true, f: 'Gib den Scheitelpunkt $S(x|y)$ an.', felder: [{ l: '$x =$', w: xs }, { l: '$y =$', w: ys }], p: 2, l: `Der Scheitel liegt in der Mitte der Nullstellen: $x = \\frac{${n1} + ${n2 < 0 ? `(${n2})` : n2}}{2} = ${xs}$. Eingesetzt ergibt sich $f(${xs}) = ${ys}$, also $S(${xs}|${ys})$.` },
    { art: 'zahl', minus: true, f: 'An welcher Stelle schneidet die Parabel die y-Achse?', felder: [{ l: '$y =$', w: q }], p: 1, l: `$f(0) = ${q}$.` },
    r.wahl(`Die Parabel wird um ${ux} nach rechts und um ${uy} nach oben verschoben. Welche Gleichung passt?`, [g(xs + ux, ys + uy), g(xs - ux, ys + uy), g(xs + ux, ys - uy), g(-xs - ux - (xs + ux === 0 ? 5 : 0), ys + uy)].filter((x, i, l) => l.indexOf(x) === i), 2, `Der neue Scheitel ist $(${xs + ux}|${ys + uy})$. In der Scheitelform steht $x$ minus die x-Koordinate.`),
    r.wahl(`Liegt der Punkt $P(${px}|${ok ? py : py + 2})$ auf der Parabel von $f$?`, ok ? ['Ja', 'Nein'] : ['Nein', 'Ja'], 1, `$f(${px}) = ${py}$. ${ok ? 'Das passt genau.' : `Der Punkt hat aber den y-Wert ${py + 2}.`}`),
    r.wahl('Wie viele Nullstellen hat $h(x) = f(x) + ' + (h * h) + '$?', ['Genau eine', 'Zwei', 'Keine'], 1, `Der Scheitel rückt um ${h * h} nach oben und liegt dann genau auf der x-Achse.`),
  ] };
}
function prmDreieck(r) {
  const [h, d, c] = r.w([[5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29], [9, 40, 41]]), al = prGrad(Math.atan(h / d)), s = r.w([45, 60, 72, 80]), a = r.w([42, 48, 55]), b = r.w([58, 63, 70]), g = 180 - a - b, x = s * Math.sin(prRad(a)) / Math.sin(prRad(g)), u = r.w([12, 14, 18]), v = r.w([9, 15, 20]), w = r.w([35, 50, 70]), fl = u * v * Math.sin(prRad(w)) / 2;
  return { t: 'Seilrutsche und See', zettel: ['mathe/trigonometrie', 'mathe/satz-des-pythagoras'],
    stamm: `Eine Seilrutsche startet auf einem ${h} m hohen Turm und endet am Boden. Das Ende ist waagerecht ${d} m vom Fuß des Turms entfernt. Das Seil hängt nicht durch.`,
    bild: prSvg(150, `<path d="M50 20V120H280Z" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/><path d="M50 108h12v12M246 120a34 34 0 0 1 3 -14" fill="none" stroke="currentColor" stroke-width="1.5"/><text x="42" y="75" text-anchor="end">${h} m</text><text x="160" y="140" text-anchor="middle">${d} m</text><text x="175" y="62">Seil</text><text x="232" y="114">α</text>`, 'Rechtwinkliges Dreieck aus Turm, Boden und Seil'), a: [
      { art: 'zahl', f: 'Wie lang ist das Seil?', felder: [{ e: 'm', w: c, tol: 0.05 }], p: 2, weg: ['Satz des Pythagoras richtig angesetzt'], l: `$\\sqrt{${h}^2 + ${d}^2} = \\sqrt{${c * c}} = ${c}$. Das Seil ist ${c} m lang.` },
      { art: 'zahl', f: `Unter welchem Winkel $\\alpha$ kommt das Seil am Boden an? ${prTon}`, felder: [{ l: '$\\alpha =$', e: '°', w: al, tol: 0.11 }], p: 2, weg: [`Passenden Ansatz gewählt, zum Beispiel $\\tan \\alpha = \\frac{${h}}{${d}}$`], l: `$\\tan \\alpha = \\frac{${h}}{${d}}$, also $\\alpha \\approx ${prT(al, 1)}°$.` },
      { art: 'zahl', f: `Am See: Zwischen den Stegen $A$ und $B$ liegen $c = ${s}$ m. Eine Boje $C$ sieht man von $A$ unter dem Winkel $\\alpha = ${a}°$ und von $B$ unter $\\beta = ${b}°$, jeweils gemessen zur Strecke $AB$. Wie weit ist es von $B$ zur Boje? ${prTon}`, felder: [{ e: 'm', w: x, tol: 0.11 }], p: 3, weg: [`Den dritten Winkel berechnet: $\\gamma = ${g}°$`, 'Den Sinussatz richtig aufgestellt'], l: `$\\gamma = 180° - ${a}° - ${b}° = ${g}°$. Sinussatz: $\\frac{a}{\\sin ${a}°} = \\frac{${s}}{\\sin ${g}°}$, also $a \\approx ${prT(x, 1)}$ m.` },
      { art: 'zahl', f: `Ein dreieckiges Beet hat zwei Seiten von ${u} m und ${v} m. Sie schließen einen Winkel von ${w}° ein. Wie groß ist das Beet? ${prTon}`, felder: [{ e: 'm²', w: fl, tol: 0.11 }], p: 2, weg: ['Richtige Formel genommen: $A = \\frac12 \\cdot a \\cdot b \\cdot \\sin \\gamma$'], l: `$A = \\frac12 \\cdot ${u} \\cdot ${v} \\cdot \\sin ${w}° \\approx ${prT(fl, 1)}\\ \\text{m}^2$.` },
    ] };
}
function prmKoerper(r) {
  const R = r.w([2, 2.5, 3]), H = r.w([6, 8, 9]), k = r.w([1.5, 2, 2.4]), z = Math.PI * R * R * H, sp = Math.PI * R * R * k / 3, t = (z + sp) * 0.78;
  return { t: 'Getreidesilo', zettel: ['mathe/kreis-und-koerper'], stamm: `Ein Silo besteht aus einem Zylinder mit einem Kegel als Dach. Der Radius ist ${prK(R)} m, der Zylinder ist ${H} m hoch und der Kegel ${prK(k)} m.`,
    bild: prSvg(180, `<path d="M100 62V150a60 14 0 0 0 120 0V62L160 18Z" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/><path d="M100 62a60 14 0 0 0 120 0" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M160 150H220" stroke="currentColor" stroke-width="1.5" stroke-dasharray="4 4"/><text x="190" y="144" text-anchor="middle">${prK(R)} m</text><text x="230" y="112">${H} m</text><text x="230" y="44">${prK(k)} m</text>`, 'Zylinder mit Kegeldach'), a: [
      { art: 'zahl', f: `Wie groß ist das Volumen des Zylinders? ${prTon}`, felder: [{ e: 'm³', w: z, tol: 0.15 }], p: 2, weg: ['Formel $V = \\pi r^2 h$ richtig eingesetzt'], l: `$V = \\pi \\cdot ${prT(R)}^2 \\cdot ${H} \\approx ${prT(z, 1)}\\ \\text{m}^3$.` },
      { art: 'zahl', f: `Wie groß ist das Volumen des Kegels? ${prTon}`, felder: [{ e: 'm³', w: sp, tol: 0.11 }], p: 2, weg: ['Formel $V = \\frac13 \\pi r^2 h$ richtig eingesetzt'], l: `$V = \\frac13 \\cdot \\pi \\cdot ${prT(R)}^2 \\cdot ${prT(k)} \\approx ${prT(sp, 1)}\\ \\text{m}^3$.` },
      { art: 'zahl', f: `Das Silo ist ganz voll. Ein Kubikmeter Weizen wiegt etwa 780 kg. Wie viele Tonnen sind im Silo? ${prTon}`, felder: [{ e: 't', w: t, tol: 0.25 }], p: 2, weg: ['Beide Volumen addiert und mit 780 kg oder 0,78 t malgenommen'], l: `$(${prT(z, 1)} + ${prT(sp, 1)}) \\cdot 0{,}78 \\approx ${prT(t, 1)}$ t.` },
      r.wahl('Ein anderer Zylinder ist genauso hoch, hat aber den doppelten Radius. Sein Volumen ist …', ['viermal so groß', 'doppelt so groß', 'achtmal so groß', 'genauso groß'], 1, 'Der Radius kommt im Quadrat vor: $(2r)^2 = 4r^2$.'),
    ] };
}
function prmZins(r) {
  const K = r.w([500, 800, 1200, 2000]), p = r.w([2, 3, 4, 5]), q = 1 + p / 100, n = r.w([4, 5, 6]), e = K * q ** n, v = Math.ceil(Math.log(2) / Math.log(q)), K1 = r.w([600, 900, 1500]), m = r.w([2, 3]), X = Math.round(K1 * q ** m * 100) / 100;
  return { t: 'Geld wächst', zettel: ['mathe/exponentielles-wachstum'], stamm: `Mia legt ${K} € an. Jedes Jahr kommen ${p} % Zinsen dazu. Die Zinsen bleiben auf dem Konto und werden mitverzinst.`, a: [
    { art: 'zahl', f: 'Mit welchem Faktor wächst das Geld jedes Jahr?', felder: [{ w: q }], p: 1, l: `$100\\,\\% + ${p}\\,\\% = ${100 + p}\\,\\%$, also Faktor $${prT(q)}$.` },
    { art: 'zahl', f: `Wie viel Geld ist nach ${n} Jahren auf dem Konto? Runde auf Cent.`, felder: [{ e: '€', w: e, tol: 0.02 }], p: 2, weg: [`Richtig angesetzt: $${K} \\cdot ${prT(q)}^${n}$`], l: `$${K} \\cdot ${prT(q)}^${n} \\approx ${prT(e, 2)}$, also ${prEuro(e)} €.` },
    { art: 'zahl', f: 'Nach wie vielen vollen Jahren hat sich das Geld zum ersten Mal mindestens verdoppelt?', felder: [{ e: 'Jahre', w: v }], p: 2, weg: [`Richtig angesetzt: $${prT(q)}^n = 2$, oder sinnvoll ausprobiert`], l: `$${prT(q)}^n = 2$ ergibt $n = \\frac{\\log 2}{\\log ${prT(q)}} \\approx ${prT(Math.log(2) / Math.log(q), 2)}$. Nach ${v} vollen Jahren ist es mehr als das Doppelte.` },
    r.wahl('Welche Aussage stimmt?', ['Jedes Jahr kommt etwas mehr Geld dazu als im Jahr davor.', 'Jedes Jahr kommt gleich viel Geld dazu.', 'Jedes Jahr kommt etwas weniger Geld dazu.'], 1, 'Die Zinsen werden vom größeren Betrag berechnet, darum wachsen sie mit. Das ist exponentielles Wachstum.'),
    { art: 'zahl', f: `Ben hat denselben Zinssatz. Nach ${m} Jahren hat er ${prEuro(X)} €. Wie viel hat er am Anfang angelegt? Runde auf ganze Euro.`, felder: [{ e: '€', w: K1, tol: 0.5 }], p: 1, l: `$${prT(X, 2)} : ${prT(q)}^${m} \\approx ${K1}$, also ${K1} €.` },
  ] };
}
function prmZufall(r) {
  const rot = r.z(3, 5), bl = r.z(3, 6), g = rot + bl, p2 = rot * (rot - 1) / (g * (g - 1)) * 100, p0 = bl * (bl - 1) / (g * (g - 1)) * 100;
  const mi = r.z(20, 30), ab = r.w([[-9, -6, -2, 0, 4, 13], [-10, -5, -3, 1, 5, 12], [-8, -7, -1, 3, 3, 10]]), l = ab.map((x) => mi + x), med = (l[2] + l[3]) / 2;
  return { t: 'Zufall und Daten', zettel: ['mathe/wahrscheinlichkeit', 'mathe/daten-boxplot', 'mathe/diagramme'], stamm: `In einer Lostrommel sind ${rot} rote und ${bl} blaue Lose. Du ziehst zwei Lose nacheinander und legst das erste nicht zurück.`, a: [
    { art: 'zahl', f: `Wie wahrscheinlich sind zwei rote Lose? ${prTon}`, felder: [{ e: '%', w: p2, tol: 0.11 }], p: 2, weg: [`Den Pfad richtig aufgestellt: $\\frac{${rot}}{${g}} \\cdot \\frac{${rot - 1}}{${g - 1}}$`], l: `$\\frac{${rot}}{${g}} \\cdot \\frac{${rot - 1}}{${g - 1}} \\approx ${prT(p2, 1)}\\,\\%$.` },
    { art: 'zahl', f: `Wie wahrscheinlich ist mindestens ein rotes Los? ${prTon}`, felder: [{ e: '%', w: 100 - p0, tol: 0.11 }], p: 2, weg: ['Das Gegenereignis „kein rotes Los“ benutzt oder alle drei Pfade addiert'], l: `Gegenereignis zwei blaue Lose: $\\frac{${bl}}{${g}} \\cdot \\frac{${bl - 1}}{${g - 1}} \\approx ${prT(p0, 1)}\\,\\%$. Also $100\\,\\% - ${prT(p0, 1)}\\,\\% = ${prT(100 - p0, 1)}\\,\\%$.` },
    { art: 'zahl', f: `Sechs Leute stoppen ihren Schulweg in Minuten: ${r.mix(l).join(', ')}. Bestimme Mittelwert und Median.`, felder: [{ l: 'Mittelwert', w: l.reduce((a, b) => a + b) / 6, tol: 0.051 }, { l: 'Median', w: med }], p: 2, l: `Summe durch Anzahl: $${l.reduce((a, b) => a + b)} : 6 = ${prT(l.reduce((a, b) => a + b) / 6, 2)}$. Der Größe nach sortiert (${l.join(', ')}) liegen ${l[2]} und ${l[3]} in der Mitte, der Median ist ${prK(med)}.` },
    { art: 'text', f: 'In einem Säulendiagramm beginnt die y-Achse nicht bei 0, sondern bei 90. Die Säulen stehen für 95 und 100 Punkte. Erkläre, warum das Diagramm täuschen kann.', p: 2, k: [['Die eine Säule sieht doppelt so hoch aus wie die andere.', 1], ['In Wirklichkeit ist der Unterschied klein, nur 5 Punkte oder etwa 5 %.', 1]], l: 'Die Säulen sind von 90 aus 5 und 10 Einheiten hoch. Die zweite wirkt doppelt so groß. Tatsächlich unterscheiden sich 95 und 100 aber nur um etwa 5 %.' },
  ] };
}
