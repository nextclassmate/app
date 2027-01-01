/* NextClassmate – Mein Ziel: ein Vorsatz zum neuen Jahr, der jeden Tag einen kleinen Schritt vorschlägt.
   Es gibt ihn nur zum Neujahr (NJ_VON bis NJ_BIS): Ein Vollbild fragt beim Öffnen einmal nach dem Ziel, und die Karte steht auf „Heute“ unter den Aufgaben. Danach ist beides weg, ein gewähltes Ziel bleibt gespeichert.
   Gespeichert wird nur auf diesem Gerät (schulplaner.ziel), absichtlich nicht in state: So geht es weder ins Konto noch in die Sicherung oder die Statistik.
   Erledigt ist ein Tag, wenn die App den Schritt mitbekommt (state.stats) oder man ihn selbst abhakt. Verpasste Tage zählen nie gegen einen, jede Woche beginnt neu.
   Kein Versprechen besserer Noten in den Texten. Aussehen in ziel.css. */
'use strict';
const ZL_KEY = 'schulplaner.ziel', NJ_KEY = 'schulplaner.neujahr';
const NJ_VON = '2026-12-31', NJ_BIS = '2027-01-05', NJ_JAHR = 2027, NJ_SPRUCH = ['Kleine Schritte.', 'Großes Jahr.'];
const njAn = () => { const d = todayIso(); return d >= NJ_VON && d <= NJ_BIS; };

/* ---------- Die Ziele ---------- */
const ZL_ARTEN = {
  neu: { icon: 'sparkles', n: 'Etwas Neues lernen', kurz: 'Neues lernen' },
  fokus: { icon: 'timer', n: 'Konzentriert arbeiten', kurz: 'Konzentriert arbeiten' },
  hw: { icon: 'notebook-pen', n: 'Hausaufgaben im Griff haben', kurz: 'Hausaufgaben im Griff' },
  fach: { icon: 'target', n: 'In einem Fach dranbleiben', kurz: 'Dranbleiben' },
  eigen: { icon: 'pencil', n: 'Eigenes Ziel', kurz: 'Eigenes Ziel' },
};
const ZL_WEG = [['spiel', 'Lernspiel'], ['zettel', 'Lernzettel'], ['mix', 'Abwechselnd']], ZL_MIN = [10, 15, 25], ZL_TAGE = [[3, '3 Tage'], [5, '5 Tage'], [7, 'Jeden Tag']];
const ZL_LERNEN = ['quiz', 'plan', 'cards'];

/* ---------- Speichern ---------- */
function zlLaden() { try { const z = JSON.parse(localStorage.getItem(ZL_KEY)); return z && Object.hasOwn(ZL_ARTEN, z.art) ? { ...z, tage: ZL_TAGE.some(([n]) => n === z.tage) ? z.tage : 5, haken: z.haken && typeof z.haken === 'object' ? z.haken : {} } : null; } catch (e) { return null; } }
function zlSpeichern(z) {
  const ab = iso(addDays(new Date(), -400)); // gut ein Jahr
  try { localStorage.setItem(ZL_KEY, JSON.stringify({ ...z, haken: Object.fromEntries(Object.entries(z.haken || {}).filter(([d]) => d >= ab)) })); return true; } catch (e) { toast('Speichern fehlgeschlagen'); return false; }
}
const zlTitel = (z) => (z.art === 'eigen' ? z.text : z.art === 'fach' ? `In ${wName(z.fach)} dranbleiben` : ZL_ARTEN[z.art].n);

