/* NextClassmate – Weitere Spielarten für die Lernwege, dazu gelten die Regeln aus lernweg-spiele.js.
   karte    { karte: 'de' | 'eu' | 'welt' …, ans: 'DE-BY', sicht }   Land oder Bundesland auf der Karte antippen (Umrisse aus geo-maps.js)
   punkte   { svg, punkte: [[Schlüssel, x, y, Name, r]], ans }       Stelle in einer Zeichnung antippen (640 × 400)
   zeit     { karten: [[Ereignis, Jahr, Anzeige]] }                  Karten nacheinander an die richtige Stelle der Zeitleiste legen
   regler   { regler: [{ k, name, min, max, schritt, start, einheit }], pruef(v), bild(v, fertig), loes, tipp(v) }   einstellen, dann zeigt das Bild, was passiert
   memo     { paare: [[a, b]] }                                      zusammengehörige Karten aufdecken */
'use strict';

Object.assign(LW_HINWEIS, { karte: 'Tippe die richtige Stelle auf der Karte an', punkte: 'Tippe die richtige Stelle im Bild an', zeit: 'Tippe an, wo die Karte hingehört', regler: 'Stell alles ein und probier es aus', memo: 'Deck zwei Karten auf, die zusammengehören' });
const lwSvg = (inhalt, vb, name) => { const d = el('div', { class: 'lw-szene' }); d.innerHTML = `<svg viewBox="${vb}" role="img" aria-label="${name}">${inhalt}</svg>`; return d; };

