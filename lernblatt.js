/* NextClassmate – Mit dem eigenen Blatt lernen (dateien.js, Knopf „Lernen“): Stellen zuhalten und abfragen, Karteikarten aus dem Blatt.
   Zugehaltene Stellen liegen neben dem Original im Eintrag „inhalt“ unter decken, je Seite eine Liste aus [x, y, Breite, Höhe] als Anteile der Seitenbreite.
   Die Texterkennung (scan.js) läuft auf dem Gerät. In die Karteikarte kommt nur der Text, nie ein Bild vom Blatt. */
'use strict';

// Fenster mit allen Seiten. zieh(nr, [x, y, b, h], fertig) bekommt den Rahmen, den man gerade aufzieht
async function lbFenster(d, fertig, titel, { kannZiehen, zieh, malen, ende }) {
  let q, schrift, decken; try { const i = await daTun('readonly', (l, x) => x.get(d.id)); schrift = i.schrift || []; decken = (i.decken || []).map((l) => l || []); q = await auSeiten(d, i.teile); } catch (e) { toast('Das geht mit dieser Datei leider nicht.'); fertig(d); return null; }
  if (q.n > AU_SEITEN) { q.zu(); toast(`Das geht bei Dateien bis ${AU_SEITEN} Seiten`); fertig(d); return null; }
  const dlg = el('dialog', { class: 'da-voll au lb', tabindex: '-1', 'aria-label': `${titel}: ${d.name}` }), rolle = el('div', { class: 'au-rolle' }), leiste = el('div', { class: 'au-leiste' }), links = el('span', { class: 'lb-links' });
  const buehne = auBuehne(d, q, dlg, rolle, async (nr) => {
    const s = buehne.seiten[nr], l = schrift[nr] || []; if (l.length) { await auSchriftDa(l); if (!s.nah || !dlg.open) return; $('.au-folie', s)?.remove(); $('.au-grund', s)?.after(auFolie(s, l)); }
    malen(nr);
  });
  let zug = null; const rahmen = el('i', { class: 'lb-rahmen' });
  // Wer nur über eine Zeile wischt, bekommt trotzdem die ganze Zeile
  const kasten = (x, y) => {
    const v = zug.seite.clientHeight / zug.seite.clientWidth, voll = (a, b, max) => { let von = Math.min(a, b), bis = Math.max(a, b); if (bis - von < 0.034) { const m = (von + bis) / 2; von = m - 0.017; bis = m + 0.017; } von = Math.max(0, von); return [auRund(von), auRund(Math.min(max, bis) - von)]; };
    const [kx, b] = voll(zug.x, x, 1), [ky, h] = voll(zug.y, y, v); return [kx, ky, b, h];
  };
  const weg = () => { zug = null; rahmen.remove(); };
  rolle.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || !kannZiehen()) return;
    if (buehne.runter(e)) { weg(); return; }
    const s = e.target.closest('.au-seite'); if (!s || zug) return;
    const decke = e.target.closest('button'); if (!decke) { e.preventDefault(); rolle.setPointerCapture(e.pointerId); } // auf einer zugehaltenen Stelle: antippen entfernt sie, wischen hält die nächste Zeile zu
    const [x, y] = auOrt(e, s); zug = { id: e.pointerId, seite: s, x, y, weit: false };
  });
  rolle.addEventListener('pointermove', (e) => {
    if (buehne.zug(e) || e.pointerId !== zug?.id) return; const [x, y] = auOrt(e, zug.seite);
    if (Math.hypot(x - zug.x, y - zug.y) * zug.seite.clientWidth > 6 && !zug.weit) { zug.weit = true; rolle.setPointerCapture(e.pointerId); } if (!zug.weit) return;
    lbLege(rahmen, zug.seite, kasten(x, y)); if (!rahmen.isConnected) zug.seite.append(rahmen);
  });
  const los = (e) => {
    if (buehne.los(e) || e.pointerId !== zug?.id) return; const z = zug, k = z.weit && e.type === 'pointerup' && kasten(...auOrt(e, z.seite)); weg(); if (k) zieh(+z.seite.dataset.nr, k);
  };
  rolle.addEventListener('pointerup', los); rolle.addEventListener('pointercancel', los);
  rolle.addEventListener('touchmove', (e) => { if (kannZiehen()) e.preventDefault(); }, { passive: false });
  let schluss = false; const zu = async () => { if (schluss) return; schluss = true; try { await ende?.(); dlg.close(); } catch (e) { schluss = false; toast(daFehler(e)); } };
  dlg.addEventListener('cancel', (e) => { if (e.target !== dlg) return; e.preventDefault(); zu(); });
  dlg.addEventListener('close', (e) => { if (e.target !== dlg) return; buehne.zu(); dlg.remove(); fertig(d); });
  dlg.append(el('header', { class: 'sc-top' }, links, el('b', { class: 'keep-emo' }, d.name), el('button', { type: 'button', class: 'btn primary', onclick: zu }, 'Fertig')), rolle, leiste);
  return { dlg, rolle, leiste, links, q, decken, seiten: buehne.seiten, neuD: (x) => { d = x; }, auf: () => { document.body.append(dlg); dlg.showModal(); dlg.focus(); buehne.auf(); } };
}
function lbLege(k, seite, [x, y, b, h]) { const v = seite.clientHeight / seite.clientWidth; k.style.cssText = `left:${x * 100}%;top:${y / v * 100}%;width:${b * 100}%;height:${h / v * 100}%`; }

