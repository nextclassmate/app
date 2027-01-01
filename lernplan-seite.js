/* NextClassmate – Lernplan: die Übersicht, wenn der Plan läuft. „Heute“ zeigt, was jetzt dran ist, in Schritten zum Antippen, mit einem Regler für die Zeit und einer Frage zum Mitmachen. „Woche“ zeigt sieben Tage nebeneinander, Aufgaben lassen sich auf einen anderen Tag ziehen.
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
const lpModus = (a) => (a.probe ? 'Generalprobe' : a.art === 'wdh' ? 'Großes Quiz' : a.art === 'lernen' ? (a.z ? 'Lesen' : 'Nachlesen') : a.z ? `${lpLernweg(a) ? 'Spiel und ' : ''}${a.runde % 2 ? 'Quiz' : 'Aufgaben'}` : lpEigene(a.e, a.t).length ? 'Abfragen' : 'Üben');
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
  if (a.probe) return null; // die Generalprobe stellt ihre Fragen selbst zusammen
  if (lprPause?.id === a.id && lprPause.tag === todayIso()) return lprPause.l.slice(lprPause.n);
  const alt = lpVor.get(a.id), gilt = [todayIso(), a.min, a.e.fragen, a.e.karten];
  if (alt && gilt.every((x, i) => x === alt.gilt[i])) return alt.l;
  const neu = { gilt, l: null, e: a.e }; lpVor.set(a.id, neu);
  lprSchritte(a).then((l) => { neu.l = l; if (currentView === 'lernplan' && lpAnsicht === 'heute' && lpVor.get(a.id) === neu) renderLernplan(); }).catch(() => {}); // ohne Netz bleibt es bei der Aufgabe ohne Einzelheiten
  return null;
}
// Schritte zu Zeilen zusammenfassen. Die Minuten der Aufgabe verteilen sich nach der üblichen Dauer
const LP_DAUER = { lesen: 2.5, spiel: 4, quiz: 0.6, karte: 0.6, aufgabe: 1.5, karten: 4, eigen: 5 };
const LP_ZEILE = {
  lesen: (l) => ['Lesen', l.length > 1 ? `Lernzettel in ${l.length} Abschnitten` : 'Der Lernzettel zum Thema'],
  spiel: (l) => ['Spiel', LW.find((w) => w.id === l[0].w)?.stationen.find((s) => s.id === l[0].s)?.name || 'Eine Station aus dem Lernweg'],
  quiz: (l) => ['Quiz', `${wPl(l.length, 'Frage', 'Fragen')} zum Ankreuzen`],
  karte: (l) => ['Abfragen', `${wPl(l.length, 'Frage', 'Fragen')} aus dem Kopf`],
  aufgabe: (l) => ['Aufgaben', `${wPl(l.length, 'Aufgabe', 'Aufgaben')} zum Selberlösen`],
  karten: () => ['Eigene Fragen', 'Aufschreiben, was drankommen könnte'],
  eigen: (l) => ['Heft und Buch', l.length > 1 ? 'Nachlesen, ausprobieren, erklären' : l[0].titel],
};
const lpGruppe = (x) => (x.art === 'aufgabe' && (x.karte || x.eigen) ? 'karte' : x.art);
function lpZeilen(a, l) {
  const g = new Map(); for (const x of l) { const k = lpGruppe(x); g.set(k, [...(g.get(k) || []), x]); }
  const teile = [...g].map(([k, x]) => ({ t: LP_ZEILE[k](x), d: k === 'lesen' && a.z?.w ? a.z.w * x.length / x[0].n : LP_DAUER[k] * x.length })), alle = teile.reduce((s, x) => s + x.d, 0), pause = lprPause?.id === a.id, min = Math.max(teile.length, pause ? Math.min(a.min, Math.round(alle)) : a.min);
  teile.forEach((x) => { x.min = Math.max(1, Math.floor(min * x.d / alle)); }); // was beim Runden übrig bleibt, bekommt der längste Schritt
  const lang = teile.reduce((x, y) => (y.d > x.d ? y : x), teile[0]); if (lang) lang.min = Math.max(1, lang.min + min - teile.reduce((s, x) => s + x.min, 0));
  return teile.map((x, i) => ({ name: x.t[0], was: x.t[1], min: x.min, k: [...g.keys()][i] }));
}
const lpNaechster = (p) => Object.keys(p.tage).filter((t) => t > p.heute && p.tage[t].some((x) => !x.fertig)).sort()[0];
const lpAm = (t, p) => { const w = lpTagName(t, p.heute); return w === 'Morgen' ? 'morgen' : `am ${daysBetween(p.heute, t) < 7 ? w : lpDatum(t)}`; };
function lpBlatt(p) {
  const heute = p.tage[p.heute] || [], offen = heute.filter((a) => !a.fertig).sort((a, b) => (b.id === lprPause?.id) - (a.id === lprPause?.id) || a.e.date.localeCompare(b.e.date)), da = heute.filter((a) => a.fertig), a = offen[0];
  const geschafft = da.length > 0 && el('p', { class: 'lp-da' }, uiIcon('check'), `Schon geschafft: ${da.map((x) => { const q = lpAnteil(x.e.erg?.[x.id]); return `${lpTitel(x)}${q ? `, ${q} richtig` : ''}`; }).join('. ')}`);
  const ohne = !a && p.tests.find(lpOhneThemen);
  if (ohne) return el('section', { class: 'lp-blatt frei' }, el('div', {}, el('h2', {}, 'Was kommt dran?'), el('p', {}, `Wähl die Themen für ${lpName(ohne)} am ${lpDatum(ohne.date)}. Dann verteilt der Plan sie auf deine Tage.`), geschafft, el('button', { type: 'button', class: 'lp-los', onclick: () => lpNeuAuf(ohne) }, 'Themen auswählen')), nicoBild('denkt', { gross: true }));
  if (!a) {
    const n = lpNaechster(p), v = n && p.tage[n].find((x) => !x.fertig);
    return el('section', { class: 'lp-blatt frei' }, el('div', {}, el('h2', {}, da.length ? 'Für heute geschafft' : 'Heute hast du frei'), el('p', {}, n ? `Weiter geht es ${lpAm(n, p)} mit ${lpTitel(v)}.` : 'Dein Plan ist abgearbeitet. Viel Erfolg!'), v && el('button', { type: 'button', class: 'lp-los', onclick: () => lprAuf(v) }, 'Schon vorarbeiten')), nicoBild(da.length ? 'jubelt' : 'daumen', { gross: true }));
  }
  const l = offen.length === 1 ? lpSchritte(a) : null, zeilen = offen.length > 1 ? offen.map((x) => ({ name: lpModus(x), was: `${x.t}${p.tests.length > 1 ? `, ${lpName(x.e)}` : ''}`, min: x.min, auf: () => lprAuf(x) })) : (l?.length ? lpZeilen(a, l) : [{ name: lpModus(a), was: a.probe ? 'Mit Zeit und ohne Lösungen, danach übst du nur, was falsch war' : a.t, min: a.min }]).map((x) => ({ ...x, auf: () => lprAuf(a, x.k) }));
  const min = zeilen.reduce((s, x) => s + x.min, 0), wofuer = [...new Set(offen.map((x) => x.e))].map((e) => `${lpWas(e)} ${e.subject || ''}`.trim()).join(' und '), pause = lprPause?.id === a.id && lprPause.tag === p.heute;
  const schon = pause ? [...new Set(lprPause.l.slice(0, lprPause.n).map(lpGruppe))].filter((k) => !l?.some((x) => lpGruppe(x) === k)).map((k) => LP_ZEILE[k](lprPause.l.filter((x) => lpGruppe(x) === k))[0]) : [];
  return el('section', { class: 'lp-blatt' }, el('h2', {}, 'Heute ', el('span', { class: 'lp-min' }, min), ' Minuten'), el('p', { class: 'lp-fuer' }, offen.length > 1 ? wofuer : `${a.t}, ${wofuer}`),
    el('div', { class: 'lp-balken', 'aria-hidden': 'true' }, zeilen.map((x) => el('i', { style: `flex-grow:${x.min}` }))), !pause && lpRegler(p),
    el('ol', {}, schon.map((t) => el('li', { class: 'da' }, el('div', {}, uiIcon('check'), el('b', {}, t), el('span', {}, 'Erledigt')))), zeilen.map((x, i) => el('li', {}, el('button', { type: 'button', 'aria-label': `${x.name}, ${x.was}, ${x.min} Minuten. Damit anfangen`, onclick: x.auf, onpointerenter: () => lpZeigTeil(i), onpointerleave: () => lpZeigTeil(-1), onfocus: () => lpZeigTeil(i), onblur: () => lpZeigTeil(-1) }, el('i', { class: 'lp-punkt' }), el('b', {}, x.name), el('span', {}, x.was), el('small', {}, `${x.min} Min.`), uiIcon('chevron-right'))))), geschafft,
    el('button', { type: 'button', class: 'lp-los', onclick: () => lprAuf(a) }, pause ? 'Weitermachen' : 'Loslegen'));
}
const lpZeigTeil = (i) => $$('.lp-balken i').forEach((x, k) => x.classList.toggle('blass', i >= 0 && k !== i));

/* ---------- Wie viel Zeit ist heute? ---------- */
// Gilt nur für heute: d.zeit = { tag, je: Aufgabe → Minuten, von: verschobene Aufgabe → [Tag vorher, selbst verschoben] }
// Weniger Zeit kürzt die Runde und legt den Rest auf den nächsten Lerntag. Mehr Zeit holt Aufgaben der nächsten Tage vor, denn mehr Fragen als im Lernzettel gibt es nicht
const lpWenigst = (a) => (a.art === 'lernen' ? Math.min(a.min, lpFuenf((a.z?.w || 5) + 5)) : 5);
function lpZeitTeile(p, soll) {
  const d = p.d, von = (d.zeit?.tag === p.heute && d.zeit.von) || {}, roh = new Map(p.tests.flatMap(lpAufgaben).map((a) => [a.id, a.min]));
  const l = p.aufgaben.filter((a) => !a.fertig && a.tag).map((a) => ({ ...a, tag: von[a.id]?.[0] || a.tag, min: roh.get(a.id) || a.min })), ordnen = (x, y) => x.e.date.localeCompare(y.e.date) || (x.art === 'wdh') - (y.art === 'wdh');
  const alle = l.filter((a) => a.tag === p.heute).sort(ordnen), vor = l.filter((a) => a.tag > p.heute && a.art !== 'wdh' && (a.art === 'lernen' || d.fertig[a.vor])).sort((x, y) => x.tag.localeCompare(y.tag) || ordnen(x, y));
  const geplant = lpSumme(alle), rein = [], weg = [], her = []; let rest = soll;
  for (const a of alle) { const t = lpTage(a.e, d, p.heute).find((x) => x > p.heute), m = lpWenigst(a); if (rein.length && rest < m && t) weg.push([a.id, t]); else { rein.push(a); rest -= m; } }
  rest = soll - geplant; for (const a of vor) { if (rest < a.min) break; her.push([a.id, p.heute]); rein.push(a); rest -= a.min; }
  const je = {}; let uebrig = Math.min(soll, lpSumme(rein));
  rein.forEach((a, i) => { je[a.id] = Math.min(a.min, Math.max(lpWenigst(a), i === rein.length - 1 ? uebrig : Math.round(uebrig * a.min / lpSumme(rein.slice(i)) / 5) * 5)); uebrig -= je[a.id]; });
  return { je, weg, her, geplant, max: Math.min(90, geplant + lpSumme(vor)), min: Object.values(je).reduce((s, m) => s + m, 0) };
}
function lpZeitSetzen(p, soll) {
  const d = p.d, t = lpZeitTeile(p, soll);
  for (const [id, [tag, fest]] of Object.entries((d.zeit?.tag === p.heute && d.zeit.von) || {})) if (!d.fertig[id]) { d.tage[id] = tag; if (fest) d.fest[id] = 1; else delete d.fest[id]; }
  delete d.zeit; if (soll !== t.geplant) { d.zeit = { tag: p.heute, je: t.je, von: {} }; for (const [id, tag] of [...t.weg, ...t.her]) { d.zeit.von[id] = [d.tage[id], d.fest[id] || 0]; d.tage[id] = tag; d.fest[id] = 1; } }
  lpVor.clear(); save(); buzz(6); renderLernplan();
}
function lpRegler(p) {
  const ist = lpSumme((p.tage[p.heute] || []).filter((a) => !a.fertig)), { geplant, max } = lpZeitTeile(p, ist), sagt = el('p', { role: 'status' }); if (max <= 5) return null;
  const zahl = el('output', {}, `${ist} Min.`), regler = el('input', { type: 'range', min: 5, max, step: 5, value: ist, 'aria-label': 'So viel Zeit hast du heute' });
  const lauf = (soll) => {
    const t = lpZeitTeile(p, soll), w = t.weg.length, h = t.her.length; regler.style.setProperty('--v', (soll - 5) / (max - 5)); regler.setAttribute('aria-valuetext', `${t.min} Minuten`);
    sagt.textContent = w ? `${wPl(w, 'Aufgabe rückt', 'Aufgaben rücken')} auf deinen nächsten Lerntag.` : h ? `Du holst schon ${wPl(h, 'Aufgabe', 'Aufgaben')} von später vor.` : t.min < geplant ? 'Kurze Runde mit weniger Fragen.' : 'So ist es geplant.'; return t;
  }; lauf(ist);
  regler.addEventListener('input', () => { const t = lauf(+regler.value); zahl.textContent = `${t.min} Min.`; $('.lp-min').textContent = t.min; });
  regler.addEventListener('change', () => { lpZeitSetzen(p, lpZeitTeile(p, +regler.value).min); $('.lp-zeit input')?.focus({ preventScroll: true }); });
  return el('div', { class: 'lp-zeit' }, el('div', {}, el('b', {}, 'Wie viel Zeit hast du?'), zahl), regler, sagt);
}

