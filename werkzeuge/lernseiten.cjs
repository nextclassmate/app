#!/usr/bin/env node
/* Baut die öffentlichen Themenseiten in lernen/ aus den Lernzetteln in wissen/*.md, dazu lernen/index.html und sitemap.xml.
   Die App braucht JavaScript und lädt die Texte erst beim Antippen, darum finden Suchmaschinen sie dort nicht. Diese Seiten sind fertiges HTML.
   Neue Seite: unten in SEITEN eintragen, Text vorher gegenlesen, nachrechnen und auf fremde Beispiele prüfen (Werbesprüche, Liedzeilen, Schulbuchtexte),
   dann `node werkzeuge/lernseiten.cjs`. Nur wenige, gute Seiten: Massenhaft erzeugte Seiten wertet Google als Spam. */
'use strict';
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), W = require('../wissen-lesen.js');
const katex = require('../vendor/katex/katex.min.js'); global.katex = katex; global.window = global; global.self = global;
new Function('require', 'module', 'exports', fs.readFileSync(path.join(root, 'vendor/katex/mhchem.min.js'), 'utf8'))(() => katex, { exports: {} }, {});
const math = require('../vendor/mathjs/math.min.js');
const HOST = 'https://nextclassmate.de', V = 1; // V erhöhen, wenn sich seite.css oder rechner.js ändert

/* titel: Überschrift bei Google (höchstens 60 Zeichen) · h1: Überschrift auf der Seite · text: Beschreibung bei Google (höchstens 160)
   kurz: die Antwort in zwei, drei Sätzen · rechner: Name aus lernen/rechner.js · ausschnitt: engere viewBox fürs erste Schaubild, damit es am Handy lesbar ist · stand: Datum der letzten inhaltlichen Änderung */
