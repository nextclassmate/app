/* NextClassmate – Lernplan: die Übersicht, wenn der Plan läuft. „Heute“ zeigt nur, was jetzt dran ist, in Schritten mit Minuten. „Woche“ zeigt sieben Tage nebeneinander, Aufgaben lassen sich auf einen anderen Tag ziehen.
   Gerechnet wird in lernplan.js, eingegeben in lernplan-neu.js. Aussehen in lernplan.css. */
'use strict';

let lpWahl = '', lpAnsicht = 'heute', lpAb = 0, lpBild = ''; // Test, dessen Themen zu sehen sind, Ansicht, Wochen nach vorn, welcher Weg schon aufgebaut wurde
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
    return el('li', { class: kl, style: `grid-area:${r + 1}/${(rueck ? k - 1 - c : c) + 1};--n:${i}`, 'aria-current': t === p.heute ? 'date' : null }, el('span', { role: 'img', 'aria-label': sagt }, innen));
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

/* ---------- Heute: nur, was jetzt dran ist ---------- */
// Die Schritte der nächsten Runde stehen schon vorher fest. So zeigt die Seite genau das, was danach kommt (lprSchritte in lernplan-runde.js)
const lpVor = new Map();
function lpSchritte(a) {
  if (lprPause?.id === a.id && lprPause.tag === todayIso()) return lprPause.l.slice(lprPause.n);
  const alt = lpVor.get(a.id), gilt = [todayIso(), a.min, a.e.fragen, a.e.karten, ltTyp()];
  if (alt && gilt.every((x, i) => x === alt.gilt[i])) return alt.l;
  const neu = { gilt, l: null }; lpVor.set(a.id, neu);
  lprSchritte(a).then((l) => { neu.l = l; if (currentView === 'lernplan' && lpAnsicht === 'heute' && lpVor.get(a.id) === neu) renderLernplan(); }).catch(() => {}); // ohne Netz bleibt es bei der Aufgabe ohne Einzelheiten
  return null;
}
// Schritte zu Zeilen zusammenfassen. Die Minuten der Aufgabe verteilen sich nach der üblichen Dauer
const LP_DAUER = { lesen: 2.5, spiel: 4, quiz: 0.6, karte: 0.6, aufgabe: 1.5, karten: 4, eigen: 5, typ: 1 };
const LP_ZEILE = {
  lesen: (l) => ['Lesen', l.length > 1 ? `Lernzettel in ${l.length} Abschnitten` : 'Der Lernzettel zum Thema'],
  spiel: (l) => ['Spiel', LW.find((w) => w.id === l[0].w)?.stationen.find((s) => s.id === l[0].s)?.name || 'Eine Station aus dem Lernweg'],
  quiz: (l) => ['Quiz', `${wPl(l.length, 'Frage', 'Fragen')} zum Ankreuzen`],
  karte: (l) => ['Abfragen', `${wPl(l.length, 'Frage', 'Fragen')} aus dem Kopf`],
  aufgabe: (l) => ['Aufgaben', `${wPl(l.length, 'Aufgabe', 'Aufgaben')} zum Selberlösen`],
  karten: () => ['Eigene Fragen', 'Aufschreiben, was drankommen könnte'],
  eigen: (l) => ['Heft und Buch', l.length > 1 ? 'Nachlesen, ausprobieren, erklären' : l[0].titel],
  typ: (l) => ['Für dich', l.map((x) => x.titel).join(', ')],
};
function lpZeilen(a, l) {
  const g = new Map(); for (const x of l) { const k = x.art === 'aufgabe' && (x.karte || x.eigen) ? 'karte' : x.art; g.set(k, [...(g.get(k) || []), x]); }
  const teile = [...g].map(([k, x]) => ({ t: LP_ZEILE[k](x), d: k === 'lesen' && a.z?.w ? a.z.w * x.length / x[0].n : LP_DAUER[k] * x.length })), alle = teile.reduce((s, x) => s + x.d, 0), pause = lprPause?.id === a.id, min = Math.max(teile.length, pause ? Math.min(a.min, Math.round(alle)) : a.min);
  teile.forEach((x) => { x.min = Math.max(1, Math.floor(min * x.d / alle)); }); // was beim Runden übrig bleibt, bekommt der längste Schritt
  const lang = teile.reduce((x, y) => (y.d > x.d ? y : x), teile[0]); if (lang) lang.min = Math.max(1, lang.min + min - teile.reduce((s, x) => s + x.min, 0));
  return teile.map((x) => ({ name: x.t[0], was: x.t[1], min: x.min }));
}
const lpNaechster = (p) => Object.keys(p.tage).filter((t) => t > p.heute && p.tage[t].some((x) => !x.fertig)).sort()[0];
const lpAm = (t, p) => { const w = lpTagName(t, p.heute); return w === 'Morgen' ? 'morgen' : `am ${daysBetween(p.heute, t) < 7 ? w : lpDatum(t)}`; };
function lpBlatt(p) {
  const heute = p.tage[p.heute] || [], offen = heute.filter((a) => !a.fertig).sort((a, b) => (b.id === lprPause?.id) - (a.id === lprPause?.id) || a.e.date.localeCompare(b.e.date)), da = heute.filter((a) => a.fertig), a = offen[0];
  const geschafft = da.length > 0 && el('p', { class: 'lp-da' }, uiIcon('check'), `Schon geschafft: ${da.map((x) => { const q = lpAnteil(x.e.erg?.[x.id]); return `${lpTitel(x)}${q ? `, ${q} richtig` : ''}`; }).join('. ')}`);
  if (!a) {
    const n = lpNaechster(p), v = n && p.tage[n].find((x) => !x.fertig);
    return el('section', { class: 'lp-blatt frei' }, el('div', {}, el('h2', {}, da.length ? 'Für heute geschafft' : 'Heute hast du frei'), el('p', {}, n ? `Weiter geht es ${lpAm(n, p)} mit ${lpTitel(v)}.` : 'Dein Plan ist abgearbeitet. Viel Erfolg!'), v && el('button', { type: 'button', class: 'lp-gelb', onclick: () => lprAuf(v) }, 'Schon vorarbeiten')), nicoBild(da.length ? 'jubelt' : 'daumen', { gross: true }));
  }
  const l = offen.length === 1 ? lpSchritte(a) : null, zeilen = offen.length > 1 ? offen.map((x) => ({ name: lpModus(x), was: `${x.t}${p.tests.length > 1 ? `, ${lpName(x.e)}` : ''}`, min: x.min })) : l?.length ? lpZeilen(a, l) : [{ name: lpModus(a), was: a.t, min: a.min }];
  const min = zeilen.reduce((s, x) => s + x.min, 0), wofuer = [...new Set(offen.map((x) => x.e))].map((e) => `${lpWas(e)} ${e.subject || ''}`.trim()).join(' und ');
  return el('section', { class: 'lp-blatt' }, el('h2', {}, `Heute ${min} Minuten`), el('p', { class: 'lp-fuer' }, offen.length > 1 ? wofuer : `${a.t}, ${wofuer}`), a.z && ltTyp() && (ltTyp() !== 'verteilen' || l?.some((x) => x.zurueck)) && el('button', { type: 'button', class: 'lp-typ', onclick: () => showView('lerntyp') }, `Angepasst an dich als ${LT_TYPEN[ltTyp()].n}`),
    el('div', { class: 'lp-balken', 'aria-hidden': 'true' }, zeilen.map((x) => el('i', { style: `flex-grow:${x.min}` }))),
    el('ol', {}, zeilen.map((x) => el('li', {}, el('b', {}, x.name), el('span', {}, x.was), el('small', {}, `${x.min} Min.`)))), geschafft,
    el('button', { type: 'button', class: 'lp-gelb', onclick: () => lprAuf(a) }, a.id === lprPause?.id ? 'Weitermachen' : 'Loslegen'));
}
// Daneben: wie lange noch, wie viel sitzt, was danach kommt
function lpRand(p) {
  const zahl = (n, was, t) => el('div', { class: 'lp-zahl' }, el('b', {}, n, was && el('small', {}, was)), el('p', {}, t)), ohne = p.tests.find((e) => !e.lerntage?.length), e = p.tests[0], q = lpProzent(e), tage = (x) => { const n = daysBetween(p.heute, x.date); return n === 1 ? '1 Tag' : `${n} Tage`; };
  const eng = p.tests.find((x) => x.lerntage?.length && lpSumme((p.tage[p.heute] || []).filter((a) => a.e === x && !a.fertig)) > (x.min || 30) + 15);
  const danach = Object.keys(p.tage).filter((t) => t > p.heute && p.tage[t].some((a) => !a.fertig)).sort().slice(0, 3);
  return el('aside', { class: 'lp-rand' },
    p.tests.length > 1 ? el('section', {}, el('h3', {}, 'Deine Tests'), el('ul', {}, p.tests.map((x) => { const y = lpProzent(x); return el('li', {}, el('button', { type: 'button', onclick: () => lpnAendern(x) }, el('b', {}, lpName(x)), el('span', {}, `${tage(x)}${y == null ? '' : `, ${y} %`}`))); })), p.tests.some((x) => lpProzent(x) != null) && el('p', {}, 'Prozent der Fragen, die du zuletzt richtig hattest.'))
      : el('section', {}, zahl(...tage(e).split(' ').map((x, i) => (i ? ` ${x}` : x)), `bis ${lpName(e)} am ${parseIso(e.date).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}`), q != null && zahl(q, ' %', 'der Fragen hattest du zuletzt richtig')),
    eng && el('section', {}, el('p', { class: 'lp-hin' }, 'Heute ist es mehr als geplant, weil etwas liegen geblieben ist.'), el('button', { type: 'button', class: 'lp-link', onclick: () => lpNeuAuf(eng, 'tage') }, 'Lerntage ändern')),
    danach.length > 0 && el('section', {}, el('h3', {}, 'Danach'), el('dl', {}, danach.map((t) => { const l = p.tage[t].filter((a) => !a.fertig); return el('div', {}, el('dt', {}, daysBetween(p.heute, t) < 7 ? lpTagName(t, p.heute) : lpDatum(t)), el('dd', {}, l.length > 1 ? `${l[0].t} und ${l.length - 1} mehr` : l[0].art === 'wdh' ? 'Großes Quiz' : l[0].t)); })), el('button', { type: 'button', class: 'lp-link', onclick: () => lpZeig('woche') }, 'Ganze Woche ansehen')),
    ohne && el('section', {}, el('p', { class: 'lp-hin' }, `Für ${lpName(ohne)} fehlen noch deine Lerntage.`), el('button', { type: 'button', class: 'lp-link', onclick: () => lpNeuAuf(ohne) }, 'Plan einstellen')));
}