/* ---------- Geschafft? ---------- */
// Von selbst erkannt, ohne eigenen Haken
function zlVonSelbst(z, tag) {
  const s = state.stats[tag] || {}; if (tag < z.seit) return false;
  if (z.art === 'neu') return ZL_LERNEN.some((k) => s[k] > 0);
  if (z.art === 'fokus') return (s.focusMin || 0) >= z.min;
  return z.art === 'hw' && s.hw > 0;
}
const zlDa = (z, tag) => !!z.haken[tag] || zlVonSelbst(z, tag);
const zlWoche = () => { const mo = mondayOf(new Date()); return Array.from({ length: 7 }, (_, i) => iso(addDays(mo, i))); };
const zlZahl = (z) => zlWoche().filter((d) => zlDa(z, d)).length;
function zlHaken() {
  const z = zlLaden(), d = todayIso(); if (!z) return;
  if (z.haken[d]) delete z.haken[d]; else { z.haken[d] = 1; buzz([10, 30, 18]); }
  zlSpeichern(z); zlZeigen();
}
// Beim Ziel „In einem Fach“ zählt nur, was in diesem Fach geübt wurde
function zlFachJetzt() {
  if (typeof lw !== 'undefined' && lw.lauf) return lw.lauf.w.fach;
  return currentView === 'schnell' && sn.id ? sn.id.split('/')[0] : currentView === 'wissen' ? wk.fach : null;
}
{ const o = track; track = function (kind, ...a) { const r = o.call(this, kind, ...a), z = ZL_LERNEN.includes(kind) && zlLaden(), d = todayIso(); if (z && z.art === 'fach' && !z.haken[d] && zlFachJetzt() === z.fach) { z.haken[d] = 1; zlSpeichern(z); } return r; }; }

/* ---------- Der Schritt für heute ---------- */
const zlNr = () => Math.round(parseIso(todayIso()).getTime() / 864e5); // jeden Tag eine andere Zahl
const zlFaecher = () => { const f = [...new Set(Object.keys(state.subjects).map(fachOf).filter((x) => x && x !== 'lernen'))]; return f.length ? f : ['mathe', 'deutsch', 'englisch', 'bio', 'geschichte', 'physik', 'geo', 'latein']; };
// Eine Station aus den Lernwegen: zuerst, was noch keinen Stern hat
function zlSpiel(faecher) {
  if (!ncDa || typeof LW === 'undefined') return null;
  const klasse = parseInt(state.profile?.grade, 10), passt = (w) => { const a = wk.index && wFind(w.zettel[0]); return !klasse || !a || (a.v <= klasse && a.z >= klasse); };
  const alle = LW.filter((w) => faecher.includes(w.fach)), genau = alle.filter(passt), wege = genau.length ? genau : alle, offen = wege.filter(lwDran), l = offen.length ? offen : wege;
  if (!l.length) return null;
  const w = l[zlNr() % l.length], s = lwDran(w) || w.stationen[w.stationen.length - 1];
  return { icon: 'gamepad-2', t: `${w.titel}: ${s.name}`, s: `Lernspiel in ${wName(w.fach)}, 3 bis 5 Minuten`, knopf: 'Spielen', tun: () => lwAuf(w.id, s.id) };
}
function zlZettel(faecher) {
  if (!wk.index) return null;
  for (let i = 0; i < faecher.length; i++) { const a = drNaechstes(faecher[(zlNr() + i) % faecher.length]); if (a) return { icon: 'book-open', t: a.t, s: `Lernzettel in ${wName(a.f)}`, knopf: 'Lesen', tun: () => wissenOpen(a.f, a.i) }; }
  return null;
}
function zlSchritt(z) {
  const ueben = { icon: 'target', t: 'Kurz üben', s: 'Such dir ein Thema aus', knopf: 'Los', tun: () => showView('ueben') };
  if (z.art === 'fokus') return { icon: 'timer', t: `${z.min} Minuten Fokus`, s: 'Eine Runde ohne Ablenkung', knopf: 'Starten', tun: () => startFocus(z.min) };
  if (z.art === 'eigen') return { icon: 'flag', t: 'Dein Schritt für heute', s: 'Hak ihn ab, wenn du ihn gemacht hast' };
  if (z.art === 'hw') {
    const n = state.homework.filter((h) => !h.done).length;
    if (n) return { icon: 'notebook-pen', t: `${n} ${n === 1 ? 'Hausaufgabe' : 'Hausaufgaben'} offen`, s: 'Schaff heute mindestens eine', knopf: 'Ansehen', tun: () => showView('homework') };
    return holidayOn(todayIso()) ? { icon: 'notebook-pen', t: 'Gerade sind Ferien', s: 'Nach den Ferien geht es los' } : { icon: 'notebook-pen', t: 'Hast du etwas auf?', s: 'Schreib es auf oder hak ab, wenn nichts auf ist', knopf: 'Aufschreiben', tun: () => openHomework() };
  }
  const f = z.art === 'fach' ? [z.fach] : zlFaecher(), spiel = z.art === 'fach' || z.weg === 'spiel' || (z.weg === 'mix' && zlNr() % 2 === 0);
  return (spiel ? zlSpiel(f) || zlZettel(f) : zlZettel(f) || zlSpiel(f)) || ueben;
}