/* ---------- Kurz testen: eine Frage direkt auf der Seite ---------- */
// Fragen aus den Lernzetteln der eigenen Tests. Die Antwort zählt wie in der Lernrunde (fragen am Test), Falsches kommt zuerst wieder
let lpBlitz = null; // { e, x, t: Titel, w: Antworten, sagt: gewählte Antwort, serie }
async function lpBlitzNeu(p, serie = 0) {
  const l = p.tests.flatMap((e) => [...new Set(topicsOf(e))].map((t) => ({ e, z: lpZettel(e, t) })).filter((x) => x.z)), dran = l.filter(({ e, z }) => Object.keys(e.fragen || {}).some((id) => id.startsWith(`${z.f}/${z.i}|`))), alt = lpBlitz?.x.id;
  for (const { e, z } of shuffle((dran.length ? dran : l).slice())) {
    const a = await lprLaden(z).catch(() => null), x = a && lprMix(lprPool(a, z).quiz.filter((q) => q.art === 'quiz' && q.id !== alt), e)[0];
    if (x) return { e: e.id, x, t: a.titel, w: shuffle(x.w.slice()), sagt: null, serie };
  }
  return null;
}
function lpTesten(p) {
  const box = el('section', { class: 'lp-test papier', 'aria-label': 'Kurz testen', hidden: true });
  const zeig = (fokus) => {
    const b = lpBlitz, e = b && p.tests.find((x) => x.id === b.e); box.hidden = !e; if (!e) return; const { x } = b, da = b.sagt != null, gut = b.sagt === x.x;
    const naechste = async () => { lpBlitz = await lpBlitzNeu(lpPlan(), b.serie); zeig(true); };
    box.classList.toggle('neu', !da); box.replaceChildren(...[el('header', {}, el('h2', {}, 'Kurz testen'), el('p', {}, b.t), b.serie > 1 && el('span', { class: 'lp-serie' }, `${b.serie} richtig hintereinander`)), el('h3', { tabindex: -1 }, wInline(x.q)),
      el('div', { class: 'lp-pa' }, b.w.map((t) => el('button', { type: 'button', disabled: da, class: `th-antwort ${da && t === x.x ? 'richtig' : ''} ${da && t === b.sagt && !gut ? 'falsch' : ''}`, onclick: () => {
        const ok = t === x.x; b.sagt = t; b.serie = ok ? b.serie + 1 : 0; e.fragen = { ...e.fragen, [x.id]: [ok ? 1 : 0, todayIso()] }; track('quiz', 1); save(); buzz(ok ? 10 : [20, 40, 20]); for (const v of lpVor.values()) if (v.e === e) v.gilt[2] = e.fragen;
        zeig(); $('.lp-rand')?.replaceWith(lpRand(lpPlan())); $('.lp-pf .btn', box).focus({ preventScroll: true });
      } }, wInline(t)))),
      el('div', { class: 'lp-pf' }, el('p', { role: 'status' }, !da ? 'Tippe auf eine Antwort.' : gut ? 'Richtig.' : 'Noch nicht. Die richtige Antwort ist grün, die Frage kommt wieder.'), da && el('button', { type: 'button', class: 'btn primary', onclick: naechste }, 'Nächste Frage'))].filter(Boolean));
    if (fokus) $('h3', box).focus({ preventScroll: true });
  };
  if (lpBlitz && p.tests.some((e) => e.id === lpBlitz.e)) zeig(); else lpBlitzNeu(p).then((b) => { lpBlitz = b; if (box.isConnected) zeig(); }).catch(() => {});
  return box;
}
// Daneben: wie lange noch, wie viel sitzt, was danach kommt
function lpRand(p) {
  const zahl = (n, was, t) => el('div', { class: 'lp-zahl' }, el('b', {}, n, was && el('small', {}, was)), el('p', {}, t)), ohne = p.tests.find((e) => !e.lerntage?.length && !(lpOhneThemen(e) && !(p.tage[p.heute] || []).some((x) => !x.fertig))), e = p.tests[0], q = lpProzent(e), tage = (x) => { const n = daysBetween(p.heute, x.date); return n === 1 ? '1 Tag' : `${n} Tage`; };
  const eng = p.tests.find((x) => x.lerntage?.length && lpSumme((p.tage[p.heute] || []).filter((a) => a.e === x && !a.fertig)) > (x.min || 30) + 15);
  const abend = p.tests.find((x) => daysBetween(p.heute, x.date) === 1 && drThemen(x).some(snPasst)); // alles an einem Abend (abend.js)
  const danach = Object.keys(p.tage).filter((t) => t > p.heute && p.tage[t].some((a) => !a.fertig)).sort().slice(0, 3);
  return el('aside', { class: 'lp-rand' },
    p.tests.length > 1 ? el('section', {}, el('h3', {}, 'Deine Tests'), el('ul', {}, p.tests.map((x) => { const y = lpProzent(x); return el('li', {}, el('button', { type: 'button', onclick: () => lpnAendern(x) }, el('b', {}, lpName(x)), el('span', {}, `${tage(x)}${y == null ? '' : `, ${y} %`}`))); })), p.tests.some((x) => lpProzent(x) != null) && el('p', {}, 'Prozent der Fragen, die du zuletzt richtig hattest.'))
      : el('section', {}, zahl(...tage(e).split(' ').map((x, i) => (i ? ` ${x}` : x)), `bis ${lpName(e)} am ${parseIso(e.date).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}`), q != null && zahl(q, ' %', 'der Fragen hattest du zuletzt richtig')),
    lpcHat(e) && !lpProbeHeute(e, p) && (e.probe || tage(e) === '1 Tag' || daysBetween(p.heute, e.date) <= 3) && el('section', {}, el('h3', {}, 'Generalprobe'), el('p', { class: 'lp-hin' }, e.probe ? `Zuletzt ${lpAnteil(e.probe)} richtig.${lpWackelt(e) ? ` ${wPl(lpWackelt(e), 'Frage wackelt', 'Fragen wackeln')} noch.` : ''}` : 'Teste dich mit Zeit, wie in der echten Arbeit.'), e.probe && lpWackelt(e) ? el('button', { type: 'button', class: 'lp-link', onclick: () => lpFalschesUeben(e) }, 'Nur Falsches üben') : el('button', { type: 'button', class: 'lp-link', onclick: () => lpProbeAuf(e) }, e.probe ? 'Noch einmal machen' : 'Generalprobe machen')),
    abend && el('section', {}, el('h3', {}, 'Wenig Zeit?'), el('p', { class: 'lp-hin' }, `${lpName(abend)} ist schon morgen. Der kurze Plan nimmt aus jedem Thema nur das Wichtigste, mit Check am Anfang und Probetest am Ende.`), el('button', { type: 'button', class: 'lp-link', onclick: () => abAusTest(abend) }, 'Kurzen Plan machen')),
    eng && el('section', {}, el('p', { class: 'lp-hin' }, 'Heute ist es mehr als geplant, weil etwas liegen geblieben ist.'), el('button', { type: 'button', class: 'lp-link', onclick: () => lpNeuAuf(eng, 'tage') }, 'Lerntage ändern')),
    danach.length > 0 && el('section', {}, el('h3', {}, 'Danach'), el('dl', {}, danach.map((t) => { const l = p.tage[t].filter((a) => !a.fertig); return el('div', {}, el('dt', {}, daysBetween(p.heute, t) < 7 ? lpTagName(t, p.heute) : lpDatum(t)), el('dd', {}, l.length > 1 ? `${l[0].t} und ${l.length - 1} mehr` : l[0].art === 'wdh' ? lpModus(l[0]) : l[0].t)); })), el('button', { type: 'button', class: 'lp-link', onclick: () => lpZeig('woche') }, 'Ganze Woche ansehen')),
    ohne && el('section', {}, el('p', { class: 'lp-hin' }, `Für ${lpName(ohne)} fehlen noch deine ${lpOhneThemen(ohne) ? 'Themen' : 'Lerntage'}.`), el('button', { type: 'button', class: 'lp-link', onclick: () => lpNeuAuf(ohne) }, 'Plan einstellen')));
}

