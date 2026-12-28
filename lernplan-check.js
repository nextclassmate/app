/* NextClassmate – Lernplan: Start-Check vor dem Plan, Generalprobe kurz vor der Arbeit und Rückblick danach.
   Start-Check: ein paar Fragen je Thema. Daraus wird die Einschätzung am Test (stand), und danach verteilt der Plan die Zeit (lernplan.js).
   Generalprobe: Fragen und Aufgaben aus allen Themen, mit Zeit und ohne Lösungen zwischendurch. Danach übt man nur, was falsch war.
   Rückblick: was drankam und was schwer war. Beim nächsten Test im selben Fach schlägt lernplan-neu.js das zuerst vor.
   Läuft im selben Rahmen wie die Lernrunde (lprRahmen in lernplan-runde.js). Fragen und Aufgaben kommen aus den Lernzetteln, Aussehen in lernplan.css.
   Am Test stehen: check (Tag), probe ([richtig, gefragt, Tag]) und rueck ({ tag, kam: Themen, schwer: Thema → 0 schwer, 1 ging so, 2 leicht, zeit: 0 zu wenig, 1 genau richtig, 2 mehr als nötig } oder { tag, nein: 1 }). */
'use strict';

const lpcKnopf = (t, tun, cls = 'primary') => el('button', { type: 'button', class: `btn ${cls}`, onclick: tun }, t);
// Alle Themen eines Tests mit Lernzettel, dazu Fragen und Aufgaben daraus
const lpcHat = (e) => topicsOf(e).some((t) => lpZettel(e, t));
async function lpcPools(e) {
  const l = await Promise.all([...new Set(topicsOf(e))].map(async (t) => { const z = lpZettel(e, t), a = z && await lprLaden(z); return a && { t, ...lprPool(a, z) }; }));
  return l.filter(Boolean).map((p) => ({ t: p.t, quiz: shuffle(p.quiz.filter((x) => x.art === 'quiz')), karten: shuffle(p.quiz.filter((x) => x.art !== 'quiz')), auf: shuffle(p.auf.slice()) }));
}
// Antworten zum Antippen. nimm bekommt die gewählte Antwort und alle Knöpfe
const lpcAntworten = (x, nimm, an) => { const l = x.w.map((t) => el('button', { type: 'button', class: 'th-antwort', 'aria-pressed': an === undefined ? null : String(t === an), onclick: () => nimm(t, l) }, wInline(t))); return el('div', { class: 'lpr-antworten' }, l); };
// Balken je Thema: wie viel davon richtig war
const lpcThemen = (l) => el('ul', { class: 'lpc-themen' }, l.map(({ t, gut, n, sagt }) => el('li', {}, el('b', {}, t), el('span', {}, sagt || `${gut} von ${n}`), el('i', { 'aria-hidden': 'true' }, el('i', { style: `width:${100 * gut / n}%` })))));

