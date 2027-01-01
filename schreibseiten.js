/* NextClassmate – Seiten zum Schreiben: leere Blätter (liniert, kariert oder ganz leer) im Ordner, beschrieben mit Finger, Stift oder Maus.
   Im Ordner steht ein Eintrag der art „heft“: papiere nennt je Seite das Papier, geschrieben wird mit dem Fenster aus aufsblatt.js.
   Gespeichert werden nur die Striche, auf diesem Gerät in der Datenbank des Browsers wie alles in dateien.js. Nichts davon wird übertragen. */
'use strict';

const HS_PAPIER = [['liniert', 'Liniert'], ['kariert', 'Kariert'], ['leer', 'Leer']];
const HS_KARO = /^(mathe|physik|chemie|informatik|technik)/i; // Fächer, in denen man eher auf Karo schreibt
// Ein leeres A4-Blatt, b Pixel breit. Karos sind 5 mm groß, Linien haben 9 mm Abstand
function hsPapier(art, b) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), mm = b / 210; c.width = Math.round(b); c.height = Math.round(b * 297 / 210);
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.strokeStyle = '#bccae8'; x.lineWidth = Math.max(0.6, mm * 0.22); x.beginPath();
  if (art === 'liniert') for (let y = 27; y < 292; y += 9) { x.moveTo(0, y * mm); x.lineTo(c.width, y * mm); }
  if (art === 'kariert') { for (let i = 5; i < 210; i += 5) { x.moveTo(i * mm, 0); x.lineTo(i * mm, c.height); } for (let i = 3.5; i < 297; i += 5) { x.moveTo(0, i * mm); x.lineTo(c.width, i * mm); } }
  x.stroke(); return c;
}
const hsMasse = (papiere) => papiere.map(() => [210, 297]);
function hsWahl(an, tun) {
  const k = el('div', { class: 'hs-papier', role: 'group', 'aria-label': 'Papier' }, HS_PAPIER.map(([art, name]) => el('button', { type: 'button', 'aria-pressed': String(art === an), onclick: (e) => {
    $$('button', k).forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); tun(art);
  } }, el('span', { 'aria-hidden': 'true' }, hsPapier(art, 560)), name))); return k;
}

/* ---------- Neu anlegen ---------- */
async function hsNeu(hier) {
  let S; try { S = await daStand(); } catch (e) { toast(daFehler(e)); return; }
  const jetzt = daJetzt(), ort = hier || (S.orte.has(jetzt) ? jetzt : ''), o = S.orte.get(ort); let art = HS_KARO.test(o?.eltern?.name || o?.name || '') ? 'kariert' : 'liniert';
  const f = daFelder(S, { name: (k) => daScanName(S, k, 'Seiten'), ort, hinweis: !hier && ort && 'Vorschlag aus deinem Stundenplan' });
  const knopf = el('button', { class: 'btn primary' }, 'Losschreiben');
  const fenster = npDialog('Seiten zum Schreiben', 'da-aendern', el('form', { class: 'np-in', onsubmit: async (e) => {
    e.preventDefault(); if (knopf.disabled) return; knopf.disabled = true;
    try {
      const w = f.werte(), d = await daNeu({ ...w, art: 'heft', endung: '.pdf', mime: 'application/pdf', seiten: 1, papiere: [art], masse: hsMasse([art]) }, []);
      fenster.close(); if (currentView === 'dateien' && daWo !== w.ort) daAuf(w.ort);
      hsAuf(d, true); if (matchMedia('(pointer: coarse)').matches) toast('Mit einem Finger schreibst du. Mit zwei Fingern verschiebst und vergrößerst du.');
    } catch (x) { knopf.disabled = false; toast(daFehler(x)); }
  } }, hsWahl(art, (a) => { art = a; }), f.knoten, knopf, el('p', { class: 'np-klein' }, 'Deine Seiten bleiben auf diesem Gerät.')));
}
const hsAuf = (d, frisch = false) => aufsBlatt(d, () => renderDateien(), frisch);