const SEITEN = [
  { z: 'mathe/satz-des-pythagoras', h1: 'Satz des Pythagoras', rechner: 'pythagoras', ausschnitt: '110 10 340 350', stand: '2027-01-01',
    titel: 'Satz des Pythagoras einfach erklärt, mit Rechner', text: 'a² + b² = c²: So findest du Hypotenuse und Katheten, mit Bild, Rechner und 8 Aufgaben mit Lösungsweg. Kostenlos und ohne Anmeldung.',
    kurz: 'In jedem rechtwinkligen Dreieck gilt $a^2 + b^2 = c^2$. Dabei sind $a$ und $b$ die beiden Seiten am rechten Winkel (Katheten), $c$ ist die lange Seite gegenüber (Hypotenuse). Kennst du zwei Seiten, kannst du die dritte ausrechnen.' },
  { z: 'mathe/prozentrechnung', h1: 'Prozentrechnung', rechner: 'prozent', stand: '2027-01-01',
    titel: 'Prozentrechnung einfach erklärt: Formeln und Rechner', text: 'Grundwert, Prozentwert, Prozentsatz: Formeln, Rabatt, Mehrwertsteuer und Zinsen, mit Rechner und 10 Aufgaben mit Lösungsweg.',
    kurz: 'Prozent heißt „von hundert“. Den Prozentwert bekommst du mit $W = G \\cdot \\frac{p}{100}$: Grundwert mal Prozentsatz, geteilt durch 100. Beispiel: 15 % von 80 € sind $80 \\cdot 0{,}15 = 12$ €.',
    // drei einzelne Formeln statt einer langen Zeile, sonst ist die letzte am Handy abgeschnitten
    ersetzen: [[String.raw`\frac{p}{100}, \qquad G =`, String.raw`\frac{p}{100} $$

$$ G =`], [String.raw`{p}, \qquad p =`, String.raw`{p} $$

$$ p =`]] },
  { z: 'mathe/quadratische-funktionen', h1: 'Quadratische Funktionen', rechner: 'parabel', stand: '2027-01-01',
    titel: 'Quadratische Funktionen: Scheitelpunkt und Nullstellen', text: 'Parabeln einfach erklärt: Scheitelpunkt ablesen, Nullstellen berechnen, quadratische Ergänzung. Mit Rechner und 9 Aufgaben mit Lösung.',
    kurz: 'Eine quadratische Funktion hat die Form $f(x) = ax^2 + bx + c$ mit $a \\neq 0$. Ihr Graph ist eine Parabel. Der Scheitelpunkt liegt bei $x_S = -\\frac{b}{2a}$, die Nullstellen liefert die Lösungsformel (Mitternachtsformel).' },
  { z: 'bio/fotosynthese', h1: 'Fotosynthese', ausschnitt: '50 8 460 240', stand: '2027-01-01',
    titel: 'Fotosynthese einfach erklärt: Formel und Ablauf', text: 'Was bei der Fotosynthese passiert: Formel, Lichtreaktion, Calvin-Zyklus und was sie begrenzt. Mit Schaubild und 11 Aufgaben mit Lösung.',
    kurz: 'Bei der Fotosynthese machen Pflanzen mit Licht aus Kohlenstoffdioxid und Wasser Traubenzucker und Sauerstoff. Das passiert in den Chloroplasten, dort fängt der grüne Farbstoff Chlorophyll das Licht ein.' },
  { z: 'bio/mitose-meiose', h1: 'Mitose und Meiose', ausschnitt: '44 0 496 266', stand: '2027-01-01',
    titel: 'Mitose und Meiose: Unterschied einfach erklärt', text: 'Mitose und Meiose im Vergleich: Phasen, Schaubild und Tabelle mit den Unterschieden, dazu Aufgaben mit Lösung.',
    kurz: 'Die Mitose macht aus einer Zelle zwei gleiche Zellen, zum Beispiel beim Wachsen. Die Meiose macht aus einer Zelle vier verschiedene Zellen mit halbem Chromosomensatz, daraus werden Ei- und Samenzellen.' },
  { z: 'bio/mendelsche-regeln', h1: 'Die drei Mendelschen Regeln', stand: '2027-01-01',
    titel: 'Mendelsche Regeln einfach erklärt, mit Beispielen', text: 'Uniformitätsregel, Spaltungsregel und Unabhängigkeitsregel: jede Regel mit Beispiel, Kreuzungsschema und 8 Aufgaben mit Lösung.',
    kurz: 'Die Uniformitätsregel sagt: Nachkommen reinerbiger Eltern sehen in der ersten Generation gleich aus. Nach der Spaltungsregel teilen sich die Merkmale in der zweiten Generation auf, oft 3 : 1. Nach der Unabhängigkeitsregel mischen sich mehrere Merkmale frei.' },
  { z: 'deutsch/inhaltsangabe', h1: 'Inhaltsangabe schreiben', stand: '2027-01-01',
    titel: 'Inhaltsangabe schreiben: Aufbau, Regeln, Beispiel', text: 'So schreibst du eine Inhaltsangabe: Einleitungssatz, Hauptteil, Schluss, die wichtigsten Regeln und ein Beispiel zum Nachmachen.',
    kurz: 'Eine Inhaltsangabe fasst einen Text kurz und sachlich in eigenen Worten zusammen. Sie steht im Präsens, kommt ohne wörtliche Rede aus und beginnt mit Textsorte, Titel, Autor und Thema.' },
  { z: 'deutsch/vier-faelle', h1: 'Die vier Fälle', stand: '2027-01-01',
    titel: 'Die 4 Fälle: Nominativ, Genitiv, Dativ, Akkusativ', text: 'Die vier Fälle im Deutschen mit Fragen, Tabelle und Beispielen. Dazu die Präpositionen und 8 Aufgaben mit Lösung.',
    kurz: 'Du erkennst den Fall an der Frage. Nominativ: Wer oder was? Genitiv: Wessen? Dativ: Wem? Akkusativ: Wen oder was?',
    // Ausnahme ergänzt: Namen auf s, ß, x, z bekommen einen Apostroph
    ersetzen: [['Der Genitiv bei Namen steht ohne Apostroph.', 'Der Genitiv bei Namen steht normalerweise ohne Apostroph. Nur Namen auf *s, ß, x* oder *z* bekommen einen: *Hans’ Fahrrad*.']] },
  { z: 'englisch/if-saetze', h1: 'If-Sätze Typ 1, 2 und 3', stand: '2027-01-01',
    titel: 'If-Sätze Typ 1, 2, 3 einfach erklärt, mit Übungen', text: 'If-Clauses auf Deutsch erklärt: Welche Zeit steht wo? Mit Tabelle, Beispielen, typischen Fehlern und 9 Übungen mit Lösung.',
    kurz: 'Typ 1 ist gut möglich (*If I study, I will pass*). Typ 2 ist unwahrscheinlich oder nur gedacht (*If I studied, I would pass*). Typ 3 ist vorbei (*If I had studied, I would have passed*). Im If-Satz steht dabei kein *will* und kein *would*.' },
  { z: 'geschichte/franzoesische-revolution', h1: 'Die Französische Revolution', stand: '2027-01-01',
    titel: 'Französische Revolution: Ursachen, Ablauf, Folgen', text: 'Die Französische Revolution von 1789 bis 1799: Ursachen, Sturm auf die Bastille, drei Phasen und Folgen, dazu 8 Aufgaben mit Lösung.',
    kurz: 'Die Französische Revolution begann 1789 und endete 1799 mit Napoleons Staatsstreich. Auslöser waren Staatsschulden, ungerechte Steuern und Hunger. Sie schaffte die Vorrechte von Adel und Kirche ab und brachte die Erklärung der Menschen- und Bürgerrechte.' },
];