/* ---------- Karte auf „Heute“ ---------- */
function zlKarte() {
  if (!njAn()) return null;
  const z = zlLaden();
  if (!z) {
    if ( localStorage.getItem(NJ_KEY) === 'weg') return null;
    return el('section', { class: 'card zl zl-neu' }, el('div', { class: 'nh-kopf' }, el('h2', {}, NJ_SPRUCH.join(' ')), el('button', { type: 'button', class: 'nc-icon', 'aria-label': 'Neujahrskarte ausblenden', onclick: () => { localStorage.setItem(NJ_KEY, 'weg'); zlZeigen(); toast('Ausgeblendet. Bis zum 5. Januar findest du „Mein Ziel“ über die Lupe.'); } }, uiIcon('x'))),
      el('p', { class: 'muted' }, `Was nimmst du dir für ${NJ_JAHR} vor?`), el('button', { type: 'button', class: 'btn primary', onclick: () => zlAuf() }, 'Ziel auswählen'));
  }
  const heute = todayIso(), da = zlDa(z, heute), selbst = zlVonSelbst(z, heute), n = zlZahl(z), voll = n >= z.tage, s = zlSchritt(z), tage = zlWoche();
  return el('section', { class: `card zl ${voll ? 'voll' : ''}` },
    el('div', { class: 'td-h' }, el('h2', {}, zlTitel(z)), el('button', { type: 'button', class: 'nc-more', 'aria-label': 'Ziel ändern', onclick: () => zlAuf(1) }, 'Ändern')),
    el('div', { class: 'zl-stand' }, el('ol', { class: 'zl-woche', 'aria-hidden': 'true' }, tage.map((d) => el('li', { class: `${zlDa(z, d) ? 'da' : ''} ${d === heute ? 'heute' : ''}` }, el('i', {}, zlDa(z, d) && uiIcon('check')), el('span', {}, parseIso(d).toLocaleDateString('de-DE', { weekday: 'short' }).slice(0, 2))))),
      voll && nicoBild('jubelt')),
    el('p', { class: 'zl-zahl' }, voll ? el('b', {}, 'Wochenziel geschafft!') : el('b', {}, `${n} von ${z.tage} Tagen`), voll ? ` ${n} ${n === 1 ? 'Tag' : 'Tage'} in dieser Woche.` : ' in dieser Woche'),
    el('div', { class: `zl-heute ${da ? 'fertig' : ''}` },
      el('button', { type: 'button', class: `hw-check ${da ? 'on' : ''}`, disabled: selbst, 'aria-pressed': String(da), 'aria-label': `Schritt für heute: ${da ? 'erledigt' : 'abhaken'}`, onclick: zlHaken }, uiIcon('check')),
      el('div', {}, el('b', {}, da ? 'Für heute geschafft' : s.t), el('span', {}, da ? 'Mehr geht natürlich immer.' : s.s)),
      !da && s.knopf && el('button', { type: 'button', class: 'btn primary', onclick: s.tun }, s.knopf)));
}
function zlZeigen() { const box = $('#today-ziel'); if (box) box.replaceChildren(...[zlKarte()].filter(Boolean)); }
{ const o = renderToday; renderToday = function (...a) { const r = o.apply(this, a); zlZeigen(); return r; }; }
ncDanach(() => { if (currentView === 'today' && zlLaden()) zlZeigen(); }); // die Lernspiele kommen erst jetzt dazu