/* ---------- Zuhalten und abfragen ---------- */
async function blattAbfragen(d, fertig) {
  let f, art = 'zu', neu = false; const auf = new Set(), zurueck = []; // auf: gerade aufgedeckte Stellen
  const alle = () => f.decken.flatMap((l) => l || []);
  const malen = (nr) => {
    const s = f.seiten[nr]; $$('.lb-decke', s).forEach((k) => k.remove());
    (f.decken[nr] || []).forEach((k, i) => {
      const b = el('button', { type: 'button', class: 'lb-decke' }), zeig = () => { const o = auf.has(k); b.classList.toggle('auf', o); b.setAttribute('aria-label', art === 'zu' ? `Stelle ${i + 1} nicht mehr zuhalten` : `Stelle ${i + 1}, ${o ? 'aufgedeckt' : 'zugehalten'}`); };
      b.addEventListener('click', () => { if (art === 'zu') setze(nr, f.decken[nr].filter((x) => x !== k)); else { if (!auf.delete(k)) auf.add(k); zeig(); zeichne(); } });
      lbLege(b, s, k); zeig(); s.append(b);
    });
  };
  const setze = (nr, l) => { zurueck.push([nr, f.decken[nr] || []]); f.decken[nr] = l; neu = true; malen(nr); zeichne(); };
  const sichern = async () => {
    if (!neu) return; const da = (await daAlle()).find((x) => x.id === d.id); if (!da) return;
    const decken = Array.from({ length: f.q.n }, (_, i) => f.decken[i] || []), n = { ...da, decken: alle().length };
    await daTun('readwrite', (l, i) => { l.put(n); auInhalt(i, d.id, { decken }); }); neu = false; f.neuD(n);
  };
  f = await lbFenster(d, fertig, 'Abfragen', { kannZiehen: () => art === 'zu', zieh: (nr, k) => setze(nr, [...(f.decken[nr] || []), k]), malen, ende: sichern }); if (!f) return;
  const undo = el('button', { type: 'button', class: 'sc-x', 'aria-label': 'Rückgängig', onclick: () => { const z = zurueck.pop(); if (!z) return; f.decken[z[0]] = z[1]; neu = true; malen(z[0]); zeichne(); } }, uiIcon('undo-2'));
  const wechsel = (a) => { art = a; auf.clear(); f.rolle.classList.toggle('lesen', a !== 'zu'); f.seiten.forEach((s, i) => malen(i)); zeichne(); if (a !== 'zu') sichern().catch((e) => toast(daFehler(e))); };
  function zeichne() {
    const n = alle().length, offen = alle().filter((k) => auf.has(k)).length; undo.disabled = !zurueck.length; undo.style.visibility = art === 'zu' ? '' : 'hidden';
    const text = art === 'zu' ? (n ? `${wPl(n, 'Stelle', 'Stellen')} zugehalten. Antippen entfernt sie` : 'Wisch über das, was du dir merken willst') : offen === n ? 'Alles aufgedeckt' : offen ? `${offen} von ${n} aufgedeckt` : 'Überleg erst, dann tippe zum Aufdecken';
    f.leiste.replaceChildren(el('div', { class: 'au-unter' }, el('p', { role: 'status' }, text, art !== 'zu' && offen > 0 && [' ', el('button', { type: 'button', class: 'nc-link', onclick: () => { auf.clear(); f.seiten.forEach((s, i) => malen(i)); zeichne(); } }, 'Wieder zuhalten')])),
      el('div', { class: 'segmented lb-art', role: 'group', 'aria-label': 'Was möchtest du tun?' }, [['zu', 'Zuhalten'], ['auf', 'Abfragen']].map(([a, t]) => el('button', { type: 'button', class: art === a ? 'active' : '', 'aria-pressed': String(art === a), disabled: a === 'auf' && !n, onclick: () => { if (art !== a) wechsel(a); } }, t))));
  }
  const weg = () => { if (document.hidden) sichern().catch(() => {}); };
  document.addEventListener('visibilitychange', weg); f.dlg.addEventListener('close', () => document.removeEventListener('visibilitychange', weg));
  f.links.append(undo); f.auf(); wechsel(alle().length ? 'auf' : 'zu');
}

