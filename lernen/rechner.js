/* NextClassmate – kleine Rechner auf den öffentlichen Seiten (lernen/ und funktionen/). Rechnet nur im Browser, speichert und sendet nichts. */
'use strict';
(function () {
  const lies = (t) => { t = t.trim().replace(/\s/g, '').replace('−', '-'); if (!t) return null; if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.'); return /^-?\d*\.?\d+$|^-?\d+\.$/.test(t) ? Number(t) : NaN; };
  const rund = (x) => Math.round(x * 1e4) / 1e4;
  const z = (x) => { const r = rund(x); return (Object.is(r, -0) ? 0 : r).toLocaleString('de-DE', { maximumFractionDigits: 4 }).replace('-', '−'); };
  const k = (x) => (x < 0 ? `(${z(x)})` : z(x)), ist = (x) => (Math.abs(rund(x) - x) < 1e-9 ? '=' : '≈');
  const ZWEI = 'Trag genau zwei Werte ein, der dritte wird berechnet.';
  const ARTEN = {
    pythagoras: {
      titel: 'Pythagoras-Rechner', text: 'Trag zwei Seiten ein und lass die dritte leer.',
      felder: [['a', 'Kathete'], ['b', 'Kathete'], ['c', 'Hypotenuse']],
      rechne([a, b, c]) {
        if ([a, b, c].filter((x) => x != null).length !== 2) return [ZWEI];
        if ([a, b, c].some((x) => x != null && x <= 0)) return ['Eine Seite ist immer länger als 0.'];
        if (c == null) { const r = Math.sqrt(a * a + b * b); return [`c ${ist(r)} ${z(r)}`, `c = √(${z(a)}² + ${z(b)}²) = √${z(a * a + b * b)}`]; }
        const n = a == null ? 'a' : 'b', o = a == null ? b : a;
        if (o >= c) return ['Das geht nicht: Die Hypotenuse c muss die längste Seite sein.'];
        const r = Math.sqrt(c * c - o * o); return [`${n} ${ist(r)} ${z(r)}`, `${n} = √(${z(c)}² − ${z(o)}²) = √${z(c * c - o * o)}`];
      },
    },
    prozent: {
      titel: 'Prozentrechner', text: 'Trag zwei Werte ein und lass den dritten leer.',
      felder: [['G', 'Grundwert'], ['p', 'Prozentsatz in %'], ['W', 'Prozentwert']],
      rechne([G, p, W]) {
        if ([G, p, W].filter((x) => x != null).length !== 2) return [ZWEI];
        if (W == null) { const r = G * p / 100; return [`W ${ist(r)} ${z(r)}`, `W = ${z(G)} · ${k(p)} : 100`]; }
        if (p == null) { if (!G) return ['Der Grundwert darf nicht 0 sein.']; const r = W / G * 100; return [`p ${ist(r)} ${z(r)} %`, `p = ${z(W)} : ${k(G)} · 100`]; }
        if (!p) return ['Der Prozentsatz darf nicht 0 sein.']; const r = W * 100 / p; return [`G ${ist(r)} ${z(r)}`, `G = ${z(W)} · 100 : ${k(p)}`];
      },
    },
    parabel: {
      titel: 'Scheitelpunkt und Nullstellen berechnen', text: 'Trag a, b und c aus f(x) = ax² + bx + c ein.',
      felder: [['a', 'vor x²'], ['b', 'vor x'], ['c', 'ohne x']], vorgabe: ['1', '−6', '5'],
      rechne([a, b, c]) {
        if (a == null || b == null || c == null) return ['Trag alle drei Zahlen ein. Fehlt ein Teil in deiner Gleichung, ist er 0.'];
        if (!a) return ['a darf nicht 0 sein, sonst ist es keine Parabel.'];
        const x = -b / (2 * a), y = c - b * b / (4 * a), D = b * b - 4 * a * c, w = Math.sqrt(D), null0 = Math.abs(D) < 1e-12;
        const x1 = (-b - w) / (2 * a), x2 = (-b + w) / (2 * a), s = `Scheitelpunkt S(${z(x)} | ${z(y)})`, d = `Diskriminante: D = ${k(b)}² − 4 · ${k(a)} · ${k(c)} = ${z(D)}`;
        const rundet = (D > 0 && !null0 ? [x, y, x1, x2] : [x, y]).some((v) => ist(v) === '≈') ? ' Werte gerundet.' : '';
        return [s, null0 ? `Eine Nullstelle: x = ${z(x)}` : D < 0 ? 'Keine Nullstellen' : `Nullstellen: x₁ = ${z(Math.min(x1, x2))} und x₂ = ${z(Math.max(x1, x2))}`, d + '.' + rundet];
      },
    },
  };
  const neu = (tag, text, klasse) => { const e = document.createElement(tag); if (text) e.textContent = text; if (klasse) e.className = klasse; return e; };
  const feld = (name, klein, wert, modus) => { const l = neu('label', name), f = neu('input'); l.append(neu('small', klein), f); f.type = 'text'; f.inputMode = modus; f.autocomplete = 'off'; f.value = wert; return [l, f]; };
  const wahl = (namen, an, los) => { const b = namen.map((n, i) => { const k = neu('button', n); k.type = 'button'; k.addEventListener('click', () => { setz(i); los(i); }); return k; }), setz = (i) => b.forEach((k, j) => k.setAttribute('aria-pressed', String(i === j))); setz(an); const g = neu('div', '', 'wahl'); g.append(...b); g.setAttribute('role', 'group'); return g; };

  /* Notenschnitt: Noten mit Leerzeichen oder Komma getrennt, 2+ zählt 1,7 und 2- zählt 2,3 wie in der App */
  function noten(box) {
    let punkte = false;
    const [l1, s] = feld('Schriftlich', 'mit Leerzeichen trennen', '2 3', 'text'), [l2, m] = feld('Mündlich', 'mit Leerzeichen trennen', '1 2-', 'text'), [l3, g] = feld('Anteil schriftlich', 'in Prozent', '50', 'decimal'), [l4, w] = feld('Wunschschnitt', 'wenn du magst', '', 'decimal');
    const felder = neu('div', '', 'felder vier'), aus = neu('div', '', 'ergebnis'); felder.append(l1, l2, l3, l4); aus.setAttribute('role', 'status'); s.maxLength = m.maxLength = 120; g.maxLength = w.maxLength = 6;
    const liste = (t) => t.replace(/[−–]/g, '-').split(/[\s,;]+/).filter(Boolean).map((x) => { const k = (punkte ? /^(\d|1[0-5])$/ : /^([1-6])([+-]?)$/).exec(x); return k ? Number(k[1]) + (k[2] === '+' ? -0.3 : k[2] === '-' ? 0.3 : 0) : NaN; });
    const mittel = (a) => a.reduce((x, y) => x + y, 0) / a.length, zwei = (x) => (Math.round((x + 1e-9) * 100) / 100).toLocaleString('de-DE', { maximumFractionDigits: 2 });
    const rechne = () => {
      const S = liste(s.value), M = liste(m.value), p = lies(g.value), ziel = lies(w.value);
      if ([...S, ...M].some(Number.isNaN)) return [punkte ? 'Bitte nur ganze Punkte von 0 bis 15 eintragen.' : 'Bitte nur Noten von 1 bis 6 eintragen, gern mit + oder -.'];
      if (!S.length && !M.length) return ['Trag mindestens eine Note ein.'];
      if (p == null || Number.isNaN(p) || p < 0 || p > 100) return ['Der Anteil liegt zwischen 0 und 100 Prozent.'];
      if (Number.isNaN(ziel)) return ['Der Wunschschnitt ist eine Zahl, zum Beispiel 2,0.'];
      const a = p / 100, ges = (x, y) => (!x.length ? mittel(y) : !y.length ? mittel(x) : mittel(x) * a + mittel(y) * (1 - a)), e = ges(S, M);
      const t = [`Dein Schnitt: ${zwei(e)}${punkte ? ' Punkte' : ''}`, S.length && M.length ? `Schriftlich ${zwei(mittel(S))} zu ${z(p)} %, mündlich ${zwei(mittel(M))} zu ${z(100 - p)} %. Gezählt: ${S.length} schriftliche und ${M.length} mündliche.` : `Gezählt: ${S.length + M.length}. Nur eine Art eingetragen, darum zählt sie ganz.`];
      if (ziel != null) {
        // die schlechteste nächste schriftliche Note, mit der es noch reicht
        const gut = (x) => (punkte ? ges([...S, x], M) >= ziel - 1e-9 : ges([...S, x], M) <= ziel + 1e-9), alle = punkte ? Array.from({ length: 16 }, (_, i) => i) : [6, 5, 4, 3, 2, 1], x = alle.find(gut), art = punkte ? `${x} Punkte` : `eine ${x}`;
        t.push(x == null ? `${zwei(ziel)} schaffst du mit einer einzigen schriftlichen Note noch nicht.` : x === alle[0] ? `${zwei(ziel)} erreichst du bei der nächsten schriftlichen Note in jedem Fall.` : `Für ${zwei(ziel)} brauchst du als nächste schriftliche Note mindestens ${art}.`);
      }
      return t;
    };
    const los = () => { const t = rechne(); aus.replaceChildren(...t.map((x, i) => neu(i || t.length === 1 ? 'span' : 'b', x))); };
    [s, m, g, w].forEach((f) => f.addEventListener('input', los));
    box.append(neu('h2', 'Notenrechner'), neu('p', 'Ändere die Beispielnoten in deine eigenen.'), wahl(['Noten 1 bis 6', 'Punkte 0 bis 15'], 0, (i) => { punkte = !!i; s.value = i ? '11 8' : '2 3'; m.value = i ? '13 10' : '1 2-'; w.value = ''; los(); }), felder, aus); los();
  }

  /* Timer: rechnet mit der Uhrzeit, damit er auch nach einem Tab-Wechsel stimmt */
  function timer(box) {
    const titel = document.title, MIN = [10, 15, 25, 45, 60]; let min = 25, ende = 0, rest = min * 60000, pause = false, uhr = 0, ton = null;
    const zahl = neu('div', '', 'uhr'), sagt = neu('p', '', 'sagt'), start = neu('button', 'Starten', 'haupt'), weg = neu('button', 'Zurücksetzen'); start.type = weg.type = 'button'; sagt.setAttribute('role', 'status');
    const zeig = () => { const s = Math.ceil(rest / 1000), t = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; zahl.textContent = t; document.title = ende ? `${t} ${pause ? 'Pause' : 'Lernen'}` : titel; };
    const halt = () => { clearInterval(uhr); ende = 0; };
    const klang = () => { try { [0, 0.35, 0.7].forEach((d) => { const o = ton.createOscillator(), l = ton.createGain(), t = ton.currentTime + d; o.frequency.value = 660; l.gain.setValueAtTime(0.2, t); l.gain.exponentialRampToValueAtTime(0.001, t + 0.3); o.connect(l).connect(ton.destination); o.start(t); o.stop(t + 0.3); }); } catch (e) { /* ohne Ton */ } };
    const neuStellen = (p, text) => { halt(); pause = p; rest = (p ? 5 : min) * 60000; start.textContent = p ? 'Pause starten' : 'Starten'; sagt.textContent = text; zeig(); };
    const tick = () => { rest = Math.max(0, ende - Date.now()); if (rest) { zeig(); return; } klang(); if (pause) neuStellen(false, 'Pause vorbei. Bereit für die nächste Runde?'); else neuStellen(true, 'Geschafft! Jetzt 5 Minuten Pause.'); };
    start.addEventListener('click', () => {
      try { ton ||= new AudioContext(); ton.resume(); } catch (e) { /* ohne Ton */ }
      if (ende) { rest = Math.max(0, ende - Date.now()); halt(); start.textContent = 'Weiter'; sagt.textContent = 'Angehalten.'; zeig(); return; }
      ende = Date.now() + rest; uhr = setInterval(tick, 250); start.textContent = 'Anhalten'; sagt.textContent = pause ? 'Pause. Steh kurz auf.' : 'Läuft. Leg das Handy weg.'; zeig();
    });
    const g = wahl(MIN.map((m) => `${m} min`), 2, (i) => { min = MIN[i]; neuStellen(false, ''); });
    weg.addEventListener('click', () => neuStellen(false, ''));
    const k = neu('div', '', 'knoepfe'); k.append(start, weg); box.append(neu('h2', 'Timer'), g, zahl, sagt, k); zeig();
  }

  document.querySelectorAll('[data-rechner]').forEach((box) => {
    const eigen = { noten, timer }[box.dataset.rechner]; if (eigen) { eigen(box); box.hidden = false; return; }
    const art = ARTEN[box.dataset.rechner]; if (!art) return;
    const felder = neu('div', '', 'felder'), aus = neu('div', '', 'ergebnis'); aus.setAttribute('role', 'status');
    const ein = art.felder.map(([name, klein], i) => { const [l, f] = feld(name, klein, art.vorgabe ? art.vorgabe[i] : '', art.vorgabe ? 'text' : 'decimal'); f.maxLength = 12; felder.append(l); return f; });
    const los = () => { const w = ein.map((f) => lies(f.value)), t = w.some((x) => Number.isNaN(x)) ? ['Bitte nur Zahlen eintragen, zum Beispiel 2,5.'] : art.rechne(w); aus.replaceChildren(...t.map((s, i) => neu(i || t.length === 1 ? 'span' : 'b', s))); };
    ein.forEach((f) => f.addEventListener('input', los));
    box.append(neu('h2', art.titel), neu('p', art.text), felder, aus); box.hidden = false; los();
  });
  document.querySelectorAll('[data-js]').forEach((e) => { e.hidden = false; });
})();