/* ---------- Feuerwerk: wenige Sekunden, ohne Blitze, danach ruhig ---------- */
function zlFeuerwerk(c) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const g = c.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1), farben = ['#ffffff', '#a9c8ff', '#7299f2', '#ecd28c'], teile = []; let t0 = 0, vor = 0, naechste = 0;
  const mass = () => { c.width = c.clientWidth * dpr; c.height = c.clientHeight * dpr; };
  const knall = () => {
    const x = c.width * (.15 + Math.random() * .7), y = c.height * (.08 + Math.random() * .3), f = farben[Math.floor(Math.random() * farben.length)], r = (70 + Math.random() * 60) * dpr;
    for (let i = 0; i < 44; i++) { const w = i / 44 * Math.PI * 2 + Math.random() * .1, v = r * (.55 + Math.random() * .45); teile.push({ x, y, vx: Math.cos(w) * v, vy: Math.sin(w) * v, t: 0, d: 1.3 + Math.random() * .7, f }); }
  };
  const bild = (t) => {
    if (!c.isConnected) return;
    if (!t0) { t0 = vor = t; mass(); } const dt = Math.min(.05, (t - vor) / 1000), um = (t - t0) / 1000; vor = t;
    if (um < 4.2 && um >= naechste) { knall(); naechste = um + .5 + Math.random() * .3; }
    g.clearRect(0, 0, c.width, c.height);
    for (let i = teile.length - 1; i >= 0; i--) {
      const p = teile[i]; p.t += dt; if (p.t > p.d) { teile.splice(i, 1); continue; }
      const halt = Math.exp(-2.1 * dt); p.vx *= halt; p.vy = p.vy * halt + 34 * dpr * dt; p.x += p.vx * dt * 2; p.y += p.vy * dt * 2;
      g.globalAlpha = Math.min(1, (1 - p.t / p.d) * 1.4) * Math.min(1, p.t * 8); g.fillStyle = p.f; g.beginPath(); g.arc(p.x, p.y, 1.9 * dpr, 0, 7); g.fill();
    }
    if (teile.length || um < 4.2) requestAnimationFrame(bild); else g.clearRect(0, 0, c.width, c.height);
  };
  requestAnimationFrame(bild);
}

