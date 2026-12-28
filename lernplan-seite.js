/* NextClassmate – Lernplan: die Übersicht, wenn der Plan läuft. Oben der Weg zum Test als Spielfeld, darunter was heute dran ist und die nächsten Tage.
   Gerechnet wird in lernplan.js, eingegeben in lernplan-neu.js. Aussehen in lernplan.css. */
'use strict';

let lpWahl = '', lpMehr = false, lpBild = ''; // gezeigter Test, alle Tage aufgeklappt, welcher Weg schon aufgebaut wurde
const lpTagName = (t, heute) => { const n = daysBetween(heute, t); return n === 0 ? 'Heute' : n === 1 ? 'Morgen' : parseIso(t).toLocaleDateString('de-DE', { weekday: 'long' }); };
const lpDatum = (t) => parseIso(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' });
const lpSumme = (l = []) => l.reduce((n, a) => n + a.min, 0);
const lpArt = (a) => (a.von > 1 ? `${a.runde}. Mal üben` : LP_ART[a.art]);
// Was genau dran ist: erst lesen, dann abwechselnd Quiz und Aufgaben, zum Schluss das große Quiz. Danach richtet sich auch die Lernrunde
const lpEigene = (e, t) => e.karten?.[t] || [];
// Gibt es zum Thema einen Lernweg (lernweg.js), ist beim Lernen und Üben auch eine Station daraus dabei
const lpLernweg = (a) => (a.z && typeof lwZu === 'function' && lwZu(`${a.z.f}/${a.z.i}`)) || null;
const lpModus = (a) => (a.art === 'wdh' ? 'Großes Quiz' : a.art === 'lernen' ? (a.z ? 'Lesen' : 'Nachlesen') : a.z ? `${lpLernweg(a) ? 'Spiel und ' : ''}${a.runde % 2 ? 'Quiz' : 'Aufgaben'}` : lpEigene(a.e, a.t).length ? 'Abfragen' : 'Üben');
const lpTitel = (a) => `${lpModus(a)}: ${a.t}`;
const lpWas = (e) => EVENT_TYPES[e.type] || 'Test';
const lpName = (e) => e.subject || e.title || lpWas(e);

/* ---------- Der Weg zum Test ---------- */
// Alle Tage vom Anfang des Plans bis zum Test, eine Reihe hin, eine zurück. Lange Pläne zeigen die Tage ab der laufenden Woche
function lpWeg(e, p) {
  const seine = p.aufgaben.filter((a) => a.e === e), erster = [e.plan, ...(e.lerntage || []), p.heute].filter((t) => t && t <= p.heute).sort()[0], sp = 7;
  let ab = erster; while (daysBetween(ab, e.date) + 1 > 35 && daysBetween(ab, p.heute) >= sp) ab = iso(addDays(parseIso(ab), sp));
  const n = daysBetween(ab, e.date) + 1, k = Math.min(sp, n);
  const neu = `${e.id}|${n}`, spiel = neu !== lpBild; lpBild = neu;
  return el('ol', { class: `lp-weg ${spiel ? 'neu' : ''}`, style: `--sp:${k}`, 'aria-label': `Dein Weg bis zum Test am ${lpDatum(e.date)}` }, Array.from({ length: n }, (_, i) => {
    const t = iso(addDays(parseIso(ab), i)), r = Math.floor(i / k), c = i % k, rueck = r % 2, l = seine.filter((a) => a.tag === t), test = t === e.date, zu = l.length > 0 && l.every((a) => a.fertig), war = t < p.heute && seine.some((a) => p.d.fertig[a.id] === t), lern = test || l.length > 0 || war || (t < p.heute && e.lerntage?.includes(t));
    const kl = [test ? 'test' : zu || war ? 'da' : lern ? (t < p.heute ? 'aus' : 'lern') : '', t === p.heute ? 'heute' : '', i === n - 1 ? '' : c === k - 1 ? 'runter' : rueck ? 'links' : 'rechts'].join(' ');
    const sagt = `${lpTagName(t, p.heute)}, ${lpDatum(t)}: ${test ? lpWas(e) : war || zu ? 'geschafft' : l.length ? `${lpSumme(l)} Minuten lernen` : lern ? 'nicht gelernt' : 'frei'}`;
    const innen = [el('small', {}, DAY_SHORT[weekdayIndex(parseIso(t))]), test ? uiIcon('flag') : zu || war ? uiIcon('check') : el('b', {}, parseIso(t).getDate())];
    return el('li', { class: kl, style: `grid-area:${r + 1}/${(rueck ? k - 1 - c : c) + 1};--n:${i}`, 'aria-current': t === p.heute ? 'date' : null },
      l.length && t >= p.heute ? el('button', { type: 'button', 'aria-label': sagt, onclick: () => { if (!$(`#lp-${t}`)) { lpMehr = true; renderLernplan(); } $(`#lp-${t}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }, innen) : el('span', { role: 'img', 'aria-label': sagt }, innen));
  }));
}
/* ---------- Wie es läuft: Prozent aus den Antworten der Lernrunden ---------- */
// Am Test steht je Frage nur die letzte Antwort (fragen). Der Anteil sagt also, was man jetzt kann, nicht, was man früher einmal falsch hatte
const lpFrage = (e, id) => { const x = e.fragen?.[id]; return x == null ? null : Array.isArray(x) ? { gut: x[0], tag: x[1] } : { gut: x, tag: '' }; };
function lpProzent(e, t) {
  const z = t && lpZettel(e, t), vorn = t && [`${t}|`, z && `${z.f}/${z.i}|`].filter(Boolean), l = Object.keys(e.fragen || {}).filter((id) => !t || vorn.some((v) => id.startsWith(v)));
  return l.length ? Math.round(100 * l.filter((id) => lpFrage(e, id).gut).length / l.length) : null;
}
const lpAnteil = (x) => (x?.[1] ? `${Math.round(100 * x[0] / x[1])} %` : '');

/* ---------- Kopf: Fach, Zeit, Stand und der eine Knopf für heute ---------- */
// Eine gerade Linie bis zum Test, der Ball steht bei heute
function lpLinie(e, p) {
  const ab = [e.plan, ...(e.lerntage || []), p.heute].filter((t) => t && t <= p.heute).sort()[0], n = Math.max(1, daysBetween(ab, e.date)), ort = (t) => 100 * daysBetween(ab, t) / n;
  const tage = [...new Set(p.aufgaben.filter((a) => a.e === e && a.tag >= ab).map((a) => a.tag))];
  return el('div', { class: 'lp-linie', style: `--h:${ort(p.heute)}%`, 'aria-hidden': 'true' }, el('i'), tage.map((t) => el('span', { class: t < p.heute ? 'da' : '', style: `left:${ort(t)}%` })), el('b'), uiIcon('flag'));
}
// Zuerst kommt der Test, der oben gewählt ist, dann die anderen
function lpLos(e, p) {
  const heute = p.tage[p.heute] || [], l = heute.filter((a) => !a.fertig).sort((a, b) => a.e.date.localeCompare(b.e.date)), a = l.find((x) => x.id === lprPause?.id) || l.find((x) => x.e === e) || l[0];
  if (!a) {
    const n = Object.keys(p.tage).filter((t) => t > p.heute && p.tage[t].some((x) => !x.fertig)).sort()[0], wann = n && lpTagName(n, p.heute);
    return el('p', { class: 'lp-frei' }, el('b', {}, heute.length ? 'Für heute geschafft.' : 'Heute hast du frei.'), ` ${n ? `Weiter geht es ${wann === 'Morgen' ? 'morgen' : `am ${wann}`}.` : 'Dein Plan ist abgearbeitet. Viel Erfolg!'}`);
  }
  const andere = a.e !== e ? `${lpName(a.e)}, ` : '';
  return el('button', { type: 'button', class: 'lp-los', onclick: () => lprAuf(a) }, el('span', {}, el('b', {}, lpTitel(a)), el('small', {}, `${andere}${a.min} Minuten${l.length > 1 ? `, danach noch ${l.length - 1}` : ''}`)), el('i', {}, a.id === lprPause?.id ? 'Weiter' : 'Starten'));
}
function lpKopf(e, p) {
  const tage = daysBetween(p.heute, e.date), q = lpProzent(e);
  return el('header', { class: 'lp-kopf' },
    el('div', { class: 'lp-wer' }, el('div', {}, el('h2', {}, lpName(e)), el('p', {}, `${lpWas(e)} am ${parseIso(e.date).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}`)),
      el('dl', {}, el('div', {}, el('dt', {}, tage === 1 ? 'Tag noch' : 'Tage noch'), el('dd', {}, tage)), q != null && el('div', {}, el('dt', {}, 'richtig'), el('dd', {}, q, el('small', {}, ' %'))))),
    lpLinie(e, p), lpLos(e, p));
}

/* ---------- Der Plan, Tag für Tag ---------- */
// Einmal alles für heute abgehakt: Konfetti, aber nur in dem Moment
function lpAbhaken(a, p) {
  const heute = p.tage[p.heute] || [], letzte = !a.fertig && a.tag === p.heute && heute.filter((x) => !x.fertig).length === 1;
  lpHaken(a); if (letzte) confetti(44);
}
const lpHakenKnopf = (a, p) => el('button', { type: 'button', class: `hw-check ${a.fertig ? 'on' : ''}`, 'aria-label': `${lpTitel(a)}: ${a.fertig ? 'als offen markieren' : 'als erledigt markieren'}`, onclick: () => lpAbhaken(a, p) }, uiIcon('check'));
// Antippen: heute geht es gleich los, an anderen Tagen erst fragen, ob vorziehen oder verschieben
function lpAufgabeAuf(a, p) {
  if (a.fertig || a.tag === p.heute) { lprAuf(a); return; }
  const bis = Array.from({ length: Math.min(LP_WEIT, daysBetween(p.heute, a.e.date)) }, (_, i) => iso(addDays(parseIso(p.heute), i)));
  const wahl = el('select', { onchange: (ev) => { p.d.tage[a.id] = ev.target.value; p.d.fest[a.id] = 1; save(); dlg.close(); renderLernplan(); toast(`Verschoben auf ${lpTagName(ev.target.value, p.heute)}`); } }, bis.map((t) => el('option', { value: t, selected: t === a.tag }, `${lpTagName(t, p.heute)}, ${lpDatum(t)}`)));
  const dlg = npDialog(lpTitel(a), 'np-lernplan', el('div', { class: 'np-in lp-menue' }, el('button', { type: 'button', class: 'btn primary', onclick: () => { dlg.close(); lprAuf(a); } }, `Jetzt schon machen, ${a.min} Minuten`), el('label', {}, 'An einem anderen Tag', wahl)));
}
function lpZeile(a, p) {
  const erg = a.e.erg?.[a.id];
  return el('li', { class: a.fertig ? 'fertig' : '' }, lpHakenKnopf(a, p), el('button', { type: 'button', class: 'lp-a', onclick: () => lpAufgabeAuf(a, p) }, el('b', {}, lpTitel(a)), p.tests.length > 1 && el('small', {}, lpName(a.e))), el('span', { 'aria-label': a.fertig && erg?.[1] ? `${lpAnteil(erg)} richtig` : null }, a.fertig ? lpAnteil(erg) : `${a.min} Min.`));
}
function lpTag(t, p) {
  const l = (p.tage[t] || []).slice().sort((a, b) => a.fertig - b.fertig || a.e.date.localeCompare(b.e.date)), test = p.tests.filter((e) => e.date === t), nah = daysBetween(p.heute, t) < 2, d = parseIso(t);
  if (!l.length && !test.length) return null;
  return el('section', { class: `lp-tag ${t === p.heute ? 'heute' : ''}`, id: `lp-${t}` }, el('h3', {}, nah ? lpTagName(t, p.heute) : DAY_SHORT[weekdayIndex(d)], el('small', {}, `${d.getDate()}.${d.getMonth() + 1}.`)),
    el('ul', {}, test.map((e) => el('li', { class: 'lp-test' }, uiIcon('flag'), el('button', { type: 'button', class: 'lp-a', onclick: () => viewTest(e) }, el('b', {}, `${lpWas(e)} ${e.subject || ''}`.trim())))), l.map((a) => lpZeile(a, p))));
}
function lpPlanTeil(e, p) {
  const tage = [...new Set([...Object.keys(p.tage), ...p.tests.map((x) => x.date)])].filter((t) => t >= p.heute).sort(), zeig = lpMehr ? tage : tage.slice(0, 7), war = p.aufgaben.filter((a) => a.fertig && a.tag && a.tag < p.heute).sort((a, b) => b.tag.localeCompare(a.tag));
  const eng = p.tests.find((x) => x.lerntage?.length && lpSumme((p.tage[p.heute] || []).filter((a) => a.e === x && !a.fertig)) > (x.min || 30) + 15);
  return el('div', { class: 'lp-plan' }, el('h2', {}, 'Dein Plan'),
    eng && el('p', { class: 'lp-eng' }, 'Heute ist es mehr als geplant, weil etwas liegen geblieben ist. ', el('button', { type: 'button', onclick: () => lpNeuAuf(eng, 'tage') }, 'Lerntage ändern')),
    zeig.map((t) => lpTag(t, p)), zeig.length < tage.length && el('button', { type: 'button', class: 'nc-link', onclick: () => { lpMehr = true; renderLernplan(); } }, `Alle ${tage.length} Tage anzeigen`),
    war.length > 0 && el('details', { class: 'lp-war' }, el('summary', {}, `Schon geschafft: ${wPl(war.length, 'Aufgabe', 'Aufgaben')}`), el('ul', {}, war.map((a) => lpZeile(a, p)))));
}

/* ---------- Themen: was noch wackelt, steht oben ---------- */
function lpThemen(e, p) {
  const themen = topicsOf(e).length ? [...new Set(p.aufgaben.filter((a) => a.e === e && a.art !== 'wdh').map((a) => a.t))] : [];
  if (!e.lerntage?.length) return el('section', { class: 'lp-karten' }, el('h2', {}, 'Mach einen richtigen Plan daraus'), el('p', {}, themen.length ? 'Sag, an wie vielen Tagen du lernen willst, dann passt er zu dir.' : 'Sag, was drankommt und an wie vielen Tagen du lernen willst.'), el('button', { type: 'button', class: 'btn primary', onclick: () => lpNeuAuf(e) }, 'Plan einstellen'));
  const l = themen.map((t) => ({ t, q: lpProzent(e, t), z: lpZettel(e, t) })).sort((a, b) => (a.q ?? 101) - (b.q ?? 101)), da = l.some((x) => x.q != null);
  return el('section', { class: 'lp-karten' }, el('h2', {}, 'Themen'), el('ul', {}, l.map(({ t, q, z }) => el('li', {}, el('button', { type: 'button', disabled: !z, onclick: () => z && themaAuf(z) }, el('b', {}, t), el('span', {}, q == null ? 'offen' : `${q} %`), q != null && el('i', { 'aria-hidden': 'true' }, el('i', { style: `width:${q}%` })))))),
    el('p', {}, da ? 'So viel Prozent der Fragen hattest du zuletzt richtig.' : 'Nach der ersten Lernrunde siehst du hier, wie viel Prozent du richtig hattest.'));
}

function lpInhalt(p) {
  const e = p.tests.find((x) => x.id === lpWahl) || p.tests[0], doppelt = (x) => p.tests.some((y) => y !== x && lpName(y) === lpName(x));
  return el('div', { class: 'lp' },
    el('div', { class: 'lp-wahl' }, el('div', { role: 'group', 'aria-label': 'Deine Tests' }, p.tests.length > 1 && p.tests.map((x) => el('button', { type: 'button', 'aria-pressed': String(x === e), onclick: () => { lpWahl = x.id; renderLernplan(); } }, doppelt(x) ? `${lpName(x)} ${parseIso(x.date).getDate()}.${parseIso(x.date).getMonth() + 1}.` : lpName(x)))),
      el('button', { type: 'button', onclick: () => lpnAendern(e) }, 'Plan ändern'), el('button', { type: 'button', onclick: () => lpNeuAuf() }, 'Neuer Test')),
    lpKopf(e, p), el('div', { class: 'lp-spalten' }, lpPlanTeil(e, p), lpThemen(e, p)));
}
function renderLernplan() {
  const box = $('#lernplan-main');
  if (!wk.index && !wk.fail) { box.replaceChildren(wSkeleton()); wIndex().catch(() => {}).then(() => currentView === 'lernplan' && renderLernplan()); return; }
  const p = lpPlan();
  box.replaceChildren(p.tests.length ? lpInhalt(p) : el('div', { class: 'lp-leer' }, el('div', {}, el('h2', {}, 'Wann schreibst du?'), el('p', {}, 'Sag, was drankommt und an wie vielen Tagen du lernen willst. Der Plan verteilt alles und rückt nach, wenn du mal nicht dazu kommst.'), el('button', { type: 'button', class: 'btn', onclick: () => lpNeuAuf() }, lpnMerk ? 'Weiter eingeben' : 'Lernplan erstellen')), nicoBild('zeigt')), !p.tests.length ? lpProbe() : '');
}

/* ---------- Vorschau, solange es noch keinen Plan gibt: ein Quiz und ein Plan zum Ausprobieren ---------- */
const LP_PROBE = [['Was brauchen Pflanzen für die Fotosynthese?', 'Licht, Wasser und Kohlenstoffdioxid', 'Sauerstoff und Traubenzucker', 'Nur Erde und Dünger'], ['Was entsteht bei der Fotosynthese?', 'Traubenzucker und Sauerstoff', 'Kohlenstoffdioxid und Wasser', 'Stickstoff und Licht'], ['Wo läuft die Fotosynthese ab?', 'In den Chloroplasten', 'Im Zellkern', 'In den Wurzelhaaren']];
const LP_PROBE_TAGE = [['Mo', 'l', 'Lesen: Fotosynthese', 0], ['Di', 'u', 'Quiz: Fotosynthese', 0], ['Mi', 'u', 'Aufgaben: Fotosynthese', 1], ['Do', 'u', 'Quiz: Fotosynthese', 2], ['Fr', 'w', 'Großes Quiz: Alle Themen', 0]]; // letzter Wert: ab wann der Tag dabei ist (0 immer, 1 außer bei „Kann ich“, 2 nur bei „Schwer“)
function lpProbe() {
  let n = 0; const quiz = el('div', { class: 'lp-pq' }), liste = el('ol', { class: 'lp-pl' }), satz = el('p', { role: 'status' }), wahl = el('div', { class: 'lpr-wie', role: 'group', 'aria-label': 'Wie gut kannst du das?' });
  const frage = () => {
    const [q, x, ...rest] = LP_PROBE[n % 3], sagt = el('p', { role: 'status' }, 'Tippe auf eine Antwort.'), ball = el('i', { class: 'lpr-ball' }), bahn = el('div', { class: 'lpr-bahn', style: `--p:${n % 3 / 3}`, 'aria-hidden': 'true' }, el('i'), ball, uiIcon('flag'));
    const tasten = shuffle([x, ...rest]).map((t) => el('button', { type: 'button', class: 'th-antwort', onclick: (ev) => {
      const gut = t === x; buzz(gut ? 10 : [20, 40, 20]); tasten.forEach((k) => { k.disabled = true; if (k.textContent === x) k.classList.add('richtig'); }); if (!gut) ev.currentTarget.classList.add('falsch');
      bahn.style.setProperty('--p', (n % 3 + 1) / 3); quiz.classList.toggle('hopp', gut); n++; const w = el('button', { type: 'button', class: 'btn', onclick: () => { quiz.classList.remove('hopp'); frage(); $('.th-antwort', quiz).focus({ preventScroll: true }); } }, n % 3 ? 'Nächste Frage' : 'Noch einmal');
      sagt.textContent = gut ? 'Richtig.' : 'Im Lernplan käme die Frage gleich noch einmal.'; sagt.after(w); w.focus({ preventScroll: true });
    } }, t));
    quiz.replaceChildren(bahn, el('h3', {}, q), el('div', { class: 'lp-pa' }, tasten), el('div', { class: 'lp-pf' }, sagt));
  };
  const plan = (k) => {
    [...wahl.children].forEach((x, i) => x.setAttribute('aria-pressed', String(i === k)));
    liste.replaceChildren(...LP_PROBE_TAGE.map(([tag, art, t, ab]) => { const da = k + ab <= 2; return el('li', { class: da ? art : 'frei' }, el('b', {}, tag), el('span', {}, da ? t : 'Frei')); }));
    satz.textContent = ['Was schwer war, übst du öfter.', 'Du übst das Thema noch zweimal.', 'Was sitzt, frischst du nur kurz auf.'][k];
  };
  wahl.append(...LP_STAND.map((x, k) => el('button', { type: 'button', onclick: () => { buzz(6); plan(k); } }, el('span', { 'aria-hidden': 'true' }, [0, 1, 2].map((i) => el('i', { class: i <= k ? 'da' : '' }))), x)));
  frage(); plan(1);
  return el('div', { class: 'lp-probe' }, el('section', {}, el('h2', {}, 'So lernst du'), quiz), el('section', {}, el('h2', {}, 'So passt sich dein Plan an'), el('div', { class: 'lp-pp' }, wahl, satz, liste)));
}
S_ORTE.push(['Lernplan', 'calendar-check', 'lernplan', 'lernplan plan lernen verteilen zeitplan tests vorbereitung']);