/* ---------- Start-Check ---------- */
// fertig bekommt { stand: Thema → 0 bis 2, fragen: wie am Test, zahlen: Thema → [richtig, gefragt] }
const lpcStufe = (gut, n) => (gut === n ? 2 : gut / n >= 0.5 ? 1 : 0);
async function lpCheckAuf(e, fertig) {
  if ($('.lpr:not(.zu)')) return;
  const r = lprRahmen('Start-Check', () => r.weg()); r.kopf.textContent = 'Start-Check'; r.zeig('laden', [wSkeleton()], []);
  let l; try { l = await lpcPools(e); } catch (err) { r.zeig('laden', [netzHinweis({ was: 'Der Start-Check', nochmal: () => { r.weg(true); lpCheckAuf(e, fertig); } })], []); return; }
  if (!r.offen()) return;
  const je = Math.min(4, Math.max(2, Math.floor(24 / Math.max(1, l.length)))), fragen = l.flatMap((p) => [...p.quiz, ...p.karten].slice(0, je).map((x) => ({ ...x, t: p.t }))), zahlen = {}, gemerkt = {}; let n = 0;
  if (!fragen.length) { r.zeig('ende', [el('h1', {}, 'Für diese Themen gibt es noch keine Fragen.'), el('p', { class: 'lpr-folge' }, 'Schätz dich einfach selbst ein.')], [lpcKnopf('Zurück', () => r.weg())]); return; }
  const frage = () => {
    r.stand(n, fragen.length); if (n >= fragen.length) return ende(); const x = fragen[n]; r.art.textContent = `Frage ${n + 1} von ${fragen.length}`; let zu = false;
    const werte = (gut) => { const z = zahlen[x.t] || (zahlen[x.t] = [0, 0]); z[1]++; if (gut) z[0]++; gemerkt[x.id] = [gut ? 1 : 0, todayIso()]; buzz(gut ? 10 : [20, 40, 20]); };
    const vor = () => { n++; frage(); };
    // Karten ohne Antworten zum Ankreuzen: Lösung ansehen und selbst sagen, ob man es wusste
    if (x.karte) {
      const loesung = () => r.zeig('aufgabe', [el('p', { class: 'lpr-was' }, x.t), el('h1', {}, wInline(x.q)), el('div', { class: 'w-a' }, el('p', {}, wInline(x.a)))], [lpcKnopf('Wusste ich nicht', () => { werte(false); vor(); }, ''), lpcKnopf('Wusste ich', () => { werte(true); vor(); })]);
      r.zeig('aufgabe', [el('p', { class: 'lpr-was' }, x.t), el('h1', {}, wInline(x.q)), el('p', { class: 'lpr-folge' }, 'Überleg kurz, dann schau nach.')], [lpcKnopf('Lösung zeigen', loesung)]); return;
    }
    const antwort = (t, tasten) => {
      if (zu) return; zu = true; const gut = t === x.x; werte(gut);
      tasten.forEach((k, i) => { k.disabled = true; if (x.w[i] === x.x) k.classList.add('richtig'); else if (x.w[i] === t) k.classList.add('falsch'); });
      const weiter = lpcKnopf('Weiter', vor); r.fuss.replaceChildren(el('b', { role: 'status' }, gut ? 'Richtig' : 'Die richtige Antwort ist grün.'), weiter); weiter.focus({ preventScroll: true });
    };
    const feld = lpcAntworten(x, antwort); r.zeig('quiz', [el('p', { class: 'lpr-was' }, x.vor ? `${x.t}. ${x.vor}` : x.t), el('h1', {}, wInline(x.q)), feld], [lpcKnopf('Weiß ich nicht', () => antwort(null, [...feld.children]), '')]);
  };
  const ende = () => {
    const themen = Object.keys(zahlen), stand = Object.fromEntries(themen.map((t) => [t, lpcStufe(...zahlen[t])])), sagt = ['bekommt mehr Zeit', 'bleibt normal', 'bekommt weniger Zeit'], ohne = [...new Set(topicsOf(e))].filter((t) => !zahlen[t]); r.art.textContent = '';
    track('quiz', fragen.length);
    r.zeig('ende', [el('h1', {}, 'Das weißt du schon'), lpcThemen(themen.map((t) => ({ t, gut: zahlen[t][0], n: zahlen[t][1], sagt: `${zahlen[t][0]} von ${zahlen[t][1]}, ${sagt[stand[t]]}` })).sort((a, b) => a.gut / a.n - b.gut / b.n)), ohne.length > 0 && el('p', { class: 'lpr-folge' }, `Zu ${ohne.join(', ')} gibt es noch keine Fragen. Schätz dich da selbst ein.`)],
      [lpcKnopf('In den Plan übernehmen', () => { r.weg(); fertig({ stand, fragen: gemerkt, zahlen }); })]);
  };
  frage();
}
// Für einen Plan, den es schon gibt
function lpCheckPlan(e) {
  lpCheckAuf(e, ({ stand, fragen }) => { e.fragen = { ...e.fragen, ...fragen }; e.check = todayIso(); Object.entries(stand).forEach(([t, k]) => lpStandSetzen(e, t, k)); lpVor.clear(); save(); lpGleiten(renderLernplan); toast('Dein Plan ist angepasst'); });
}