/* ---------- Karteikarten aus dem Blatt ---------- */
// Text in einem Ausschnitt lesen. Das Blatt ist beim Scannen schon gerade gerückt, deshalb reicht die einfache Erkennung
async function lbLesen(c, sprache, status) {
  ocrLog = (m) => status(OCR_STATUS[m.status] || 'Einen Moment …');
  try {
    const w = await ocrWords(await getOcrWorker(sprache), scanGray(c), 6), zeilen = scanRows(w.filter((x) => x.c > 25)).rows.map((z) => z.words.map((x) => x.t).join(' '));
    return zeilen.join('\n').replace(/(\p{Ll})-\n(?=\p{Ll})/gu, '$1').replace(/\n(?!\s*(?:[-•*]|\d+[.)]|[a-h]\)))/g, ' ').replace(/^[\s|_~•]+|[\s|_~]+$/g, '').trim();
  } finally { ocrLog = null; }
}
const lbSprache = (fach) => { const s = fach.toLowerCase(); return s.includes('franz') ? 'fra' : s.includes('latein') ? 'lat' : s.includes('span') ? 'spa' : s.includes('engl') ? 'eng' : 'deu'; };
async function blattKarte(d, fertig) {
  let f, frage = null, gemacht = 0, S; try { S = await daStand(); } catch (e) { fertig(d); return; }
  const o = S.orte.get(daOrtVon(d)), wurzel = o?.eltern || o, fach = wurzel && !wurzel.m ? wurzel.name : wurzel && fachOf(wurzel.name) ? wurzel.name : '', neuName = `${fach || wurzel?.name || 'Karten'}: Arbeitsblätter`;
  let stapelId = state.decks.find((x) => x.name === neuName)?.id || '';
  const malen = (nr) => { const s = f.seiten[nr]; $$('.lb-frage', s).forEach((k) => k.remove()); if (frage?.nr === nr) { const k = el('i', { class: 'lb-rahmen lb-frage' }, el('span', {}, 'Frage')); lbLege(k, s, frage.k); s.append(k); } };
  const setze = (n) => { const alt = frage; frage = n; if (alt) malen(alt.nr); if (n) malen(n.nr); zeichne(); };
  f = await lbFenster(d, fertig, 'Karteikarte machen', { kannZiehen: () => true, zieh: (nr, k) => { if (!frage) setze({ nr, k }); else karte(frage, { nr, k }); }, malen }); if (!f) return;
  function zeichne() {
    f.leiste.replaceChildren(el('div', { class: 'au-unter' }, el('p', { role: 'status' }, frage ? 'Und jetzt über die Antwort' : `${gemacht ? `${wPl(gemacht, 'Karte', 'Karten')} gespeichert. ` : ''}Wisch über die ${gemacht ? 'nächste ' : ''}Frage`)),
      el('div', { class: 'lb-knoepfe' }, frage && el('button', { type: 'button', class: 'btn', onclick: () => setze(null) }, 'Neu markieren'), frage && el('button', { type: 'button', class: 'btn', onclick: () => karte(frage, null) }, 'Antwort tippen')));
  }
  const ausschnitt = async ({ nr, k: [x, y, b, h] }) => {
    const g = await f.q.holen(nr, 2200), r = 0.006, c = document.createElement('canvas'), sx = Math.max(0, (x - r) * g.width), sy = Math.max(0, (y - r) * g.width), sw = Math.min(g.width - sx, (b + 2 * r) * g.width), sh = Math.min(g.height - sy, (h + 2 * r) * g.width), rand = 24;
    c.width = Math.round(sw) + 2 * rand; c.height = Math.round(sh) + 2 * rand; const t = c.getContext('2d'); t.fillStyle = '#fff'; t.fillRect(0, 0, c.width, c.height); t.drawImage(g, sx, sy, sw, sh, rand, rand, sw, sh); g.width = g.height = 0; return c;
  };
  function karte(a, b) {
    let zu = false; const status = el('p', { class: 'np-klein', role: 'status' }, 'Text wird gelesen …');
    const feld = (name) => { const t = el('textarea', { rows: 3, maxlength: 1000, 'aria-label': name }), bild = el('div', { class: 'lb-bild' }); return { t, bild, knoten: el('label', { class: 'np-feld' }, el('span', {}, name), bild, t) }; }, F = feld('Frage'), A = feld('Antwort');
    const eigene = state.decks.filter((x) => !x.pack), wahl = el('select', { 'aria-label': 'Stapel' }, !eigene.some((x) => x.name === neuName) && el('option', { value: '' }, `Neu: ${neuName}`), eigene.map((x) => el('option', { value: x.id }, x.name))); wahl.value = stapelId;
    const fenster = npDialog('Neue Karteikarte', 'da-aendern lb-karte', el('form', { class: 'np-in', onsubmit: (e) => {
      e.preventDefault(); const q = F.t.value.trim(), n = A.t.value.trim(); if (!q || !n) { toast(q ? 'Die Antwort fehlt noch' : 'Die Frage fehlt noch'); (q ? A : F).t.focus(); return; }
      let s = deckById(wahl.value); if (!s) { s = { id: uid(), name: neuName, subject: fach, front: 'Frage', back: 'Antwort', dir: 'ab', created: todayIso(), cards: [] }; state.decks.push(s); }
      s.cards.push({ id: uid(), q, a: n, box: 0, due: todayIso() }); save(); stapelId = s.id; gemacht++; fenster.close(); setze(null);
    } }, F.knoten, A.knoten, status, el('label', { class: 'np-feld' }, el('span', {}, 'Stapel'), wahl), el('button', { class: 'btn primary' }, 'Karte speichern'),
      el('p', { class: 'np-klein' }, `Auf die Karte kommt nur der Text, kein Bild.${daIch() === 'geraet' ? '' : ' Karteikarten liegen auch in deinem Konto, dein Blatt nicht.'}`)));
    fenster.addEventListener('close', () => { zu = true; });
    (async () => {
      let leer = false;
      try {
        for (const [wo, x] of [[a, F], [b, A]]) {
          if (!wo) continue; const c = await ausschnitt(wo); if (zu) return; x.bild.replaceChildren(c);
          const t = await lbLesen(c, lbSprache(fach), (m) => { status.textContent = m; }); if (zu) return; if (!t) leer = true; else if (!x.t.value) x.t.value = t;
        }
        status.textContent = leer ? 'Nicht alles ließ sich lesen. Tipp den Text einfach selbst.' : 'Schau kurz drüber. Handschrift und Formeln liest die App nicht zuverlässig.';
      } catch (e) { if (!zu) status.textContent = navigator.onLine === false ? 'Beim ersten Mal braucht die Texterkennung kurz Internet. Tipp den Text so lange selbst.' : 'Der Text ließ sich nicht lesen. Tipp ihn einfach selbst.'; }
      if (!b && !zu) A.t.focus();
    })();
  }
  f.auf(); zeichne();
}
