/* NextClassmate – kleine Rechner auf den Themenseiten. Rechnet nur im Browser, speichert und sendet nichts. */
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
  document.querySelectorAll('[data-rechner]').forEach((box) => {
    const art = ARTEN[box.dataset.rechner]; if (!art) return;
    const neu = (tag, text, klasse) => { const e = document.createElement(tag); if (text) e.textContent = text; if (klasse) e.className = klasse; return e; };
    const felder = neu('div', '', 'felder'), aus = neu('div', '', 'ergebnis'); aus.setAttribute('role', 'status');
    const ein = art.felder.map(([name, klein], i) => { const l = neu('label', name), f = neu('input'); l.append(neu('small', klein), f); f.type = 'text'; f.inputMode = art.vorgabe ? 'text' : 'decimal'; f.autocomplete = 'off'; f.maxLength = 12; if (art.vorgabe) f.value = art.vorgabe[i]; felder.append(l); return f; });
    const los = () => { const w = ein.map((f) => lies(f.value)), t = w.some((x) => Number.isNaN(x)) ? ['Bitte nur Zahlen eintragen, zum Beispiel 2,5.'] : art.rechne(w); aus.replaceChildren(...t.map((s, i) => neu(i || t.length === 1 ? 'span' : 'b', s))); };
    ein.forEach((f) => f.addEventListener('input', los));
    box.append(neu('h2', art.titel), neu('p', art.text), felder, aus); box.hidden = false; los();
  });
  document.querySelectorAll('[data-js]').forEach((e) => { e.hidden = false; });
})();