const fehler = [], zettel = {};
for (const s of SEITEN) {
  const [fach, id] = s.z.split('/');
  zettel[fach] ||= W.lesen(fs.readFileSync(path.join(root, 'wissen', `${fach}.md`), 'utf8'), fach);
  s.fach = fach; s.id = id; s.a = zettel[fach].find((a) => a.id === id);
  if (!s.a) { console.error(`${s.z} gibt es nicht`); process.exit(1); }
  if (s.titel.length > 60) fehler.push(`${s.z}: titel hat ${s.titel.length} Zeichen`);
  if (s.text.length > 160) fehler.push(`${s.z}: text hat ${s.text.length} Zeichen`);
  const zahl = s.text.match(/(\d+) (?:Aufgaben|Übungen)/); if (zahl && +zahl[1] !== s.a.aufgaben.length) fehler.push(`${s.z}: ${s.a.aufgaben.length} Aufgaben, im text steht ${zahl[1]}`);
  for (const [alt, neu] of s.ersetzen || []) { if (!s.a.body.includes(alt)) fehler.push(`${s.z}: „${alt}“ steht nicht mehr im Lernzettel, ersetzen anpassen`); s.a.body = s.a.body.replace(alt, () => neu); }
  if (s.ausschnitt) s.a.body = s.a.body.replace(/viewBox="[^"]*"/, `viewBox="${s.ausschnitt}"`);
}
if (new Set(SEITEN.map((s) => s.id)).size !== SEITEN.length) fehler.push('zwei Seiten mit gleicher id');