/* ---------- Ziel wählen: Gruß (nur zum Neujahr), Ziel, Weg, fertig ---------- */
function zlAuf(ab = 1) {
  if (document.querySelector('dialog[open]')) return;
  const alt = zlLaden(), w = { art: alt?.art || null, weg: alt?.weg || 'mix', min: alt?.min || 15, fach: alt?.fach || null, text: alt?.text || '', tage: alt?.tage || 5 };
  let schritt = ab;
  const oben = el('div', { class: 'an-oben' }), platz = el('div', { class: 'an-platz' }), ui = el('div', { class: 'an-ui' }), fuss = el('div', { class: 'an-fuss' });
  const box = el('div', { class: 'anm zl-voll' }, oben, platz, ui, fuss), dlg = el('dialog', { class: 'zl-dlg', 'aria-labelledby': 'zl-titel' }, box);
  const zu = () => dlg.close(), geh = (n) => { schritt = n; zeig(); };
  const titel = (t, ...rest) => ui.replaceChildren(el('h1', { id: 'zl-titel', tabindex: '-1' }, t), ...rest.filter(Boolean));
  const knopf = (t, tun, o = {}) => el('button', { type: 'button', class: 'an-btn', onclick: tun, ...o }, t);
  const wahl = (name, liste, wert, setze) => el('div', { class: 'zl-frage' }, el('h2', {}, name), el('div', { class: 'zl-chips', role: 'group', 'aria-label': name }, liste.map(([k, t]) => { const b = el('button', { type: 'button', class: 'an-o', 'aria-pressed': String(k === wert), onclick: () => { [...b.parentNode.children].forEach((x) => x.setAttribute('aria-pressed', String(x === b))); setze(k); buzz(5); } }, t); return b; })));
  const nico = (pose) => platz.replaceChildren(nicoBild(pose, { gross: true, pulli: {} }));

  function gruss() {
    const jahr = todayIso() >= `${NJ_JAHR}`, himmel = el('canvas', { class: 'zl-himmel', 'aria-hidden': 'true' });
    nico('jubelt'); platz.prepend(himmel, el('b', { class: 'zl-jahr', 'aria-hidden': 'true' }, NJ_JAHR));
    titel([NJ_SPRUCH[0], el('br'), NJ_SPRUCH[1]], el('p', {}, `${jahr ? 'Frohes neues Jahr' : 'Guten Rutsch'}! Such dir ein Ziel aus. Bis zum 5. Januar schlägt dir die App jeden Tag einen kleinen Schritt vor, damit der Anfang leichter wird.`));
    fuss.replaceChildren(knopf('Ziel auswählen', () => geh(1)), el('button', { type: 'button', class: 'an-link', onclick: zu }, 'Nicht jetzt'));
    zlFeuerwerk(himmel);
  }
  function ziele() {
    nico('denkt');
    titel('Was nimmst du dir vor?', el('div', { class: 'an-wahl' }, Object.entries(ZL_ARTEN).map(([k, a]) => el('button', { type: 'button', class: 'an-o zl-o', 'aria-pressed': String(w.art === k), onclick: () => { w.art = k; geh(2); } }, uiIcon(a.icon), el('span', {}, a.n)))));
    fuss.replaceChildren(...(alt ? [el('button', { type: 'button', class: 'an-link', onclick: () => { localStorage.removeItem(ZL_KEY); localStorage.setItem(NJ_KEY, 'weg'); zu(); toast('Dein Ziel ist gelöscht.'); } }, 'Ziel löschen')] : []));
  }
  function weg() {
    nico(w.art === 'fokus' ? 'fokus' : w.art === 'neu' || w.art === 'fach' ? 'liest' : 'zeigt');
    const fertig = knopf('Das ist mein Ziel', sichern), pruef = () => { fertig.disabled = w.art === 'eigen' ? !w.text.trim() : w.art === 'fach' && !w.fach; }, teile = [];
    if (w.art === 'neu') teile.push(wahl('Was möchtest du machen?', ZL_WEG, w.weg, (k) => { w.weg = k; }));
    if (w.art === 'fokus') teile.push(wahl('Wie lange am Stück?', ZL_MIN.map((m) => [m, `${m} Min.`]), w.min, (k) => { w.min = k; }));
    if (w.art === 'fach') { const f = zlFaecher(); teile.push(wahl('In welchem Fach?', (w.fach && !f.includes(w.fach) ? [w.fach, ...f] : f).map((x) => [x, wName(x)]), w.fach, (k) => { w.fach = k; pruef(); })); }
    if (w.art === 'eigen') {
      const feld = el('input', { type: 'text', maxlength: 50, value: w.text, placeholder: 'Zum Beispiel: Früher anfangen', 'aria-label': 'Dein Ziel', autocomplete: 'off', enterkeyhint: 'done', oninput: (e) => { w.text = e.target.value; pruef(); }, onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); feld.blur(); } } });
      teile.push(el('div', { class: 'an-feld' }, feld));
    }
    teile.push(wahl('Wie oft in der Woche?', ZL_TAGE, w.tage, (k) => { w.tage = k; }));
    titel(w.art === 'eigen' ? 'Was ist dein Ziel?' : 'Wie willst du es schaffen?', ...teile);
    pruef(); fuss.replaceChildren(fertig);
  }
  function sichern() {
    const gleich = alt && alt.art === w.art && alt.fach === (w.art === 'fach' ? w.fach : undefined) && alt.text === (w.art === 'eigen' ? w.text.trim() : undefined);
    const z = { art: w.art, tage: w.tage, seit: gleich ? alt.seit : todayIso(), haken: gleich ? alt.haken : {}, ...(w.art === 'neu' ? { weg: w.weg } : w.art === 'fokus' ? { min: w.min } : w.art === 'fach' ? { fach: w.fach } : w.art === 'eigen' ? { text: w.text.trim() } : {}) };
    if (zlSpeichern(z)) { buzz([10, 30, 18]); geh(3); }
  }
  function fertig() {
    const z = zlLaden(), s = zlSchritt(z); nico('daumen');
    titel('Abgemacht!', el('p', {}, el('b', {}, zlTitel(z)), z.tage === 7 ? ', jeden Tag.' : `, an ${z.tage} Tagen in der Woche.`), el('p', {}, 'Deinen Schritt findest du bis zum 5. Januar jeden Tag auf „Heute“. Danach machst du ohne die Karte weiter. Klappt es mal nicht, ist das okay.'), el('p', { class: 'zl-klein' }, 'Dein Ziel bleibt auf diesem Gerät. Bis zum 5. Januar änderst oder löschst du es über die Karte, danach löschst du es in den Einstellungen mit „Alle Daten löschen“.'));
    fuss.replaceChildren(...(s.knopf && !zlDa(z, todayIso()) ? [knopf('Gleich anfangen', () => { zu(); s.tun(); }), el('button', { type: 'button', class: 'an-link', onclick: zu }, 'Später')] : [knopf('Fertig', zu)]));
  }
  function zeig() {
    box.dataset.schritt = schritt;
    oben.replaceChildren(...(schritt === 0 || schritt === 3 ? [] : [el('button', { type: 'button', 'aria-label': schritt > ab ? 'Zurück' : 'Schließen', onclick: () => (schritt > ab ? geh(schritt - 1) : zu()) }, uiIcon(schritt > ab ? 'chevron-left' : 'x'))]));
    [gruss, ziele, weg, fertig][schritt]();
    box.scrollTop = 0; $('h1', ui).focus({ preventScroll: true });
  }
  dlg.addEventListener('close', () => { if (njAn() && !localStorage.getItem(NJ_KEY)) localStorage.setItem(NJ_KEY, 'gesehen'); dlg.remove(); if (currentView === 'today') zlZeigen(); });
  document.body.append(dlg); dlg.showModal(); zeig();
}

/* ---------- Von selbst: einmal beim Öffnen, nur in den Neujahrstagen ---------- */
// Wer sich gerade erst angemeldet oder die Einführung vor sich hat, bekommt nur die Karte auf „Heute“
let njNeuHier = false;
function njGruss() {
  if (document.body.classList.contains('logged-out') || !$('#tutorial').hidden) njNeuHier = true;
  if (njNeuHier || !njAn() || localStorage.getItem(NJ_KEY) || zlLaden() || currentView !== 'today' || document.hidden || ncBusy() || document.activeElement?.matches('input, textarea, select, [contenteditable]')) return;
  ncGefragt = true; // an diesem Besuch keine weitere Frage
  zlAuf(0);
}
document.addEventListener('DOMContentLoaded', () => setTimeout(njGruss, 500));
document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(njGruss, 500); });
if (njAn()) S_ORTE.push(['Mein Ziel', 'flag', () => zlAuf(), 'ziel vorsatz neujahr vorsatze gewohnheit motivation wochenziel']);