/* ---------- Im Schreibfenster: Seiten dazu und weg, Papier, PDF ---------- */
// h kommt aus aufsBlatt: { q, buehne, rolle, dlg, d() , sichern(), rein(nr), raus(nr), neu(), setD(d), frisch }
function hsWerkzeug(h) {
  const { q, buehne, rolle } = h;
  // Die Seite, die gerade am meisten zu sehen ist
  const hier = () => { const r = rolle.getBoundingClientRect(), teil = (s) => { const k = s.getBoundingClientRect(); return Math.min(k.bottom, r.bottom) - Math.max(k.top, r.top); }; return buehne.seiten.reduce((best, s, i, a) => (teil(s) > teil(a[best]) ? i : best), 0); };
  const dazu = (nr, papier) => {
    if (q.n >= AU_SEITEN) { toast(`Mehr als ${AU_SEITEN} Seiten passen nicht zusammen. Leg im Ordner neue Seiten an.`); return; }
    q.papiere.splice(nr, 0, papier); q.n = q.papiere.length; h.rein(nr); buehne.rein(nr); h.neu(); buehne.seiten[nr].scrollIntoView({ block: 'start' });
  };
  const weg = (nr) => {
    if (!confirm(`Seite ${nr + 1} löschen? Was darauf steht, ist dann weg.`)) return;
    q.papiere.splice(nr, 1); q.n = q.papiere.length; buehne.raus(nr); h.raus(nr); h.neu();
  };
  const papier = (nr) => {
    const fenster = npDialog(`Papier für Seite ${nr + 1}`, 'da-aendern', el('div', { class: 'np-in' }, hsWahl(q.papiere[nr], (art) => { q.papiere[nr] = art; buehne.grund(nr); h.neu(); fenster.close(); })));
  };
  const pdf = async () => {
    try { await h.sichern(); } catch (e) { toast(daFehler(e)); return; }
    const d = h.d(); let datei = null; const knopf = el('button', { type: 'button', class: 'btn primary', disabled: true, onclick: () => daTeilen(datei) }, 'PDF wird gemacht …');
    const fenster = npDialog('Als PDF speichern', 'da-aendern', el('div', { class: 'np-in' }, el('p', { class: 'muted' }, `${d.name}, ${wPl(q.n, 'Seite', 'Seiten')}`), knopf));
    try {
      datei = await auDatei(d, [], await auLaden(d.id), daDateiName(d), () => fenster.open); if (!datei) return;
      knopf.replaceChildren(uiIcon('download'), ' Speichern'); knopf.disabled = false;
    } catch (e) { fenster.close(); toast('Das PDF hat nicht geklappt. Versuch es nochmal.'); }
  };
  const korb = async () => {
    try { await h.sichern(); await daAendern({ ...h.d(), weg: Date.now() }); h.dlg.zu = true; h.dlg.close(); toast('Im Papierkorb'); } catch (e) { toast('Löschen hat nicht geklappt'); }
  };
  const name = async () => { try { await h.sichern(); } catch (e) { toast(daFehler(e)); return; } daAendernFenster(h.d(), h.setD); };
  const menue = () => {
    const nr = hier(), zeile = (icon, titel, text, tun) => lnZeile(icon, titel, text, () => { fenster.close(); tun(); });
    const fenster = npDialog(`Seite ${nr + 1} von ${q.n}`, 'da-aendern', el('div', { class: 'da-wahl' },
      zeile('plus', 'Seite danach einfügen', '', () => dazu(nr + 1, q.papiere[nr])), zeile('notebook', 'Papier ändern', HS_PAPIER.find(([k]) => k === q.papiere[nr])?.[1], () => papier(nr)),
      q.n > 1 && zeile('trash-2', 'Diese Seite löschen', '', () => weg(nr)),
      zeile('download', 'Als PDF speichern', 'Alle Seiten', pdf), zeile('pencil', 'Name und Ordner', '', name), zeile('trash-2', 'Alles in den Papierkorb', `Lässt sich ${DA_TAGE} Tage lang zurückholen`, korb)));
  };
  $('.au-stapel', rolle).append(el('button', { type: 'button', class: 'hs-dazu', onclick: () => dazu(q.n, q.papiere[q.n - 1]) }, uiIcon('plus'), ' Neue Seite'));
  return el('button', { type: 'button', class: 'sc-x', 'aria-label': 'Seiten, Papier und Speichern', onclick: menue }, uiIcon('ellipsis'));
}