Object.assign(LW_ART, {
  karte(q, ende) {
    const box = el('div', { class: 'lw-karte-feld' }, el('p', { class: 'lw-meldung' }, 'Die Karte wird geladen …')); let zu = false;
    g3Load().then(() => {
      if (!box.isConnected && !lw.lauf) return; const m = window.GEO_MAPS[q.karte], name = lwOrt, vb = q.sicht || `0 0 ${m.W} ${m.H}`, [, , vw] = vb.split(' ').map(Number);
      box.innerHTML = `<svg viewBox="${vb}" role="group" aria-label="Karte"><path class="lk-bg" d="${m.bg || ''}"/>${m.items.map(([id, d]) => `<path class="lk-land" data-id="${id}" d="${d}"/>`).join('')}<g class="lk-name"></g></svg>`;
      const svg = $('svg', box), schild = (id, falsch) => { const it = m.items.find((x) => x[0] === id); if (!it) return ''; const s = vw / 26; return `<text x="${it[2]}" y="${it[3]}" style="font-size:${s}px;stroke-width:${s / 4}px" class="${falsch ? 'falsch' : ''}">${name(id)}</text>`; };
      svg.addEventListener('click', (e) => {
        if (zu) return; const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); let id = e.target.dataset?.id;
        const z = m.items.find((x) => x[0] === q.ans); if (id !== q.ans && z[4] < vw * vw / 900 && Math.hypot(p.x - z[2], p.y - z[3]) < vw / 32) id = q.ans; // kleine Länder dürfen großzügig getroffen werden
        if (!id) return; zu = true; const gut = id === q.ans; $(`[data-id="${q.ans}"]`, svg).classList.add('gut'); if (!gut) $(`[data-id="${id}"]`, svg).classList.add('schlecht');
        $('.lk-name', svg).innerHTML = (gut ? '' : schild(id, true)) + schild(q.ans); ende(gut, gut ? '' : `Du hast ${name(id)} angetippt.`);
      });
    }).catch(() => { box.replaceChildren(el('p', { class: 'lw-meldung' }, 'Die Karte lädt gerade nicht. Prüf deine Verbindung.'), lwPruef(() => ende(false, 'Die Karte war nicht da.'), false)); });
    return box;
  },

  punkte(q, ende) {
    let zu = false; const d = lwSvg(`${q.svg}<g class="lp">${q.punkte.map(([id, x, y, , r = 24]) => `<g class="lp-p" data-id="${id}" tabindex="0" role="button" aria-label="Stelle ${q.punkte.findIndex((p) => p[0] === id) + 1}"><circle class="lp-t" cx="${x}" cy="${y}" r="${r + 12}"/><circle class="lp-k" cx="${x}" cy="${y}" r="${Math.min(r, 17)}"/><text x="${x}" y="${y + 6}">${q.punkte.findIndex((p) => p[0] === id) + 1}</text></g>`).join('')}</g>`, '0 0 640 400', 'Zeichnung mit Stellen zum Antippen');
    const tu = (g) => { if (zu) return; zu = true; const id = g.dataset.id, gut = id === q.ans; $(`[data-id="${q.ans}"]`, d).classList.add('gut'); if (!gut) g.classList.add('schlecht'); ende(gut, gut ? '' : `Dort ist: ${q.punkte.find((p) => p[0] === id)[3]}.`); };
    $$('.lp-p', d).forEach((g) => { g.addEventListener('click', () => tu(g)); g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); tu(g); } }); });
    return d;
  },

  zeit(q, ende) {
    const stapel = lwMix(q.karten), reihe = [stapel.shift()], box = el('div', { class: 'lw-zeitbox' }); let fehl = 0, neu = null;
    const jahr = (k) => k[2] || (k[1] < 0 ? `${-k[1]} v. Chr.` : String(k[1]));
    const bau = () => {
      const dran = stapel[0], liste = el('div', { class: 'lw-leiste' });
      const platz = (i) => dran && el('button', { type: 'button', class: 'lw-platz', 'aria-label': i === 0 ? `Vor ${reihe[0][0]}` : `Nach ${reihe[i - 1][0]}`, onclick: () => {
        const soll = reihe.filter((k) => k[1] < dran[1]).length, gut = i === soll; if (!gut) fehl++; reihe.splice(soll, 0, stapel.shift()); neu = [dran, gut]; sfx(gut ? 'pop' : 'nope'); if (!gut) buzz([15, 30, 15]); bau();
        if (!stapel.length) { const ok = fehl === 0 || (q.karten.length >= 5 && fehl === 1); setTimeout(() => ende(ok, fehl ? `${fehl} ${fehl === 1 ? 'Karte lag' : 'Karten lagen'} falsch und ${fehl === 1 ? 'wurde' : 'wurden'} verschoben.` : ''), 500); }
      } }, 'hierhin');
      liste.append(platz(0) || '', ...reihe.flatMap((k, i) => [el('div', { class: `lw-ereignis ${neu && neu[0] === k ? (neu[1] ? 'gut neu' : 'schlecht neu') : ''}` }, el('b', {}, jahr(k)), el('span', {}, k[0])), platz(i + 1) || '']));
      box.replaceChildren(...[dran && el('div', { class: 'lw-karte klein' }, dran[0]), dran && el('p', { class: 'lw-zaehl' }, `Noch ${stapel.length} ${stapel.length === 1 ? 'Karte' : 'Karten'}`), liste].filter(Boolean));
    };
    bau(); return box;
  },

  regler(q, ende) {
    const v = Object.fromEntries(q.regler.map((r) => [r.k, r.start])), bild = el('div', { class: 'lw-szene' }), box = el('div', { style: 'display:flex;flex-direction:column' });
    const zeig = (fertig) => { bild.innerHTML = `<svg viewBox="0 0 640 330" aria-hidden="true">${q.bild(v, fertig)}</svg>`; }, wert = (r) => `${String(v[r.k]).replace('.', ',').replace('-', '−')}${r.einheit ? ` ${r.einheit}` : ''}`;
    const felder = q.regler.map((r) => { const aus = el('small', {}, wert(r)), i = el('input', { type: 'range', min: r.min, max: r.max, step: r.schritt || 1, value: r.start, 'aria-label': r.name, oninput: () => { v[r.k] = Number(i.value); aus.textContent = wert(r); zeig(null); } }); return el('label', { class: 'lw-regler' }, el('span', {}, r.name, aus), i); });
    const p = lwPruef(() => { $$('input', box).forEach((x) => { x.disabled = true; }); const gut = !!q.pruef(v); zeig(gut ? 'gut' : 'schlecht'); setTimeout(() => ende(gut, gut ? '' : q.tipp ? q.tipp(v) : ''), 700); }, false); p.textContent = q.knopf || 'Ausprobieren';
    zeig(null); box.append(bild, el('div', { class: 'lw-reglerbox', style: `grid-template-columns:repeat(${Math.min(3, q.regler.length)},minmax(0,1fr))` }, felder), p); return box;
  },

  memo(q, ende) {
    let offen = [], da = 0, fehl = 0, warte = false; const n = q.paare.length;
    const karten = lwMix(q.paare.flatMap(([a, b], i) => [[a, i], [b, i]])).map(([t, i]) => {
      const b = el('button', { type: 'button', class: 'lw-memo', 'aria-label': 'Verdeckte Karte', onclick: () => {
        if (warte || b.classList.contains('auf')) return; b.classList.add('auf'); b.setAttribute('aria-label', lwKlar(t)); sfx('tap'); offen.push([b, i]); if (offen.length < 2) return;
        const [[x, k], [y, m]] = offen; offen = [];
        if (k === m) { x.classList.add('gut'); y.classList.add('gut'); sfx('pop'); if (++da === n) setTimeout(() => ende(fehl <= n * 2, `Du hattest ${fehl === 0 ? 'keinen einzigen Fehlversuch' : `${fehl} ${fehl === 1 ? 'Fehlversuch' : 'Fehlversuche'}`}.`), 500); } else { fehl++; warte = true; setTimeout(() => { [x, y].forEach((c) => { c.classList.remove('auf'); c.setAttribute('aria-label', 'Verdeckte Karte'); }); warte = false; }, 1150); }
      } }, el('span', {}, lwText(t))); return b;
    });
    return el('div', { class: 'lw-memos' }, karten);
  },
});
const lwOrt = (id) => window.GEO_LANDS?.[id]?.[0] || window.GEO_STATES?.[id]?.[0] || id;