/* ---------- Woche: sieben Tage nebeneinander, je länger die Aufgabe, desto höher ---------- */
// Einmal alles für heute abgehakt: Konfetti, aber nur in dem Moment
function lpAbhaken(a, p) {
  const heute = p.tage[p.heute] || [], letzte = !a.fertig && a.tag === p.heute && heute.filter((x) => !x.fertig).length === 1;
  lpHaken(a); if (letzte) confetti(44);
}
const lpTageFuer = (a, p) => Array.from({ length: Math.min(LP_WEIT, daysBetween(p.heute, a.e.date)) }, (_, i) => iso(addDays(parseIso(p.heute), i)));
function lpSchiebe(a, p, t) { if (t === a.tag) return; p.d.tage[a.id] = t; p.d.fest[a.id] = 1; delete p.d.zeit?.von[a.id]; save(); lpGleiten(renderLernplan); toast(`Verschoben auf ${lpTagName(t, p.heute)}`); }
function lpAufgabeAuf(a, p) {
  const wahl = el('select', { onchange: (ev) => { dlg.close(); lpSchiebe(a, p, ev.target.value); } }, lpTageFuer(a, p).map((t) => el('option', { value: t, selected: t === a.tag }, `${lpTagName(t, p.heute)}, ${lpDatum(t)}`)));
  const dlg = npDialog(lpTitel(a), 'np-lernplan', el('div', { class: 'np-in lp-menue' }, el('button', { type: 'button', class: 'btn primary', onclick: () => { dlg.close(); lprAuf(a); } }, a.fertig ? 'Noch einmal machen' : `${a.tag === p.heute ? 'Loslegen' : 'Jetzt schon machen'}, ${a.min} Minuten`),
    el('button', { type: 'button', class: 'btn', onclick: () => { dlg.close(); lpAbhaken(a, p); } }, a.fertig ? 'Doch noch offen' : 'Als erledigt abhaken'), !a.fertig && el('label', {}, 'An einem anderen Tag', wahl)));
}
// Nach einer Änderung gleiten die Aufgaben an ihren neuen Platz, so sieht man, was sich verschiebt
function lpGleiten(tun) {
  const wo = new Map($$('.lp-klotz[data-id]').map((k) => [k.dataset.id, k.getBoundingClientRect()])); tun(); if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (const k of $$('.lp-klotz[data-id]')) { const a = wo.get(k.dataset.id), b = k.getBoundingClientRect(); if (!a) k.animate([{ opacity: 0, transform: 'scale(.9)' }, {}], { duration: 260, easing: 'ease-out' }); else if (Math.hypot(a.left - b.left, a.top - b.top) > 2) k.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, {}], { duration: 380, easing: 'cubic-bezier(.2, .8, .2, 1)' }); }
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
  const k = el('button', { type: 'button', class: `lp-klotz papier ${a.fertig ? 'fertig' : ''}`, 'data-id': a.id, style: `--f:${subjectColor(a.e.subject)};--m:${a.min}` }, el('b', {}, a.art === 'wdh' ? lpModus(a) : a.t), el('span', {}, a.art === 'wdh' ? lpName(a.e) : `${lpModus(a)}${p.tests.length > 1 ? `, ${lpName(a.e)}` : ''}`), el('small', {}, a.fertig ? [uiIcon('check'), q ? `${q} richtig` : 'Geschafft'] : `${a.min} Min.`));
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
  return el('section', { class: 'lp-karten papier' }, el('h2', {}, 'Themen'), el('p', {}, 'Tippe auf ein Thema und sag, wie gut du es kannst. Der Plan passt sich sofort an.'), el('ul', {}, l.map(({ t, q, z }) => { const auf = lpOffen === `${e.id}|${t}`; return el('li', { class: auf ? 'auf' : '' }, el('button', { type: 'button', 'aria-expanded': String(auf), onclick: () => { lpOffen = auf ? '' : `${e.id}|${t}`; renderLernplan(); lpThemaFokus(t); } }, el('b', {}, t), el('span', {}, q == null ? 'offen' : `${q} %`), uiIcon('chevron-down'), q != null && el('i', { 'aria-hidden': 'true' }, el('i', { style: `width:${q}%` }))), auf && lpThemaAuf(e, t, z, p)); })),
    el('p', {}, da ? 'So viel Prozent der Fragen hattest du zuletzt richtig.' : 'Nach der ersten Lernrunde siehst du hier, wie viel Prozent du richtig hattest.'),
    lpcHat(e) && el('div', { class: 'lp-tun' }, el('button', { type: 'button', class: 'btn', onclick: () => lpCheckPlan(e) }, 'Start-Check'), el('button', { type: 'button', class: 'btn', onclick: () => lpProbeAuf(e) }, 'Generalprobe')));
}
let lpOffen = ''; // aufgeklapptes Thema („Test|Thema“)
const lpThemaFokus = (t) => [...$$('.lp-karten li > button')].find((x) => $('b', x).textContent === t)?.focus({ preventScroll: true });
function lpThemaAuf(e, t, z, p) {
  const offen = p.aufgaben.filter((a) => a.e === e && a.t === t && !a.fertig && a.tag).sort((a, b) => a.tag.localeCompare(b.tag)), k = LP_FAKTOR[e.stand?.[t]] ? e.stand[t] : 1;
  const wahl = el('div', { class: 'lpr-wie', role: 'group', 'aria-label': `Wie gut kannst du ${t}?` }, LP_STAND.map((x, i) => el('button', { type: 'button', 'aria-pressed': String(i === k), onclick: () => { buzz(6); lpStand(e, t, i); } }, el('span', { 'aria-hidden': 'true' }, [0, 1, 2].map((n) => el('i', { class: n <= i ? 'da' : '' }))), x)));
  return el('div', { class: 'lp-auf' }, wahl, el('p', { role: 'status' }, offen.length ? `Kommt noch ${offen.length === 1 ? 'einmal' : `${offen.length}-mal`} dran, ${offen.length > 1 ? 'zuerst ' : ''}${offen[0].tag === p.heute ? 'heute' : lpAm(offen[0].tag, p)}. ${lpSumme(offen)} Minuten${offen.length > 1 ? ' insgesamt' : ''}.` : topicsOf(e).length > 1 ? 'Kommt noch in der Wiederholung dran.' : 'Dieses Thema hast du durch.'),
    el('div', { class: 'lp-tun' }, offen.length > 0 && el('button', { type: 'button', class: 'btn primary', onclick: () => lprAuf(offen[0]) }, 'Jetzt üben'), z && el('button', { type: 'button', class: 'btn', onclick: () => themaAuf(z) }, 'Lernzettel lesen')));
}
// Selbst eingeschätzt: Noch nicht geübte Runden verteilen sich neu, selbst verschobene bleiben
function lpStandSetzen(e, t, k) { e.stand = { ...e.stand, [t]: k }; const d = lpDaten(); for (const id of Object.keys(d.tage)) if (id.startsWith(`${e.id}|${t}|u`) && !d.fertig[id] && !d.fest[id]) delete d.tage[id]; }
function lpStand(e, t, k) {
  lpStandSetzen(e, t, k); save(); lpGleiten(renderLernplan); $('.lp-auf [aria-pressed="true"]')?.focus({ preventScroll: true });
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
    lpAnsicht === 'woche' ? lpWoche(p) : el('div', { class: 'lp-heute' }, el('div', {}, lpBlatt(p), lpoBlaetter(p), lpTesten(p), lpfKarte()), lpRand(p)));
}
function renderLernplan() {
  const box = $('#lernplan-main');
  if (!wk.index && !wk.fail) { box.replaceChildren(wSkeleton()); wIndex().catch(() => {}).then(() => currentView === 'lernplan' && renderLernplan()); return; }
  const p = lpPlan();
  box.replaceChildren(lpRueckKarte() || '', p.tests.length ? lpInhalt(p) : el('div', { class: 'lp-leer' }, el('div', {}, el('h2', {}, 'Wann schreibst du?'), el('p', {}, 'Sag, was drankommt und an wie vielen Tagen du lernen willst. Der Plan verteilt alles und rückt nach, wenn du mal nicht dazu kommst.'), el('button', { type: 'button', class: 'btn', onclick: () => lpNeuAuf() }, lpnMerk ? 'Weiter eingeben' : 'Lernplan erstellen')), nicoBild('zeigt')), ...(p.tests.length ? [] : [lpfKarte(), lpProbe()]));
}

/* ---------- Vorschau, solange es noch keinen Plan gibt: ein Quiz und ein Plan zum Ausprobieren ---------- */
const LP_PROBE = [['Was brauchen Pflanzen für die Fotosynthese?', 'Licht, Wasser und Kohlenstoffdioxid', 'Sauerstoff und Traubenzucker', 'Nur Erde und Dünger'], ['Was entsteht bei der Fotosynthese?', 'Traubenzucker und Sauerstoff', 'Kohlenstoffdioxid und Wasser', 'Stickstoff und Licht'], ['Wo läuft die Fotosynthese ab?', 'In den Chloroplasten', 'Im Zellkern', 'In den Wurzelhaaren']];
const LP_PROBE_TAGE = [['Mo', 'l', 'Lesen: Fotosynthese', 0], ['Di', 'u', 'Quiz: Fotosynthese', 0], ['Mi', 'u', 'Aufgaben: Fotosynthese', 1], ['Do', 'u', 'Quiz: Fotosynthese', 2], ['Fr', 'w', 'Generalprobe: Alle Themen', 0]]; // letzter Wert: ab wann der Tag dabei ist (0 immer, 1 außer bei „Kann ich“, 2 nur bei „Schwer“)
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
