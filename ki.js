/* NextClassmate – KI-Bot: Vorschau mit Nico. Er sagt, dass der KI-Bot bald kommt, und bei jedem Antippen, was er können wird.
   Es gibt noch keinen Bot, kein Eingabefeld, und es wird nichts gespeichert oder verschickt.
   Schalter MIT_KI in config.js, Aussehen in ki.css. kiTafelRechnung ist das Bild zu „Zusammen üben“ in premium.js. */
'use strict';

/* ---------- Handschrift aus den Vorlagen von „Meine Schrift“ ---------- */
function kiStrich(teil) {
  const p = teil.trim().split(/\s+/).map((s) => ({ ecke: s.endsWith('*'), xy: s.replace('*', '').split(',').map(Number) }));
  const griff = (i) => (p[i].ecke || !p[i - 1] || !p[i + 1] ? [0, 0] : [0, 1].map((k) => (p[i + 1].xy[k] - p[i - 1].xy[k]) / 6));
  return p.slice(1).reduce((d, b, i) => {
    const a = p[i].xy, g = griff(i), h = griff(i + 1);
    return `${d}C${(a[0] + g[0]).toFixed(1)} ${(a[1] + g[1]).toFixed(1)} ${(b.xy[0] - h[0]).toFixed(1)} ${(b.xy[1] - h[1]).toFixed(1)} ${b.xy.join(' ')}`;
  }, `M${p[0].xy.join(' ')}`);
}
// Schreibt den Text ab x, y (Oberkante); ab = wann der erste Strich beginnt (Sekunden nach dem Einblenden)
function kiHand(text, x, y, ab = 0, gross = 0.6) {
  let out = '', n = 0;
  for (const z of text) {
    if (z === ' ') { x += 15; continue; }
    const striche = GLYPH_TEMPLATE[z].split(';'), xs = striche.flatMap((s) => s.trim().split(/\s+/).map((q) => parseFloat(q))), links = Math.min(...xs);
    out += `<g transform="translate(${(x - links * gross).toFixed(1)} ${y}) scale(${gross})">${striche.map((s) => `<path class="zug" pathLength="1" style="--ab:${(ab + n++ * 0.13).toFixed(2)}s" d="${kiStrich(s)}"/>`).join('')}</g>`;
    x += (Math.max(...xs) - links) * gross + 7;
  }
  return out;
}
const kiWelle = (x, y, lang, hoch, n) => `M${x} ${y}${Array.from({ length: n }, (_, i) => `q${lang / 2} ${i % 2 ? hoch : -hoch} ${lang} 0`).join('')}`;

/* ---------- Tafel mit einem Rechenweg: Die Klassen k1 bis k4 schalten Teile des Bildes dazu ---------- */
function kiTafelRechnung() {
  const netz = [];
  for (let x = 10; x < 400; x += 20) netz.push(`M${x} 0V210`);
  for (let y = 10; y < 210; y += 20) netz.push(`M0 ${y}H400`);
  return `<path class="karo" d="${netz.join('')}"/><path class="rand" d="M50 0V210"/>
    <g class="blau">${kiHand('2x + 6 = 20', 72, 12, 0.2)}${kiHand('2x = 26', 72, 72, 1.8)}${kiHand('x = 13', 72, 132, 2.9)}</g>
    <g class="rot k1"><path class="zug" pathLength="1" transform="translate(9 0)" style="--lang:.6s" d="M196 86C174 78 146 84 141 101C136 121 160 128 180 125C203 122 211 104 199 91C192 84 178 82 166 84"/></g>
    <g class="rot k2"><path class="zug" pathLength="1" d="M160 107L206 97"/></g><g class="gut k2">${kiHand('14', 226, 72, 0.4)}</g>
    <g class="rot k3"><path class="zug" pathLength="1" d="M137 167L178 157"/></g><g class="gut k3">${kiHand('7', 226, 132, 0.4)}</g>
    <g class="gut k4"><path class="zug" pathLength="1" style="--lang:.45s" d="M282 152L298 170L334 122"/></g>`;
}

/* ---------- Nico: Der erste Satz steht beim Öffnen da, jedes Antippen zeigt den nächsten ---------- */
const KI_SAGT = [
  ['hallo', 'Der KI-Bot kommt bald!', 'Tipp mich an, dann sage ich dir, was ich können werde.'],
  ['daumen', 'Ich werde dir Schritt für Schritt erklären, was du nicht verstehst.'],
  ['denkt', 'Ich werde dir im Rechenweg die Zeile zeigen, in der etwas nicht stimmt.'],
  ['liest', 'Du wirst mir ein Foto von deiner Aufgabe schicken können.'],
  ['fokus', 'Ich werde dir erst Tipps geben, damit du selbst draufkommst.'],
  ['hallo', 'Ich werde dich vor einem Test abfragen.'],
  ['liest', 'Ich werde dir Lernzettel zu deinem Thema schreiben.'],
  ['denkt', 'Ich bin dann eine KI und kann mich auch mal irren. Aufsätze schreibe ich nicht für dich.'],
];
const KI_GROSS = ['fokus']; // diese Haltung gibt es auch in img/nico/gross
const kiNico = (n) => nicoBild(KI_SAGT[n][0], { gross: KI_GROSS.includes(KI_SAGT[n][0]) });
function renderKi() {
  if ($('#ki-main').firstChild) return; // Neuzeichnen lässt den Satz stehen, bei dem man gerade ist
  let n = 0, naechster = null;
  const satz = el('p', { class: 'ki-satz', 'aria-live': 'polite' }), nico = el('button', { type: 'button', class: 'ki-nico', 'aria-label': 'Nico antippen' });
  const zeig = (bild) => {
    const [, text, klein] = KI_SAGT[n];
    satz.replaceChildren(el('span', {}, el('b', {}, text), klein && el('small', {}, klein))); nico.replaceChildren(bild);
    naechster = kiNico((n + 1) % KI_SAGT.length); // lädt schon, damit Nico beim Antippen nicht kurz verschwindet
  };
  $('#ki-main').replaceChildren(el('div', { class: 'ki-buehne', onclick: () => { n = (n + 1) % KI_SAGT.length; zeig(naechster); } }, satz, nico));
  zeig(kiNico(0));
}