/* ---------- Generalprobe ---------- */
const lpProbeHeute = (e, p = lpPlan()) => (p.tage[p.heute] || []).find((a) => a.probe && a.e === e && !a.fertig) || null;
const lpcDauer = (x) => (x.art === 'quiz' ? 0.75 : x.karte ? 1 : 2.5); // Minuten zum Ankreuzen, für eine kurze Antwort und für eine Aufgabe
// Reihum aus jedem Thema, bis die Zeit voll ist. Vor allem Fragen zum Ankreuzen, sonst Karten, dazu je Thema eine Aufgabe
function lpcProbe(l, min) {
  const reihen = l.map((p) => { const q = p.quiz.slice(0, 8); q.push(...p.karten.slice(0, Math.max(0, 4 - q.length))); q.splice(2, 0, ...p.auf.slice(0, 1)); return q.map((x) => ({ ...x, t: p.t })); }), out = []; let zeit = 0;
  for (let i = 0; i < 12; i++) for (const q of reihen) { const x = q[i], d = x && lpcDauer(x); if (!x || (out.length >= reihen.length && zeit + d > min)) continue; out.push(x); zeit += d; }
  return { fragen: [...out.filter((x) => x.art === 'quiz'), ...out.filter((x) => x.art !== 'quiz')], min: Math.max(3, Math.ceil(zeit)) };
}
// b: die Aufgabe im Plan. Ohne b zählt die Generalprobe, die heute dran ist
async function lpProbeAuf(e, b = lpProbeHeute(e)) {
  if ($('.lpr:not(.zu)')) return;
  let uhr = 0, lief = 0; const r = lprRahmen('Generalprobe', () => { if (uhr && !confirm('Generalprobe abbrechen? Deine Antworten gehen verloren.')) return; stopp(); r.weg(); if (currentView === 'lernplan') renderLernplan(); });
  const stopp = () => { clearInterval(uhr); if (uhr) { const m = Math.min(90, Math.round((Date.now() - lief) / 60000)); if (m) track('focusMin', m); } uhr = 0; };
  r.kopf.textContent = `Generalprobe ${lpName(e)}`; r.zeig('laden', [wSkeleton()], []);
  let l; try { l = await lpcPools(e); } catch (err) { r.zeig('laden', [netzHinweis({ was: 'Die Generalprobe', nochmal: () => { r.weg(true); lpProbeAuf(e, b); } })], []); return; }
  if (!r.offen()) return;
  const { fragen, min } = lpcProbe(l, b?.min || Math.min(30, 10 + topicsOf(e).length * 5)), wahl = new Map(), gut = new Map(); let n = 0, mitZeit = true, um = false, offene = [];
  if (!fragen.length) { r.zeig('ende', [el('h1', {}, 'Für diese Themen gibt es noch keine Fragen.')], [lpcKnopf('Zurück', () => r.weg())]); return; }
  const schalter = el('label', { class: 'check-label lpc-ohne' }, el('input', { type: 'checkbox', onchange: (ev) => { mitZeit = !ev.target.checked; } }), 'Ohne Zeitlimit');
  r.zeig('start', [el('h1', {}, 'Wie in der echten Arbeit'), el('ul', { class: 'lpc-regeln' }, [['timer', `${wPl(fragen.length, 'Frage', 'Fragen')} in ${min} Minuten`], ['eye-off', 'Die Lösungen siehst du erst am Ende'], fragen.some((x) => x.art !== 'quiz') && ['pencil', 'Leg dir Papier und Stift bereit'], ['target', 'Danach übst du nur, was falsch war']].filter(Boolean).map(([i, t]) => el('li', {}, uiIcon(i), t))), schalter], [lpcKnopf('Los geht’s', () => los())]);
  function los() {
    lief = Date.now(); const ende = lief + min * 60000;
    const tick = () => { const s = Math.max(0, Math.ceil((ende - Date.now()) / 1000)); if (mitZeit) { r.art.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; r.box.classList.toggle('knapp', s <= 60); if (!s) { um = true; auswerten(); } } else r.art.textContent = 'Ohne Zeitlimit'; };
    uhr = setInterval(tick, 500); tick(); if (uhr) frage();
  }
  const beantwortet = (x) => wahl.has(x);
  function frage() {
    const x = fragen[n]; r.stand(n, fragen.length); const vor = () => { n++; if (n < fragen.length) frage(); else abgeben(); }, weiter = lpcKnopf(n === fragen.length - 1 ? 'Zum Abgeben' : 'Weiter', vor), zurueck = n > 0 && lpcKnopf('Zurück', () => { n--; frage(); }, '');
    const was = el('p', { class: 'lpr-was' }, `Frage ${n + 1} von ${fragen.length}, ${x.t}`);
    if (x.art === 'quiz') { const feld = lpcAntworten(x, (t, tasten) => { wahl.set(x, t); buzz(6); tasten.forEach((k, i) => k.setAttribute('aria-pressed', String(x.w[i] === t))); }, wahl.get(x) ?? null); return r.zeig('quiz', [was, x.vor && el('p', { class: 'lpr-was' }, x.vor), el('h1', {}, wInline(x.q)), feld], [zurueck, weiter]); }
    const q = el('div', { class: x.karte ? '' : 'w-q' }); if (x.karte) q.append(el('h1', {}, wInline(x.q))); else q.append(...wHtml(x.q)); wahl.set(x, true);
    r.zeig('aufgabe', [was, q, el('p', { class: 'lpr-folge' }, x.karte ? 'Überleg dir die Antwort oder schreib sie auf. Am Ende vergleichst du.' : 'Schreib deine Lösung auf Papier. Am Ende vergleichst du.')], [zurueck, weiter]);
  }
  function abgeben() {
    r.stand(fragen.length, fragen.length); const offen = fragen.filter((x) => !beantwortet(x));
    r.zeig('abgabe', [el('h1', {}, offen.length ? `${wPl(offen.length, 'Frage ist', 'Fragen sind')} noch offen` : 'Alles beantwortet'), el('p', { class: 'lpr-folge' }, offen.length ? 'Offene Fragen zählen als falsch.' : 'Du kannst noch einmal zurück oder jetzt abgeben.')],
      [lpcKnopf(offen.length ? 'Offene ansehen' : 'Zurück', () => { n = offen.length ? fragen.indexOf(offen[0]) : fragen.length - 1; frage(); }, ''), lpcKnopf('Abgeben', auswerten)]);
  }
  function auswerten() {
    stopp(); r.box.classList.remove('knapp'); r.art.textContent = um ? 'Die Zeit ist um' : 'Abgegeben'; r.stand(fragen.length, fragen.length); fragen.forEach((x) => gut.set(x, x.art === 'quiz' && wahl.get(x) === x.x)); offene = fragen.filter((x) => x.art !== 'quiz' && beantwortet(x)); vergleich(0); // was niemand gesehen hat, zählt als falsch
  }
  // Aufgaben auf Papier: Lösung zeigen, selbst abhaken
  function vergleich(i) {
    if (i >= offene.length) return ergebnis(); const x = offene[i], q = el('div', { class: x.karte ? '' : 'w-q' }), a = el('div', { class: 'w-a' }), sag = (g) => { gut.set(x, g); vergleich(i + 1); };
    if (x.karte) { q.append(el('h1', {}, wInline(x.q))); a.append(el('p', {}, wInline(x.a))); } else { q.append(...wHtml(x.q)); a.append(...wHtml(x.a)); }
    r.zeig('aufgabe', [el('p', { class: 'lpr-was' }, `Vergleich deine Lösung, ${i + 1} von ${offene.length}`), q, a], [lpcKnopf('Noch nicht', () => sag(false), ''), lpcKnopf('Hatte ich richtig', () => sag(true))]);
  }
  function ergebnis() {
    const richtig = fragen.filter((x) => gut.get(x)).length, q = Math.round(100 * richtig / fragen.length), falsch = fragen.filter((x) => !gut.get(x)), tag = todayIso(), themen = [...new Set(fragen.map((x) => x.t))].map((t) => { const s = fragen.filter((x) => x.t === t); return { t, gut: s.filter((x) => gut.get(x)).length, n: s.length }; }).sort((x, y) => x.gut / x.n - y.gut / y.n);
    e.fragen = { ...e.fragen, ...Object.fromEntries(fragen.map((x) => [x.id, [gut.get(x) ? 1 : 0, tag]])) }; e.probe = [richtig, fragen.length, tag]; if (b) e.erg = { ...e.erg, [b.id]: e.probe }; track('quiz', fragen.length);
    if (e.lerntage?.some((t) => t > tag)) themen.forEach((x) => { if (x.gut / x.n < 0.5) lpStandSetzen(e, x.t, 0); }); lpVor.clear(); save(); if (b && !lpDaten().fertig[b.id]) lpHaken(b); else if (currentView === 'lernplan') renderLernplan();
    r.art.textContent = '';
    r.zeig('ende', [el('div', { class: 'lpr-erg' }, el('b', {}, q, el('small', {}, ' %')), el('div', {}, el('h1', {}, q >= 90 ? 'Das sitzt.' : q >= 60 ? 'Schon viel richtig.' : 'Gut, dass du es jetzt weißt.'), el('p', {}, `${richtig} von ${fragen.length} richtig`))), el('h2', {}, 'Deine Themen'), lpcThemen(themen),
      falsch.length > 0 && el('details', { class: 'lpc-falsch' }, el('summary', {}, `${wPl(falsch.length, 'Fehler', 'Fehler')} ansehen`), el('ul', {}, falsch.map((x) => { const li = el('li', {}); if (x.art === 'quiz' || x.karte) li.append(el('b', {}, wInline(x.q)), el('p', {}, wInline(x.x || x.a))); else li.append(...wHtml(x.q), ...wHtml(x.a)); return li; })))],
      falsch.length ? [lpcKnopf('Fertig', () => r.weg(), ''), lpcKnopf('Nur Falsches üben', () => { r.weg(); lpUebenNur(e, falsch); })] : [lpcKnopf('Fertig', () => r.weg())]);
    if (q >= 90) confetti(44);
  }
}
// Eine Runde nur mit diesen Fragen. Was wieder falsch ist, kommt am Ende noch einmal
function lpUebenNur(e, l) {
  lprAuf({ id: `${e.id}||p`, e, t: 'Was noch wackelt', art: 'wdh', frei: true, min: Math.max(5, l.length) }, '', shuffle(l.map((x) => ({ ...x, von: x.von || x.t, w: x.w && shuffle(x.w.slice()), nochmal: false }))));
}
const lpWackelt = (e) => Object.keys(e.fragen || {}).filter((id) => !lpFrage(e, id).gut).length;
async function lpFalschesUeben(e) {
  try { const l = (await lpcPools(e)).flatMap((p) => [...p.quiz, ...p.karten, ...p.auf].map((x) => ({ ...x, t: p.t }))).filter((x) => lpFrage(e, x.id)?.gut === 0); if (l.length) lpUebenNur(e, l.slice(0, 24)); else toast('Gerade wackelt nichts'); } catch (err) { toast('Dafür brauchst du kurz Internet'); }
}