const tex = (s, d) => katex.renderToString(s, { displayMode: d, throwOnError: true, strict: 'ignore' });
const opt = { tex, rechne: (ex, x) => math.evaluate(ex, { x }) };
const daheim = (h) => h.replace(/href="#wissen\/([a-z]+\/[a-z0-9-]+)"/g, (_, z) => { const s = SEITEN.find((x) => x.z === z); return s ? `href="../${s.id}/"` : `href="../../#wissen/${z}"`; });
// Zahl und Einheit bleiben in einer Zeile, Formeln zwischen $ bleiben unberührt
const fest = (t) => t.split(/(\$\$[\s\S]+?\$\$|\$[^$\n]+\$)/).map((x, i) => (i % 2 ? x : x.replace(/(^|\d) (?=(?:€|%|cm|m|mol|ATP)(?![\wäöüß]))/g, '$1\u00a0'))).join('');
const html = (md) => daheim(W.html(/```/.test(md) ? md.split(/(```[\s\S]*?```)/).map((x, i) => (i % 2 ? x : fest(x))).join('') : fest(md), opt)), zeile = (t) => daheim(W.inline(fest(t), tex));
const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c');

// Die Fachbilder sind dieselben Zeichnungen wie auf der Vorseite
const info = fs.readFileSync(path.join(root, 'info/index.html'), 'utf8');
const bild = (fach) => { const m = info.match(new RegExp(`<a href="\\.\\./#wissen/${fach}">(<span class="bi[\\s\\S]*?</svg></span>)<b>`)); if (!m) fehler.push(`kein Bild für ${fach} in info/index.html`); return m ? m[1] : ''; };

const kopf = ({ titel, text, url, tief, formeln, ld }) => `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${W.esc(titel)}</title>
<meta name="description" content="${W.esc(text)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="NextClassmate">
<meta property="og:locale" content="de_DE">
<meta property="og:title" content="${W.esc(titel)}">
<meta property="og:description" content="${W.esc(text)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${HOST}/og7.jpg">
<meta name="theme-color" content="#14286e">
<link rel="icon" href="${tief}icons/blau-favicon-48.png?v=navy" type="image/png">
<link rel="apple-touch-icon" href="${tief}icons/blau-apple-180.png?v=navy">
<link rel="preload" href="${tief}vendor/fonts/schibsted-grotesk.woff2" as="font" type="font/woff2" crossorigin>
${formeln ? `<link rel="stylesheet" href="${tief}vendor/katex/katex.min.css">\n` : ''}<link rel="stylesheet" href="${tief}lernen/seite.css?v=${V}">
<script type="application/ld+json">${json(ld)}</script>
</head>
<body>
<header class="oben"><a class="logo" href="${tief}"><img src="${tief}icons/blau-klein-96.png" width="34" height="34" alt="">NextClassmate</a><a class="btn klein" href="${tief}">App öffnen</a></header>
`;
const fuss = (tief) => `<footer><p>NextClassmate ist ein privates Projekt von Leopold Beuer, M.O.L DOC.</p><nav aria-label="Rechtliches"><a href="${tief}info/">Über die App</a><a href="${tief}rechtliches.html#impressum">Impressum</a><a href="${tief}rechtliches.html#datenschutz">Datenschutz</a><a href="${tief}rechtliches.html#nutzung">Nutzungsbedingungen</a></nav></footer>
</body>
</html>
`;
const krumen = (liste) => ({ '@type': 'BreadcrumbList', itemListElement: liste.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) });
const datum = (d) => d.split('-').reverse().map(Number).join('.');

for (const s of SEITEN) {
  const a = s.a, url = `${HOST}/lernen/${s.id}/`, fach = W.FAECHER[s.fach], stufe = a.von === a.bis ? `Klasse ${a.von}` : `Klasse ${a.von} bis ${a.bis}`;
  const inhalt = [...a.body.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
  const formeln = /class="katex/.test([a.body, s.kurz, ...a.aufgaben.flatMap((x) => [x.q, x.a])].map((t) => W.html(t, opt)).join('') + a.karten.flat().map(zeile).join(''));
  const mehr = [...SEITEN.filter((x) => x !== s && x.fach === s.fach), ...SEITEN.filter((x) => x.fach !== s.fach)].slice(0, 4);
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': ['Article', 'LearningResource'], headline: s.titel, description: s.text, url, inLanguage: 'de', isAccessibleForFree: true, educationalLevel: stufe, about: s.h1, learningResourceType: 'Lernzettel mit Aufgaben', datePublished: '2027-01-01', dateModified: s.stand, image: `${HOST}/og7.jpg`, author: { '@type': 'Organization', name: 'NextClassmate', url: `${HOST}/info/` }, publisher: { '@type': 'Organization', name: 'NextClassmate', url: `${HOST}/` } },
    krumen([['NextClassmate', `${HOST}/`], ['Themen', `${HOST}/lernen/`], [s.h1, url]])] };
  const out = `${kopf({ titel: s.titel, text: s.text, url, tief: '../../', formeln, ld })}<main>
<article>
<nav class="krumen" aria-label="Pfad"><a href="../">Alle Themen</a><span>${fach}, ${stufe}</span></nav>
<div class="titel"><div><h1>${W.esc(s.h1)}</h1></div>${bild(s.fach)}</div>
<div class="kurz"><h2>Kurz gesagt</h2><p>${zeile(s.kurz)}</p></div>
<nav class="inhalt" aria-label="Inhalt"><ul>${inhalt.map((t) => `<li><a href="#${W.slug(t)}">${zeile(t)}</a></li>`).join('')}${s.rechner ? '<li data-js hidden><a href="#rechner">Rechner</a></li>' : ''}<li><a href="#aufgaben">Aufgaben mit Lösung</a></li></ul></nav>
<div class="text">
${html(a.body)}
</div>
${s.rechner ? `<section class="rechner" id="rechner" data-rechner="${s.rechner}" hidden></section>\n` : ''}<section class="aufgaben" id="aufgaben"><h2>Aufgaben mit Lösung</h2><p class="leise">Erst selbst versuchen, dann aufklappen.</p><ol>
${a.aufgaben.map((x) => `<li><div>${html(x.q)}<details><summary>Lösung</summary><div class="loesung">${html(x.a)}</div></details></div></li>`).join('\n')}
</ol></section>
<section class="merken"><h2>Zum Einprägen</h2><dl>${a.karten.map(([v, r]) => `<div><dt>${zeile(v)}</dt><dd>${zeile(r)}</dd></div>`).join('')}</dl></section>
<section class="app"><h2>Sitzt es schon?</h2><p>In der App gibt es dieses Thema als Karteikarten zum Abfragen, dazu über 500 weitere. Kostenlos, ohne Werbung und ohne Konto.</p><a class="btn" href="../../#wissen/${s.z}">In der App üben</a></section>
<p class="leise stand">Stand: ${datum(s.stand)}. Dieser Text ist mit KI geschrieben und mit KI nachgeprüft, nicht von einer Lehrkraft. Es können Fehler vorkommen. Im Zweifel gilt, was ihr im Unterricht besprochen habt.</p>
</article>
<section class="mehr"><h2>Weitere Themen</h2><ul>${mehr.map((x) => `<li><a href="../${x.id}/"><b>${W.esc(x.h1)}</b><span>${W.FAECHER[x.fach]}</span></a></li>`).join('')}</ul></section>
</main>
${s.rechner ? `<script src="../rechner.js?v=${V}"></script>\n` : ''}${fuss('../../')}`;
  fs.mkdirSync(path.join(root, 'lernen', s.id), { recursive: true });
  fs.writeFileSync(path.join(root, 'lernen', s.id, 'index.html'), out);
}

const faecher = [...new Set(SEITEN.map((s) => s.fach))], uebersicht = { titel: 'Schulthemen einfach erklärt | NextClassmate', text: 'Lernzettel für Mathe, Bio, Deutsch, Englisch und Geschichte: kurz erklärt, mit Bildern und Aufgaben mit Lösung. Kostenlos und ohne Anmeldung.' };
fs.writeFileSync(path.join(root, 'lernen/index.html'), `${kopf({ ...uebersicht, url: `${HOST}/lernen/`, tief: '../', ld: { '@context': 'https://schema.org', '@graph': [{ '@type': 'CollectionPage', name: 'Schulthemen einfach erklärt', url: `${HOST}/lernen/`, inLanguage: 'de' }, krumen([['NextClassmate', `${HOST}/`], ['Themen', `${HOST}/lernen/`]])] } })}<main class="liste">
<h1>Schulthemen einfach erklärt</h1><p class="vorspann">Kurz erklärt, mit Bildern und Aufgaben mit Lösung. Über 500 weitere Themen gibt es kostenlos in der App.</p>
${faecher.map((f) => `<section>${bild(f)}<div><h2>${W.FAECHER[f]}</h2><ul>${SEITEN.filter((s) => s.fach === f).map((s) => `<li><a href="${s.id}/"><b>${W.esc(s.h1)}</b><span>${W.esc(s.a.kurz)}</span></a></li>`).join('')}</ul></div></section>`).join('\n')}
</main>
${fuss('../')}`);

const neu = SEITEN.map((s) => s.stand).sort().pop(), karte = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8').replace(/ *<url><loc>[^<]*\/lernen\/[\s\S]*?<\/url>\n/g, '');
fs.writeFileSync(path.join(root, 'sitemap.xml'), karte.replace('</urlset>', [['', neu], ...SEITEN.map((s) => [`${s.id}/`, s.stand])].map(([p, d]) => `  <url><loc>${HOST}/lernen/${p}</loc><lastmod>${d}</lastmod></url>\n`).join('') + '</urlset>'));
fehler.forEach((f) => console.log('FEHLER ', f));
console.log(`${SEITEN.length} Themenseiten, ${fehler.length} Fehler`);
process.exit(fehler.length ? 1 : 0);