/* ---------- Woche: sieben Tage nebeneinander, je länger die Aufgabe, desto höher ---------- */
// Einmal alles für heute abgehakt: Konfetti, aber nur in dem Moment
function lpAbhaken(a, p) {
  const heute = p.tage[p.heute] || [], letzte = !a.fertig && a.tag === p.heute && heute.filter((x) => !x.fertig).length === 1;
  lpHaken(a); if (letzte) confetti(44);
}
const lpTageFuer = (a, p) => Array.from({ length: Math.min(LP_WEIT, daysBetween(p.heute, a.e.date)) }, (_, i) => iso(addDays(parseIso(p.heute), i)));
function lpSchiebe(a, p, t) { if (t === a.tag) return; p.d.tage[a.id] = t; p.d.fest[a.id] = 1; save(); renderLernplan(); toast(`Verschoben auf ${lpTagName(t, p.heute)}`); }
function lpAufgabeAuf(a, p) {
  const wahl = el('select', { onchange: (ev) => { dlg.close(); lpSchiebe(a, p, ev.target.value); } }, lpTageFuer(a, p).map((t) => el('option', { value: t, selected: t === a.tag }, `${lpTagName(t, p.heute)}, ${lpDatum(t)}`)));
  const dlg = npDialog(lpTitel(a), 'np-lernplan', el('div', { class: 'np-in lp-menue' }, el('button', { type: 'button', class: 'btn primary', onclick: () => { dlg.close(); lprAuf(a); } }, a.fertig ? 'Noch einmal machen' : `${a.tag === p.heute ? 'Loslegen' : 'Jetzt schon machen'}, ${a.min} Minuten`),
    el('button', { type: 'button', class: 'btn', onclick: () => { dlg.close(); lpAbhaken(a, p); } }, a.fertig ? 'Doch noch offen' : 'Als erledigt abhaken'), !a.fertig && el('label', {}, 'An einem anderen Tag', wahl)));
}
// Ziehen: mit der Maus sofort, mit dem Finger nach kurzem Halten, sonst ließe sich die Seite nicht mehr scrollen
function lpZiehen(k, a, p) {
  let x0, y0, geist = null, ziel = null, uhr = 0, zog = false; const frei = lpTageFuer(a, p);
  const los = () => { const r = k.getBoundingClientRect(); geist = k.cloneNode(true); geist.classList.add('lp-geist'); Object.assign(geist.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` }); document.body.append(geist); k.classList.add('weg'); zog = true; buzz(8); $$('.lp-woche [data-t]').forEach((s) => s.classList.toggle('zu', !frei.includes(s.dataset.t))); };
  const geh = (ev) => { if (!geist) { const weit = Math.hypot(ev.clientX - x0, ev.clientY - y0) > 8; if (!weit) return; if (ev.pointerType === 'mouse') los(); else { ende(); return; } }
    if (ev.clientY > innerHeight - 110) scrollBy(0, 14); else if (ev.clientY < 90) scrollBy(0, -14); // am Rand rollt die Seite mit
    geist.style.transform = `translate(${ev.clientX - x0}px, ${ev.clientY - y0}px)`; const s = document.elementsFromPoint(ev.clientX, ev.clientY).map((n) => n.closest('.lp-woche [data-t]')).find(Boolean); ziel?.classList.remove('ziel'); ziel = s && frei.includes(s.dataset.t) ? s : null; ziel?.classList.add('ziel'); };
  const halt = (ev) => { if (geist) ev.preventDefault(); };
  function ende(ev) { clearTimeout(uhr); removeEventListener('pointermove', geh); removeEventListener('pointerup', ende); removeEventListener('pointercancel', ende); k.removeEventListener('touchmove', halt); if (!geist) return; geist.remove(); geist = null; k.classList.remove('weg'); $$('.lp-woche [data-t]').forEach((s) => s.classList.remove('zu', 'ziel')); const t = ziel?.dataset.t; ziel = null; if (t && ev?.type === 'pointerup') lpSchiebe(a, p, t); }
  k.addEventListener('pointerdown', (ev) => { if (ev.button || geist) return; zog = false; x0 = ev.clientX; y0 = ev.clientY; if (ev.pointerType !== 'mouse') uhr = setTimeout(los, 280); addEventListener('pointermove', geh); addEventListener('pointerup', ende); addEventListener('pointercancel', ende); k.addEventListener('touchmove', halt, { passive: false }); });
  k.addEventListener('contextmenu', (ev) => ev.preventDefault());
  k.addEventListener('click', () => { if (zog) { zog = false; return; } lpAufgabeAuf(a, p); });
}
function lpKlotz(a, p) {
  const q = a.fertig && lpAnteil(a.e.erg?.[a.id]);
  const k = el('button', { type: 'button', class: `lp-klotz ${a.fertig ? 'fertig' : ''}`, style: `--f:${subjectColor(a.e.subject)};--m:${a.min}` }, el('b', {}, a.art === 'wdh' ? 'Großes Quiz' : a.t), el('span', {}, a.art === 'wdh' ? lpName(a.e) : `${lpModus(a)}${p.tests.length > 1 ? `, ${lpName(a.e)}` : ''}`), el('small', {}, a.fertig ? [uiIcon('check'), q ? `${q} richtig` : 'Geschafft'] : `${a.min} Min.`));
  if (a.fertig) k.addEventListener('click', () => lpAufgabeAuf(a, p)); else lpZiehen(k, a, p);
  return k;
}
function lpWoche(p) {
  const letzter = p.tests[p.tests.length - 1].date, seiten = Math.floor(daysBetween(p.heute, letzter) / 7); lpAb = Math.min(lpAb, seiten);
  const tage = Array.from({ length: 7 }, (_, i) => iso(addDays(parseIso(p.heute), lpAb * 7 + i))), min = lpSumme(tage.flatMap((t) => (p.tage[t] || []).filter((a) => !a.fertig))), std = Math.floor(min / 60);
  const blatt = (d, icon, name) => el('button', { type: 'button', class: 'nc-icon', disabled: lpAb + d < 0 || lpAb + d > seiten, 'aria-label': name, onclick: () => { lpAb += d; renderLernplan(); } }, uiIcon(icon));
  const war = p.aufgaben.filter((a) => a.fertig && a.tag && a.tag < p.heute).sort((a, b) => b.tag.localeCompare(a.tag)), e = p.tests.find((x) => x.id === lpWahl) || p.tests[0];
  return el('div', { class: 'lp-w' }, el('header', {}, el('h2', {}, lpAb ? `${lpDatum(tage[0])} bis ${lpDatum(tage[6])}` : 'Die nächsten 7 Tage'), el('p', {}, min ? `${std ? `${std} Std. ` : ''}${min % 60 ? `${min % 60} Min. ` : ''}lernen. Halte eine Aufgabe gedrückt und zieh sie auf einen anderen Tag.` : 'Hier ist nichts zu lernen.'), seiten > 0 && el('div', {}, blatt(-1, 'chevron-left', 'Woche davor'), blatt(1, 'chevron-right', 'Woche danach'))),
    el('ol', { class: 'lp-woche', lang: 'de' }, tage.map((t) => { const l = (p.tage[t] || []).slice().sort((a, b) => a.fertig - b.fertig || a.e.date.localeCompare(b.e.date)), test = p.tests.filter((x) => x.date === t), d = parseIso(t);
      return el('li', { class: t === p.heute ? 'heute' : '', 'data-t': t }, el('h3', {}, t === p.heute ? 'Heute' : DAY_SHORT[weekdayIndex(d)], el('small', {}, `${d.getDate()}.${d.getMonth() + 1}.`)), el('div', {}, test.map((x) => el('button', { type: 'button', class: 'lp-klotz test', onclick: () => viewTest(x) }, el('b', {}, lpWas(x)), el('span', {}, x.subject || ''))), l.map((a) => lpKlotz(a, p)), !l.length && !test.length && el('span', { class: 'lp-nix' }, 'Frei'))); })),
    el('div', { class: 'lp-unten' }, el('div', {}, p.tests.length > 1 && el('div', { class: 'lp-wahl', role: 'group', 'aria-label': 'Themen von' }, p.tests.map((x) => el('button', { type: 'button', 'aria-pressed': String(x === e), onclick: () => { lpWahl = x.id; renderLernplan(); } }, p.tests.some((y) => y !== x && lpName(y) === lpName(x)) ? `${lpName(x)} ${lpDatum(x.date)}` : lpName(x)))), lpThemen(e, p)),
      war.length > 0 && el('section', { class: 'lp-war' }, el('h2', {}, 'Schon geschafft'), el('ul', {}, war.slice(0, 12).map((a) => el('li', {}, el('button', { type: 'button', onclick: () => lpAufgabeAuf(a, p) }, el('b', {}, lpTitel(a)), el('span', {}, lpAnteil(a.e.erg?.[a.id]) || lpDatum(a.tag)))))))));
}

/* ---------- Themen: was noch wackelt, steht oben ---------- */
function lpThemen(e, p) {
  const themen = topicsOf(e).length ? [...new Set(p.aufgaben.filter((a) => a.e === e && a.art !== 'wdh').map((a) => a.t))] : [];
  if (!e.lerntage?.length) return el('section', { class: 'lp-karten' }, el('h2', {}, 'Mach einen richtigen Plan daraus'), el('p', {}, themen.length ? 'Sag, an wie vielen Tagen du lernen willst, dann passt er zu dir.' : 'Sag, was drankommt und an wie vielen Tagen du lernen willst.'), el('button', { type: 'button', class: 'btn primary', onclick: () => lpNeuAuf(e) }, 'Plan einstellen'));
  const l = themen.map((t) => ({ t, q: lpProzent(e, t), z: lpZettel(e, t) })).sort((a, b) => (a.q ?? 101) - (b.q ?? 101)), da = l.some((x) => x.q != null);
  return el('section', { class: 'lp-karten' }, el('h2', {}, 'Themen'), el('ul', {}, l.map(({ t, q, z }) => el('li', {}, el('button', { type: 'button', disabled: !z, onclick: () => z && themaAuf(z) }, el('b', {}, t), el('span', {}, q == null ? 'offen' : `${q} %`), q != null && el('i', { 'aria-hidden': 'true' }, el('i', { style: `width:${q}%` })))))),
    el('p', {}, da ? 'So viel Prozent der Fragen hattest du zuletzt richtig.' : 'Nach der ersten Lernrunde siehst du hier, wie viel Prozent du richtig hattest.'));
}

/* ---------- Seite ---------- */
function lpZeig(k) { lpAnsicht = k; lpAb = 0; renderLernplan(); scrollTo(0, 0); }
// Bei mehreren Tests erst fragen, welcher Plan gemeint ist
function lpAendern(p) {
  if (p.tests.length < 2) { lpnAendern(p.tests[0]); return; }
  const dlg = npDialog('Welchen Plan ändern?', 'np-lernplan', el('div', { class: 'np-in lpn-menue' }, p.tests.map((e) => el('button', { type: 'button', class: 'ui-row', onclick: () => { dlg.close(); lpnAendern(e); } }, el('span', { class: 'lpn-z' }, el('b', {}, lpName(e)), el('small', {}, `${lpWas(e)} am ${lpDatum(e.date)}`)), uiIcon('chevron-right')))));
}
function lpInhalt(p) {
  const reiter = (k, t) => el('button', { type: 'button', 'aria-pressed': String(lpAnsicht === k), onclick: () => lpZeig(k) }, t);
  return el('div', { class: 'lp' }, el('div', { class: 'lp-wahl' }, el('div', { role: 'group', 'aria-label': 'Ansicht' }, reiter('heute', 'Heute'), reiter('woche', 'Woche')), el('button', { type: 'button', onclick: () => lpAendern(p) }, 'Plan ändern'), el('button', { type: 'button', onclick: () => lpNeuAuf() }, 'Neuer Test')),
    lpAnsicht === 'woche' ? lpWoche(p) : el('div', { class: 'lp-heute' }, lpBlatt(p), lpRand(p)));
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