/* ---------- Rückblick nach der Arbeit ---------- */
const LPC_SCHWER = ['Schwer', 'Ging so', 'Leicht'], LPC_REICHT = ['Zu wenig', 'Genau richtig', 'Mehr als nötig'];
// Tests mit Lernplan aus den letzten zwei Wochen, am Tag selbst erst ab Mittag
const lpRueckOffen = () => state.events.filter((e) => e.lerntage?.length && e.type !== 'referat' && DR_TESTS.includes(e.type) && !e.rueck && topicsOf(e).length && e.date <= todayIso() && daysBetween(e.date, todayIso()) <= 14 && (e.date < todayIso() || new Date().getHours() >= 12)).sort((a, b) => b.date.localeCompare(a.date));
function lpRueckKarte() {
  const e = lpRueckOffen()[0]; if (!e) return null;
  return el('section', { class: 'lp-rueck papier' }, el('div', {}, el('h2', {}, `Wie war ${{ test: 'der Test', klausur: 'die Klausur' }[e.type] || 'die Klassenarbeit'} in ${e.subject}?`), el('p', {}, 'Tippe kurz an, was drankam. Dein nächster Plan nutzt das.')),
    el('div', { class: 'lp-tun' }, el('button', { type: 'button', class: 'btn primary', onclick: () => lpRueckAuf(e) }, 'Rückblick machen'), el('button', { type: 'button', class: 'btn', onclick: () => { e.rueck = { tag: todayIso(), nein: 1 }; save(); renderLernplan(); } }, 'Nein danke')));
}
function lpRueckAuf(e) {
  if ($('.lpr:not(.zu)')) return;
  const r = lprRahmen('Rückblick', () => r.weg()), alle = [...new Set(topicsOf(e))], kam = new Set(), schwer = {}; let zeit = 1; r.kopf.textContent = `Rückblick ${lpName(e)}`;
  const kippe = (x, an, tun) => el('button', { type: 'button', class: 'lpc-wahl', 'aria-pressed': String(an), onclick: (ev) => { const jetzt = tun(); ev.currentTarget.setAttribute('aria-pressed', String(jetzt)); buzz(6); } }, el('span', {}, x), uiIcon('check'));
  const drei = (name, namen, an, tun) => { const l = namen.map((x, k) => el('button', { type: 'button', 'aria-pressed': String(k === an), onclick: () => { l.forEach((y, i) => y.setAttribute('aria-pressed', String(i === k))); buzz(6); tun(k); } }, x)); return el('div', { class: 'lpc-drei', role: 'group', 'aria-label': name }, l); };
  const was = () => {
    r.stand(0, 3); r.art.textContent = '1 von 3'; const weiter = lpcKnopf('Weiter', () => { dazu(); wie(); }), pruef = () => { weiter.disabled = !kam.size && !feld.value.trim(); };
    const nimm = (t) => { if (kam.has(t)) kam.delete(t); else kam.add(t); pruef(); return kam.has(t); }, liste = el('div', { class: 'lpc-liste' }, alle.map((t) => kippe(t, kam.has(t), () => nimm(t))));
    const feld = el('input', { type: 'text', maxlength: 80, placeholder: 'Noch etwas anderes', 'aria-label': 'Noch etwas anderes', autocomplete: 'off', enterkeyhint: 'done', oninput: pruef, onkeydown: (ev) => { if (ev.key === 'Enter' && !ev.isComposing) { ev.preventDefault(); dazu(); } } });
    const dazu = () => { const t = feld.value.replace(/\s+/g, ' ').trim(); feld.value = ''; if (t && !alle.includes(t) && alle.length < 24) { alle.push(t); kam.add(t); liste.append(kippe(t, true, () => nimm(t))); } pruef(); };
    pruef(); r.zeig('rueck', [el('h1', {}, 'Was kam dran?'), liste, el('div', { class: 'lpc-feld' }, feld)], [weiter]);
  };
  const wie = () => { const l = alle.filter((t) => kam.has(t)); r.stand(1, 3); r.art.textContent = '2 von 3'; r.zeig('rueck', [el('h1', {}, 'Wie schwer war es?'), el('ul', { class: 'lpc-schwer' }, l.map((t) => { schwer[t] ??= 1; return el('li', {}, el('b', {}, t), drei(`Wie schwer war ${t}?`, LPC_SCHWER, schwer[t], (k) => { schwer[t] = k; })); }))], [lpcKnopf('Zurück', was, ''), lpcKnopf('Weiter', reicht)]); };
  const reicht = () => { r.stand(2, 3); r.art.textContent = '3 von 3'; r.zeig('rueck', [el('h1', {}, 'Hat die Lernzeit gereicht?'), drei('Hat die Lernzeit gereicht?', LPC_REICHT, zeit, (k) => { zeit = k; })], [lpcKnopf('Zurück', wie, ''), lpcKnopf('Fertig', ende)]); };
  const ende = () => {
    const l = alle.filter((t) => kam.has(t)), hart = l.filter((t) => schwer[t] === 0); e.rueck = { tag: todayIso(), kam: l, schwer: Object.fromEntries(l.map((t) => [t, schwer[t]])), zeit }; save(); r.stand(3, 3); r.art.textContent = '';
    r.zeig('ende', [el('h1', {}, 'Gemerkt.'), el('ul', { class: 'lpc-regeln' }, [hart.length > 0 && ['target', `${hart.join(', ')} ${hart.length === 1 ? 'steht' : 'stehen'} beim nächsten ${e.subject}-Plan ganz oben und ${hart.length === 1 ? 'bekommt' : 'bekommen'} mehr Zeit.`], zeit === 0 && ['calendar-days', 'Der nächste Plan schlägt dir mehr Lerntage vor.'], zeit === 2 && ['calendar-days', 'Der nächste Plan schlägt dir weniger Lerntage vor.'], !hart.length && zeit === 1 && ['check', 'So kannst du beim nächsten Mal wieder lernen.']].filter(Boolean).map(([i, t]) => el('li', {}, uiIcon(i), t)))],
      [lpcKnopf('Fertig', () => { r.weg(); renderLernplan(); })]);
  };
  was();
}
// Der letzte Rückblick im selben Fach, für den nächsten Plan
const lpRueckVon = (fach, ausser) => state.events.filter((e) => e.rueck?.kam && e.id !== ausser && (sameSubject(e.subject, fach) || (fachOf(fach) && fachOf(e.subject) === fachOf(fach)))).sort((a, b) => b.date.localeCompare(a.date))[0]?.rueck || null;
