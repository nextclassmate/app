/* NextClassmate – Admin-Board: das Punktraster.
   Oben: kleine Bausteine aus Punkten für die Übersicht. Unten: die Animation. Sie läuft klein als Kachel in der Übersicht
   und füllt auf Klick den ganzen Bildschirm. Sie zeigt nur Anzahlen, nie Namen oder Texte von Nutzern. */
'use strict';
const teil = (id) => document.getElementById(id); // diese Datei lädt vor admin.js, $ gibt es hier beim Start noch nicht
const SCHRIFT = '"Geist",sans-serif';
const klemm = (x) => Math.min(1, Math.max(0, x));
const weich = (x) => { x = klemm(x); return x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2; };
const feder = (x) => (x <= 0 ? 0 : x > 2 ? 1 : 1 - Math.exp(-6.2 * x) * (Math.cos(7 * x) + .886 * Math.sin(7 * x))); // schwingt leicht nach
const wenigBewegung = matchMedia('(prefers-reduced-motion:reduce)');

// Malt in ein kleines Bild und misst, wie voll jedes Feld ist. Rot steht für „wartet auf dich“.
const FEIN = 8;
function abtasten(spalten, zeilen, malen) {
  const c = document.createElement('canvas'); c.width = spalten * FEIN; c.height = zeilen * FEIN;
  const q = c.getContext('2d', { willReadFrequently: true });
  q.scale(FEIN, FEIN); q.fillStyle = '#fff'; malen(q);
  const b = q.getImageData(0, 0, c.width, c.height).data, wert = new Float32Array(spalten * zeilen), warn = new Uint8Array(spalten * zeilen);
  for (let i = 0; i < wert.length; i++) {
    const x0 = i % spalten * FEIN, y0 = Math.floor(i / spalten) * FEIN;
    let summe = 0, gruen = 0;
    for (let y = y0; y < y0 + FEIN; y++) for (let x = x0; x < x0 + FEIN; x++) { const k = (y * c.width + x) * 4; summe += b[k + 3]; gruen += b[k + 1] * b[k + 3] / 255; }
    wert[i] = summe / FEIN / FEIN / 255; warn[i] = summe && gruen < summe / 2 ? 1 : 0;
  }
  return { wert, warn };
}

/* ---------- Bausteine für die Übersicht ---------- */
const zahlBilder = new Map();
// Eine Zahl aus Punkten. Die Höhe kommt aus dem CSS, vorgelesen wird der normale Text.
function punktzahl(text, zeilen = 11) {
  const id = `${zeilen}|${text}`;
  if (!zahlBilder.has(id)) {
    const px = zeilen / .72, q = document.createElement('canvas').getContext('2d');
    q.font = `700 ${px}px ${SCHRIFT}`;
    const spalten = Math.ceil(q.measureText(text).width);
    const { wert } = abtasten(spalten, zeilen, (g) => { g.font = q.font; g.textBaseline = 'alphabetic'; g.fillText(text, 0, zeilen - .1); });
    let d = '';
    wert.forEach((w, i) => { if (w > .22) { const r = .2 + .26 * w; d += `M${(i % spalten + .5 - r).toFixed(2)},${Math.floor(i / spalten) + .5}a${r.toFixed(2)},${r.toFixed(2)} 0 1 0 ${(2 * r).toFixed(2)},0a${r.toFixed(2)},${r.toFixed(2)} 0 1 0 ${(-2 * r).toFixed(2)},0`; } });
    if (zahlBilder.size > 200) zahlBilder.clear();
    zahlBilder.set(id, [spalten, d]);
  }
  const [spalten, d] = zahlBilder.get(id);
  return el('span', { class: 'pz' }, svg('svg', { viewBox: `0 0 ${spalten} ${zeilen}`, 'aria-hidden': 'true' }, svg('path', { d })), el('span', { class: 'nur-vorlesen' }, text));
}
// Eine Reihe Punkte: ein Punkt je Konto. Bei sehr vielen Konten steht ein Punkt für mehrere.
function punktreihe(an, alle, hoechstens = 60) {
  const n = Math.min(alle, hoechstens), hell = an ? Math.max(1, Math.round(an / Math.max(1, alle) * n)) : 0;
  return el('span', { class: 'reihe', 'aria-hidden': 'true' }, Array.from({ length: n }, (_, i) => el('i', { class: i < hell ? 'an' : null })));
}

/* ---------- Animation ----------
   Ohne kasten läuft sie klein in einer Kachel, mit kasten füllt sie den Bildschirm. */
function punktfilm({ kasten, flaeche, titel, text: zeile, stand }) {
  const g = flaeche.getContext('2d'), klein = !kasten;
  const HALT = 6500, WECHSEL = 2100;
  let offen = false, szenen = [], nr = 0, seit = 0, vorher = null, zu = null, bild = 0, letztes = 0, NX = 0, NY = 0, P = 0, ox = 0, oy = 0, breite = 0, hoehe = 0, farben = [];

  // Größte Schrift, die in die Breite b und Höhe h passt
  function gross(q, text, x, y, b, h) {
    q.font = `700 100px ${SCHRIFT}`; q.textAlign = 'center'; q.textBaseline = 'alphabetic';
    const px = Math.min(h / .72, b / q.measureText(text).width * 100);
    q.font = `700 ${px}px ${SCHRIFT}`; q.fillText(text, x, y + px * .355);
  }
  function bauen() {
    if (!daten || !NX) return;
    const k = daten.konten, hoch = NY > NX, liste = [], pro = k.gesamt || 1;
    const neu = [['meldungen', 'Meldung', 'Meldungen'], ['feedback', 'Feedback', 'Feedbacks'], ['fehler', 'Fehler', 'Fehler']].map(([art, eins, viele]) => [neue(art), eins, viele]).filter(([n]) => n);
    const szene = (titel, text, malen, worte = []) => liste.push({ titel, text, worte, malen });
    const zeitraum = `In den letzten ${daten.tage === 365 ? '12 Monaten' : `${daten.tage} Tagen`}`;

    // In der Übersicht steht diese Zahl schon groß daneben
    if (!klein) szene(zahlwort(k.gesamt, 'Konto', 'Konten'), k.neu ? `${de(k.neu)} neu i${zeitraum.slice(1)}` : 'So viele sind angemeldet', (q) => gross(q, de(k.gesamt), NX / 2, NY / 2, NX * .84, NY * .88));

    // Links die Zahl, rechts ein Kreis je Konto. Leuchtende Kreise waren heute da.
    const fx = hoch ? 2 : NX * .46, fy = hoch ? NY * .46 : 2, fb = NX - fx - 2, fh = NY - fy - 2;
    let s = Math.floor(Math.min(fb, fh)); while (s > 1 && Math.floor(fb / s) * Math.floor(fh / s) < k.gesamt) s--;
    const spalten = Math.floor(fb / s), passen = Math.min(k.gesamt, spalten * Math.floor(fh / s)), hell = passen < k.gesamt ? Math.round(k.heute / pro * passen) : k.heute;
    const rx = fx + (fb - Math.min(passen, spalten) * s) / 2, ry = fy + (fh - Math.ceil(passen / spalten) * s) / 2;
    szene(k.heute === 1 ? '1 Konto war heute da' : `${de(k.heute)} Konten waren heute da`, `${s > 1 && !klein ? 'Jeder Kreis ist ein Konto. ' : ''}${k.jetzt ? `Gerade ${k.jetzt === 1 ? 'ist 1' : `sind ${de(k.jetzt)}`} aktiv` : 'Gerade ist niemand aktiv'}`, (q) => {
      gross(q, de(k.heute), hoch ? NX / 2 : NX * .22, hoch ? NY * .22 : NY / 2, hoch ? NX * .8 : NX * .36, hoch ? NY * .36 : NY * .8);
      for (let i = 0; i < passen; i++) { q.globalAlpha = i < hell ? 1 : .27; q.beginPath(); q.arc(rx + (i % spalten + .5) * s, ry + (Math.floor(i / spalten) + .5) * s, Math.max(.5, s * .4), 0, 7); q.fill(); }
      q.globalAlpha = 1;
    });

    const konten = verlauf === 'konten', reihe = konten ? daten.konten_tage : daten.geraete_tage;
    const woche = Array.from({ length: 7 }, (_, i) => plus(daten.heute, i - 6)).map((t) => ({ t, w: reihe[t] ?? (konten ? null : 0) }));
    const max = Math.max(1, ...woche.map((x) => x.w || 0)), fach = NX / 7, breit = Math.round(fach * .7), unten = NY - 5, platz = unten - 6;
    const x0 = (i) => Math.round(i * fach + (fach - breit) / 2), h = (w) => Math.round(w / max * platz);
    szene(`Aktive ${konten ? 'Konten' : 'Geräte'} pro Tag`, `In den letzten 7 Tagen${konten && !klein ? `, zusammen ${zahlwort(k.woche, 'Konto', 'verschiedene Konten')}` : ''}`,
      (q) => woche.forEach((x, i) => { if (x.w) { q.beginPath(); q.roundRect(x0(i), unten - h(x.w), breit, h(x.w), 1.5); q.fill(); } }),
      woche.flatMap((x, i) => [{ x: x0(i) + breit / 2, y: unten + 2.6, t: kurz(x.t, { weekday: 'short' }), px: 2.1 }, { x: x0(i) + breit / 2, y: unten - h(x.w || 0) - 2.6, t: x.w == null ? '–' : de(x.w), px: 2.9, fett: true }]));

    const summe = daten.bereiche.reduce((a, b) => a + b.anzahl, 0);
    if (summe) {
      const top = daten.bereiche.slice(0, klein ? 3 : 4), fachH = NY / top.length, balkenH = Math.max(2, Math.floor(fachH - 5.5));
      szene('Was am meisten benutzt wird', `${zeitraum}${klein ? '' : ', nur Geräte mit Statistik'}`,
        (q) => top.forEach((b, i) => { const y = Math.round(i * fachH + 4.2); q.globalAlpha = .2; q.fillRect(2, y, NX - 4, balkenH); q.globalAlpha = 1; q.fillRect(2, y, Math.max(1, Math.round((NX - 4) * b.anzahl / top[0].anzahl)), balkenH); }),
        top.flatMap((b, i) => [{ x: 2, y: Math.round(i * fachH + 4.2) - 2.1, t: bereich(b.name), px: 2.5, fett: true, seite: 'left' }, { x: NX - 2, y: Math.round(i * fachH + 4.2) - 2.1, t: `${Math.round(b.anzahl / summe * 100)} %`, px: 2.5, fett: true, seite: 'right' }]));
    }

    if (neu.length) {
      const w = NX / (hoch ? 1 : neu.length), hh = NY / (hoch ? neu.length : 1);
      const mitte = (i) => [hoch ? NX / 2 : (i + .5) * w, hoch ? (i + .5) * hh : NY / 2];
      szene('Das wartet auf dich', klein ? 'Mehr dazu bei „Braucht dich“' : 'Klick auf den Bildschirm, um es zu lesen',
        (q) => { q.fillStyle = '#f00'; neu.forEach(([n], i) => gross(q, de(n), mitte(i)[0], mitte(i)[1] - 3, w * .74, Math.min(hh - 12, NY * .72))); },
        neu.map(([n, eins, viele], i) => ({ x: mitte(i)[0], y: mitte(i)[1] + Math.min(hh / 2 - 2.6, NY * .36 + 3), t: n === 1 ? eins : viele, px: 3, fett: true })));
    }

    const jetzt = new Date();
    szene(jetzt.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }), teil('board').classList.contains('gestoert') ? `${klein ? '' : 'Keine Verbindung. '}Die Zahlen sind von ${new Date(geladen).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr` : 'Die Zahlen kommen jede Minute neu', (q) => gross(q, jetzt.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }), NX / 2, NY / 2, NX * .88, NY * .8));

    szenen = liste.map((x) => {
      const m = abtasten(NX, NY, x.malen);
      // Hinter Wörtern gehen die Punkte ganz aus, damit man sie gut lesen kann
      for (const t of x.worte) {
        g.font = `${t.fett ? 700 : 500} ${t.px}px ${SCHRIFT}`;
        const b = g.measureText(t.t).width, l = t.seite === 'left' ? t.x : t.seite === 'right' ? t.x - b : t.x - b / 2;
        for (let y = Math.max(0, Math.floor(t.y - t.px * .55)); y < Math.min(NY, t.y + t.px * .55); y++) for (let i = Math.max(0, Math.floor(l - .6)); i < Math.min(NX, l + b + .6); i++) m.wert[y * NX + i] = -1;
      }
      return { ...x, ...m };
    });
    if (nr >= szenen.length) nr = 0;
    stand.replaceChildren(...szenen.map(() => el('i')));
    beschriften();
  }
  function beschriften() {
    const s = szenen[nr]; if (!s) return;
    titel.textContent = s.titel; zeile.textContent = s.text;
    [...stand.children].forEach((p, i) => p.classList.toggle('an', i === nr));
  }
  function messen() {
    const B = flaeche.clientWidth, H = flaeche.clientHeight, d = Math.min(2, devicePixelRatio || 1);
    if (!B || !H || (B === breite && H === hoehe)) return;
    breite = B; hoehe = H; NX = B > H && !klein ? 82 : 46; P = B / NX; NY = Math.max(10, Math.floor(H / P)); ox = P / 2; oy = (H - NY * P) / 2 + P / 2;
    flaeche.width = Math.round(B * d); flaeche.height = Math.round(H * d); g.setTransform(d, 0, 0, d, 0, 0);
    vorher = null; bauen();
  }
  function farbenHolen() {
    const s = getComputedStyle(document.documentElement);
    farben = ['--licht', '--warn'].map((n) => s.getPropertyValue(n).trim());
  }
  const STUFEN_HELL = 14;
  function malen(t) {
    if (klein && !flaeche.isConnected) offen = false; // eine andere Seite ist offen
    bild = offen ? requestAnimationFrame(malen) : 0;
    if (klein && (Ruhebild.offen || !flaeche.clientWidth)) return; // verdeckt oder am Handy ausgeblendet
    const z = szenen[nr]; if (!z) return;
    let v = t - seit;
    if (v > HALT + WECHSEL && !zu) { vorher = z; nr = (nr + 1) % szenen.length; seit = t; v = 0; beschriften(); }
    const ruhig = v > WECHSEL + 400 && !zu;
    if (ruhig && t - letztes < (wenigBewegung.matches ? 900 : 32)) return; // im Stand reichen 30 Bilder pro Sekunde, das schont den Rechner
    letztes = t;
    const ziel = szenen[nr], alt = vorher, still = wenigBewegung.matches;
    const toepfe = Array.from({ length: STUFEN_HELL * 2 }, () => new Path2D()), B = flaeche.clientWidth, H = flaeche.clientHeight;
    g.clearRect(0, 0, B, H);
    const schluss = zu && (t - zu.seit) / 1000;
    if (zu) { if (schluss > .85 || still) { fertig(); return; } const grund = new Path2D(); for (let i = 0; i < NX * (NY + 2); i++) { const x = ox + i % NX * P, y = oy + (Math.floor(i / NX) - 1) * P, r = P * .75 * zuAnteil(x, y, schluss); if (r > .3) { grund.moveTo(x + r, y); grund.arc(x, y, r, 0, 6.3); } } g.fillStyle = '#000'; g.fill(grund); }
    for (let i = 0; i < NX * NY; i++) {
      const sx = i % NX, sy = Math.floor(i / NX), x = ox + sx * P, y = oy + sy * P;
      const nach = still ? 9 : v / 1000 - (sx / NX * .75 + (NY - sy) / NY * .25) * .95, a0 = alt ? alt.wert[i] ?? 0 : 0;
      const a = nach <= 0 ? a0 : a0 + (ziel.wert[i] - a0) * feder(nach * 1.15);
      const welle = nach > 0 && nach < .5 ? Math.sin(nach / .5 * Math.PI) * .42 : 0, atmen = still ? 0 : .055 * Math.sin(sx * .28 + sy * .2 - t / 480);
      let r = a < 0 ? .08 * P * (1 + a) : P * Math.min(.5, .08 + .38 * a * (1 + atmen)); r += welle * .28 * P * (a < -.5 ? 0 : 1);
      if (zu) r *= zuAnteil(x, y, schluss);
      if (r < .15) continue;
      const hell = klemm(.17 + Math.max(0, a) * .83 + welle * .5), warn = nach > .12 ? ziel.warn[i] : alt ? alt.warn[i] : 0;
      const p = toepfe[Math.round(hell * (STUFEN_HELL - 1)) + (warn ? STUFEN_HELL : 0)];
      p.moveTo(x + r, y); p.arc(x, y, r, 0, 6.3);
    }
    toepfe.forEach((p, i) => { g.globalAlpha = (i % STUFEN_HELL) / (STUFEN_HELL - 1); g.fillStyle = farben[i < STUFEN_HELL ? 0 : 1]; g.fill(p); });
    if (!zu) for (const [s, deck] of [[alt, 1 - v / 350], [ziel, still ? 1 : (v - 1300) / 600]]) {
      if (!s || deck <= 0) continue;
      g.globalAlpha = klemm(deck); g.fillStyle = '#fff'; g.textBaseline = 'middle';
      for (const w of s.worte) { g.textAlign = w.seite || 'center'; g.font = `${w.fett ? 700 : 500} ${w.px * P}px ${SCHRIFT}`; g.fillText(w.t, w.x * P, oy - P / 2 + w.y * P); }
    }
    g.globalAlpha = 1;
  }
  // Beim Klick löst sich das Bild von der Klickstelle aus in Punkte auf
  const zuAnteil = (x, y, s) => 1 - weich((s - Math.hypot(x - zu.x, y - zu.y) / zu.weit * .5) / .32);
  function fertig() { offen = false; zu = null; cancelAnimationFrame(bild); bild = 0; kasten.hidden = true; kasten.classList.remove('geht'); }
  new ResizeObserver(() => { if (offen && !zu) messen(); }).observe(flaeche);
  return {
    // Nur für die Kachel: läuft los, sobald sie auf der Seite steht
    laufen() {
      if (offen) return;
      offen = true; vorher = null; farbenHolen(); messen(); beschriften(); seit = performance.now();
      bild = requestAnimationFrame(malen);
    },
    get offen() { return offen && !zu; },
    zeigen() {
      if (offen || !daten || teil('board').hidden) return;
      tipp(); farbwahl(false);
      offen = true; zu = null; nr = 0; vorher = null; kasten.hidden = false; teil('board').inert = true;
      farbenHolen(); breite = 0; messen(); seit = performance.now(); kasten.focus({ preventScroll: true });
      bild = requestAnimationFrame(malen);
    },
    schliessen(x = innerWidth / 2, y = innerHeight / 2) {
      if (!offen || zu) return;
      teil('board').inert = false; kasten.classList.add('geht');
      zu = { x, y, seit: performance.now(), weit: Math.max(Math.hypot(x, y), Math.hypot(innerWidth - x, y), Math.hypot(x, innerHeight - y), Math.hypot(innerWidth - x, innerHeight - y)) };
      if (document.hidden) fertig();
    },
    sofortZu() { teil('board').inert = false; fertig(); },
    auffrischen() { if (offen && !zu) { farbenHolen(); bauen(); } },
  };
}
const Ruhebild = punktfilm({ kasten: teil('raster'), flaeche: teil('raster-bild'), titel: teil('raster-titel'), text: teil('raster-text'), stand: teil('raster-stand') });
teil('raster').addEventListener('click', (e) => Ruhebild.schliessen(e.clientX || undefined, e.clientY || undefined));
teil('raster').addEventListener('keydown', (e) => { if (!['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(e.key)) { e.preventDefault(); Ruhebild.schliessen(); } });

// Die Kachel gibt es nur einmal. Beim Auffrischen der Übersicht zieht sie um, die Animation läuft dabei weiter.
let filmKachel = null, Film = null;
function animationKachel() {
  if (!filmKachel) {
    const teile = { flaeche: el('canvas', { 'aria-hidden': 'true' }), titel: el('strong'), text: el('small'), stand: el('span', { class: 'raster-stand', 'aria-hidden': 'true' }) };
    filmKachel = el('button', { class: 'k film', 'aria-label': 'Animation groß zeigen', title: 'Klick zeigt die Animation groß', onclick: () => Ruhebild.zeigen() }, teile.flaeche, el('span', { class: 'film-fuss' }, el('span', {}, teile.titel, teile.text), teile.stand));
    Film = punktfilm(teile);
  }
  return filmKachel;
}
