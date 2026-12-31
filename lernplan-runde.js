/* NextClassmate – Lernplan: die geführte Runde. „Los geht’s“ führt durch alles, was heute dran ist: lesen, Fragen, Aufgaben, und am Ende sagt man, wie es lief.
   Daraus lernt der Plan: Was schwer war, kommt noch einmal dran, was sitzt, seltener. Eigene Themen ohne Lernzettel bekommen drei Schritte für Heft und Buch.
   Texte, Fragen und Aufgaben kommen aus den Lernzetteln (wissen.js, themen.js, schnell.js). Lädt nach lernplan-seite.js, Aussehen in lernplan.css.
   Am Test merkt sich die Runde fragen („fach/thema|Frage“ → [1 richtig oder 0 falsch, Tag]), erg (Aufgabe → [richtig, gefragt, Tag]), mehr (Thema → zusätzliche Runden) und karten (eigenes Thema → selbst geschriebene Fragen mit Antwort). */
'use strict';

const LPR_EIGEN = [['book-open', 'Lies nach', 'Schlag dein Heft oder Buch auf und lies alles zu diesem Thema. Schreib dir drei Dinge auf, die du dir merken willst.'],
  ['pencil', 'Probier es selbst', 'Klapp das Heft zu. Lös zwei Aufgaben aus dem Unterricht noch einmal, ohne nachzusehen.'],
  ['message-circle', 'Erklär es laut', 'Erzähl das Thema jemandem oder dir selbst, als würdest du es zum ersten Mal erklären. Wo du stockst, schaust du noch einmal nach.']];
let lprPause = null; // angefangene Aufgabe von heute

// Zuerst, was falsch war, dann Neues, zuletzt, was schon saß, davon das Älteste zuerst
const lprRang = (e, x) => { const f = lpFrage(e, x.id); return !f ? 1 : f.gut ? 2 : 0; };
const lprMix = (l, e) => shuffle(l).sort((x, y) => lprRang(e, x) - lprRang(e, y) || (lpFrage(e, x.id)?.tag || '').localeCompare(lpFrage(e, y.id)?.tag || ''));
// Was schon saß, kommt nur dazu, wenn sonst zu wenig da ist, und dann schwerer: ohne Auswahl
const lprOhne = (x) => ({ art: 'aufgabe', karte: true, k: x.k, q: x.k, a: x.vor ? x.q : x.x, id: x.id, von: x.von });
const lprNimm = (l, e, n, min) => { const m = lprMix(l, e), offen = m.filter((x) => lprRang(e, x) < 2).slice(0, n); return [...offen, ...m.filter((x) => lprRang(e, x) === 2).slice(0, Math.max(0, min - offen.length))].map((x) => (x.art === 'quiz' && lprRang(e, x) === 2 ? lprOhne(x) : x)); };
const lprPool = (a, z) => ({ quiz: thSchritte(a).map((f) => ({ ...f, id: `${z.f}/${z.i}|${f.k}`, von: a.titel })), auf: a.aufgaben.map((x) => ({ art: 'aufgabe', q: x.q, a: x.a, id: `${z.f}/${z.i}|${x.q}`, von: a.titel })) });
// Eigene Fragen zu Themen, die es bei uns nicht gibt, und Karten aus dem Fehler-Check (lernplan-fehler.js): Der Plan fragt sie später ab
const lprEigene = (e, t) => [...lpEigene(e, t), ...lpfKarten(e.subject, t)].map(([q, a]) => ({ art: 'aufgabe', eigen: true, q, a, id: `${t}|${q}`, von: t }));
async function lprLaden(z) { const a = (await wFile(z.f)).find((x) => x.id === z.i); if (a) await wNeeds(a); return a; }
// Die Schritte einer Aufgabe, so viele Fragen und Aufgaben, wie in die geplante Zeit passen
async function lprSchritte(b) { const l = await lprGrund(b); return typeof ltRunde === 'function' ? ltRunde(b, l) : l; } // zum Lerntyp passend (lerntyp.js)
async function lprGrund(b) {
  const lesen = (a) => snAbschnitte(a).map((t, i, l) => ({ art: 'lesen', t, i, n: l.length, von: a.titel })), tipps = LPR_EIGEN.map(([icon, titel, text]) => ({ art: 'eigen', icon, titel, text }));
  const eigen = () => { const k = lprMix(lprEigene(b.e, b.t), b.e); return b.art === 'ueben' && k.length ? [...k, ...tipps.slice(1)] : b.art === 'wdh' ? tipps.slice(1) : [...(b.art === 'lernen' ? tipps.slice(0, 1) : []), { art: 'karten' }, tipps[1], ...(b.art === 'lernen' ? tipps.slice(2) : [])]; };
  if (b.art === 'wdh') {
    const l = (await Promise.all([...new Set(topicsOf(b.e))].map((t) => lpZettel(b.e, t)).filter(Boolean).map(async (z) => { const a = await lprLaden(z); return a && lprPool(a, z); }))).filter(Boolean);
    for (const t of new Set(topicsOf(b.e))) { const k = lprEigene(b.e, t); if (k.length) l.push({ quiz: [], auf: k, eigen: true }); } if (!l.length) return eigen();
    const je = Math.max(2, Math.floor(b.min / 0.9 / l.length)), out = l.flatMap((p) => [...lprNimm(p.quiz, b.e, Math.ceil(je * 0.75), 3), ...lprNimm(p.auf, b.e, p.eigen ? je : Math.max(1, Math.floor(je * 0.25)), 1)]);
    return shuffle(out).slice(0, 24);
  }
  const a = b.z && await lprLaden(b.z); if (!a) return eigen();
  // Aus dem Lernweg die nächste offene Station, danach eine beliebige. Die bewegte Erklärung kommt vor dem Lesen
  const weg = lpLernweg(b), st = weg && (lwDran(weg) || shuffle(weg.stationen.filter((s) => !s.film && !s.zeit))[0]), spiel = st ? [{ art: 'spiel', w: weg.id, s: st.id }] : [];
  const p = lprPool(a, b.z), rest = Math.max(4, b.min - (b.art === 'lernen' ? b.z.w : 0) - (st ? 4 : 0)), teil = b.art === 'lernen' ? 0.5 : b.runde % 2 ? 0.8 : 0.25; // so viel der Zeit gehört den Fragen
  const auf = lprNimm(p.auf, b.e, Math.max(1, Math.min(8, Math.round(rest * (1 - teil) / 1.5))), teil < 0.5 ? 3 : 1), quiz = lprNimm(p.quiz, b.e, Math.max(3, Math.min(20, Math.round(rest * teil / 0.5))), teil < 0.5 ? 2 : 5);
  const eigene = b.art === 'ueben' ? lprMix(lprEigene(b.e, b.t), b.e).slice(0, 4) : [];
  return [...eigene, ...(st?.film ? spiel : []), ...(b.art === 'lernen' ? lesen(a) : []), ...(st?.film ? [] : spiel), ...(teil < 0.5 ? [...auf, ...quiz] : [...quiz, ...auf])];
}

// Der Rahmen über der ganzen Seite: oben Name und Fortschritt, in der Mitte der Inhalt, unten die Knöpfe. Auch für lernplan-check.js
function lprRahmen(name, schliessen) {
  const davor = document.activeElement, offen = document.body.classList.contains('lpn-offen'), ball = el('i', { class: 'lpr-ball' }), bahn = el('div', { class: 'lpr-bahn', role: 'progressbar', 'aria-label': 'Fortschritt', 'aria-valuemin': 0 }, el('i'), ball, uiIcon('flag')), kopf = el('b'), art = el('span'), mitte = el('div', { class: 'lpr-mitte' }), fuss = el('footer', { class: 'lpr-fuss' });
  const box = el('div', { class: 'lpr', role: 'dialog', 'aria-modal': 'true', 'aria-label': name }, el('header', { class: 'lpr-oben' }, el('button', { type: 'button', class: 'nc-icon', 'aria-label': `${name} schließen`, onclick: () => schliessen() }, uiIcon('x')), el('div', {}, el('p', {}, kopf, art), bahn)), mitte, fuss);
  const draussen = [...document.body.children].filter((x) => !x.inert && x.id !== 'toast' && !/^(SCRIPT|STYLE)$/.test(x.nodeName)), taste = (ev) => { if (ev.key === 'Escape' && !ev.defaultPrevented && !$('dialog[open]')) { ev.preventDefault(); schliessen(); } };
  document.body.classList.add('lpn-offen'); draussen.forEach((x) => { x.inert = true; }); addEventListener('keydown', taste); document.body.append(box); let da = true;
  return { box, kopf, art, mitte, fuss, offen: () => da,
    stand: (n, von) => { bahn.style.setProperty('--p', von ? n / von : 0); bahn.setAttribute('aria-valuemax', von); bahn.setAttribute('aria-valuenow', n); },
    zeig: (cls, inhalt, knoepfe) => { box.dataset.art = cls; mitte.replaceChildren(...inhalt.filter(Boolean)); fuss.replaceChildren(...knoepfe.filter(Boolean)); mitte.scrollTop = 0; const h = $('h1, h2', mitte); h?.setAttribute('tabindex', '-1'); h?.focus({ preventScroll: true }); },
    weg: (sofort) => { if (!da) return; da = false; if (!offen) document.body.classList.remove('lpn-offen'); draussen.forEach((x) => { x.inert = false; }); removeEventListener('keydown', taste); box.classList.add('zu'); if (sofort) box.remove(); else { setTimeout(() => box.remove(), 260); setTimeout(() => { if (!$('.lpr:not(.zu)') && davor?.isConnected) davor.focus({ preventScroll: true }); }); } } };
}

// ab: damit anfangen (Gruppe aus lpZeilen), der Rest kommt danach. fest: genau diese Schritte
async function lprAuf(b, ab, fest) {
  if ($('.lpr:not(.zu)') || !b) return; if (b.probe && !fest) { lpProbeAuf(b.e, b); return; }
  let l = [], n = 0, erg = [], sek = 0, tipp = Date.now(), laeuft = true;
  const { box, kopf, art, mitte, fuss, stand: fort, zeig, weg } = lprRahmen('Lernrunde', () => zu(true));
  for (const k of ['pointerdown', 'keydown', 'wheel', 'touchmove']) box.addEventListener(k, () => { tipp = Date.now(); }, { passive: true });
  const uhr = setInterval(() => { if (!document.hidden && Date.now() - tipp < 90000) sek++; }, 1000);
  const zeit = () => { const m = Math.floor(sek / 60); if (m) { track('focusMin', m); sek -= m * 60; save(); } return m; };
  function zu(merken) {
    if (!laeuft) return; laeuft = false; clearInterval(uhr); if (!zeit()) save(); if (merken && !b.frei && n > 0 && n < l.length) lprPause = { id: b.id, tag: todayIso(), l, n, erg };
    weg(); render();
  }
  const knopf = (t, tun, cls = 'primary') => el('button', { type: 'button', class: `btn ${cls}`, onclick: tun }, t);
  const stand = () => { fort(n, l.length); kopf.textContent = b.t; art.textContent = { lesen: 'Lesen', quiz: 'Quiz', aufgabe: l[n]?.karte || l[n]?.eigen ? 'Abfragen' : 'Aufgaben', spiel: 'Spiel', karten: 'Eigene Fragen', eigen: 'Heft und Buch', typ: 'Für dich' }[l[n]?.art] || ''; };
  const weiter = () => { n++; stand(); if (n >= l.length) ende(); else schritt(); };
  const merk = (x, gut) => { if (x.nochmal) return; if (!x.zurueck) erg.push({ x, gut }); b.e.fragen = { ...b.e.fragen, [x.id]: [gut ? 1 : 0, todayIso()] }; if (!gut) l.push({ ...x, w: x.w && shuffle(x.w.slice()), nochmal: true }); };

  function schritt() {
    const x = l[n]; stand();
    if (x.art === 'lesen') { const k = el('div', { class: 'w-body' }); k.append(...wHtml(x.t)); return zeig('lesen', [x.n > 1 && el('p', { class: 'lpr-was' }, `Abschnitt ${x.i + 1} von ${x.n}`), k], [['lesen', 'spiel'].includes(l[n - 1]?.art) && knopf('Zurück', () => { n--; schritt(); }, ''), knopf(l[n + 1]?.art === 'lesen' ? 'Weiter' : 'Verstanden, jetzt üben', weiter)]); }
    if (x.art === 'eigen' || x.art === 'typ') return zeig('eigen', [el('div', { class: 'lpr-eigen' }, el('span', {}, uiIcon(x.icon)), el('h1', {}, x.titel), el('p', {}, x.text)), x.art === 'eigen' && lpoRunde(b)], [knopf(x.knopf || 'Erledigt', weiter)]);
    if (x.art === 'karten') return kartenSeite();
    if (x.art === 'spiel') return spielSeite(x);
    const was = el('p', { class: 'lpr-was' }, x.nochmal ? 'Noch einmal' : x.zurueck ? `Kurz zurück: ${x.von}` : b.art === 'wdh' ? x.von : x.eigen ? 'Deine Frage' : x.vor ? x.vor : x.karte ? 'Weißt du es noch?' : x.art === 'quiz' ? 'Frage' : 'Aufgabe');
    if (x.art === 'quiz') {
      const tasten = x.w.map((t) => el('button', { type: 'button', class: 'th-antwort', onclick: (ev) => {
        const gut = t === x.x; merk(x, gut); buzz(gut ? 10 : [20, 40, 20]); tasten.forEach((k, i) => { k.disabled = true; if (x.w[i] === x.x) k.classList.add('richtig'); }); if (!gut) ev.currentTarget.classList.add('falsch');
        box.classList.toggle('hopp', gut); setTimeout(() => box.classList.remove('hopp'), 600); fuss.replaceChildren(el('b', { role: 'status' }, gut ? 'Richtig' : x.nochmal ? 'Die richtige Antwort ist grün.' : 'Noch nicht. Die Frage kommt gleich noch einmal.'), knopf('Weiter', weiter)); fuss.lastChild.focus({ preventScroll: true });
      } }, wInline(t)));
      return zeig('quiz', [was, el('h1', {}, wInline(x.q)), el('div', { class: 'lpr-antworten' }, tasten)], [el('p', {}, 'Tippe auf eine Antwort.')]);
    }
    const q = el('div', { class: 'w-q' }), s = el('div', { class: 'w-a', hidden: true }), sag = (gut) => { merk(x, gut); weiter(); }; if (x.karte) { q.className = ''; q.append(el('h1', {}, wInline(x.q))); s.append(el('p', {}, wInline(x.a))); } else if (x.eigen) { q.append(el('p', {}, x.q)); s.append(el('p', {}, x.a)); } else { q.append(...wHtml(x.q)); s.append(...wHtml(x.a)); }
    zeig('aufgabe', [was, q, s], [el('p', {}, x.karte || x.eigen ? 'Sag es erst selbst, laut oder im Kopf.' : 'Lös sie erst selbst, im Kopf oder auf Papier.'), knopf(x.karte || x.eigen ? 'Antwort zeigen' : 'Lösung zeigen', () => { s.hidden = false; fuss.replaceChildren(knopf('Noch nicht', () => sag(false), ''), knopf(x.karte || x.eigen ? 'Wusste ich' : 'Hatte ich richtig', () => sag(true))); s.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); })]);
  }

  // Eine Station aus dem Lernweg, sie läuft über der Runde und kehrt hierher zurück
  function spielSeite(x) {
    const w = LW.find((y) => y.id === x.w), s = w?.stationen.find((y) => y.id === x.s); if (!s) return weiter();
    const los = () => lwSpielen(w, s, { box, zu: () => $('.primary', fuss)?.focus({ preventScroll: true }), fertig: (gut, alle) => { for (let i = 0; i < alle; i++) erg.push({ spiel: true, gut: i < gut }); weiter(); } });
    return zeig('spiel', [el('div', { class: 'lpr-spiel' }, lwBild(w), el('p', { class: 'lpr-was' }, s.film ? 'Bewegte Erklärung' : 'Spiel'), el('h1', {}, s.name), el('p', {}, s.start))], [knopf('Überspringen', weiter, ''), knopf(s.film ? 'Ansehen' : 'Spielen', los)]);
  }

  // Selbst Fragen aufschreiben. Gemerkt wird schon beim Tippen, gefragt gleich danach und an den nächsten Tagen
  function kartenSeite() {
    const t = b.t, liste = el('ol', { class: 'lpr-karten' }), alle = () => [...liste.children].map((li) => $$('input', li).map((i) => i.value.trim())).filter(([q, a]) => q && a), los = knopf('Weiter', () => { const k = lprMix(lprEigene(b.e, t), b.e); l.splice(n + 1, 0, ...k); save(); weiter(); });
    const merke = () => { const k = alle(); b.e.karten = { ...b.e.karten, [t]: k }; if (!k.length) delete b.e.karten[t]; los.textContent = k.length ? `Mit ${wPl(k.length, 'Frage', 'Fragen')} üben` : 'Ohne Fragen weiter'; };
    const feld = (name, wert) => el('input', { type: 'text', maxlength: 200, placeholder: name, 'aria-label': name, value: wert || '', autocomplete: 'off', oninput: merke, onchange: save });
    const zeile = ([q, a] = []) => liste.append(el('li', {}, feld('Frage', q), feld('Antwort', a)));
    lpEigene(b.e, t).forEach(zeile); while (liste.children.length < 3) zeile(); merke();
    zeig('karten', [el('h1', {}, 'Schreib dir Fragen auf'), el('p', { class: 'lpr-folge' }, 'Was könnte im Test drankommen? Der Plan fragt dich gleich danach und an den nächsten Tagen wieder.'), liste, el('button', { type: 'button', class: 'btn', onclick: () => { if (liste.children.length < 20) { zeile(); $('input', liste.lastChild).focus(); } } }, uiIcon('plus'), 'Noch eine Frage')], [los]);
  }

  // Ergebnis der letzten Runde zu diesem Thema, zum Vergleich
  const letztes = () => Object.entries(b.e.erg || {}).filter(([id]) => id !== b.id && id.startsWith(`${b.e.id}|${b.art === 'wdh' ? '|' : `${b.t}|`}`)).map(([, x]) => x).sort((x, y) => y[2].localeCompare(x[2]))[0];
  /* Wie lief es? Der Plan passt sich gleich an */
  function ende() {
    lprPause = null; const gut = erg.filter((x) => x.gut).length, q = erg.length ? gut / erg.length : 0.6, vorher = letztes();
    if (erg.length && !b.frei) b.e.erg = { ...b.e.erg, [b.id]: [gut, erg.length, todayIso()] }; const eigene = erg.filter((x) => !x.spiel).length; if (eigene) track('quiz', eigene); // das Spiel zählt seine Fragen selbst
    if (!b.frei && !lpDaten().fertig[b.id]) lpHaken(b);
    if (b.art === 'wdh') return fertig(gut);
    const e = b.e, t = b.t, alt = { stand: { ...e.stand }, mehr: { ...e.mehr } }; let wahl = q >= 0.9 ? 2 : q >= 0.6 ? 1 : 0;
    const satz = el('p', { class: 'lpr-folge', role: 'status' }), reihe = el('div', { class: 'lpr-wie', role: 'group', 'aria-label': 'Wie gut kannst du das jetzt?' });
    const nimm = (k) => {
      wahl = k; e.stand = { ...alt.stand, [t]: k }; e.mehr = { ...alt.mehr }; const d = lpDaten();
      for (const id of Object.keys(d.tage)) if (id.startsWith(`${e.id}|${t}|u`) && !d.fertig[id] && !d.fest[id]) delete d.tage[id];
      let naechste = lpPlan().aufgaben.filter((x) => x.e === e && x.t === t && !x.fertig).sort((x, y) => x.tag.localeCompare(y.tag))[0];
      if (!k && !naechste) { e.mehr[t] = Math.min(3, (e.mehr[t] || 0) + 1); naechste = lpPlan().aufgaben.filter((x) => x.e === e && x.t === t && !x.fertig)[0]; }
      save(); [...reihe.children].forEach((x, i) => x.setAttribute('aria-pressed', String(i === k)));
      const wann = naechste && lpTagName(naechste.tag, todayIso()), tag = wann === 'Morgen' ? 'morgen' : wann === 'Heute' ? 'heute' : `am ${wann}`;
      satz.textContent = !naechste ? 'Das Thema kommt am letzten Lerntag in der Wiederholung noch einmal dran.' : k === 2 ? `Stark. ${tag[0].toUpperCase()}${tag.slice(1)} frischst du es nur kurz auf.` : k ? `${tag[0].toUpperCase()}${tag.slice(1)} übst du es noch einmal.` : `Kein Problem. ${tag[0].toUpperCase()}${tag.slice(1)} üben wir es noch einmal, und danach öfter.`;
    };
    reihe.append(...LP_STAND.map((x, k) => el('button', { type: 'button', onclick: () => { buzz(6); nimm(k); } }, el('span', { 'aria-hidden': 'true' }, [0, 1, 2].map((i) => el('i', { class: i <= k ? 'da' : '' }))), x)));
    zeig('ende', [el('div', { class: 'lpr-erg' }, erg.length > 0 && el('b', {}, Math.round(q * 100), el('small', {}, ' %')), el('div', {}, el('h1', {}, erg.length ? q >= 0.9 ? 'Das sitzt.' : q >= 0.6 ? 'Schon viel richtig.' : 'Guter Anfang.' : 'Geschafft.'), erg.length > 0 && el('p', {}, `${gut} von ${erg.length} richtig${vorher ? `, letztes Mal ${lpAnteil(vorher)}` : ''}`))), el('h2', {}, 'Wie gut kannst du das jetzt?'), reihe, satz], [knopf('Weiter', () => fertig(gut))]);
    nimm(wahl);
  }
  function fertig(gut) {
    const p = lpPlan(), offen = (p.tage[p.heute] || []).filter((x) => !x.fertig), e = p.tests.find((x) => x.id === b.e.id) || b.e, danach = Object.keys(p.tage).filter((t) => t > p.heute && p.tage[t].some((x) => !x.fertig)).sort()[0], heute = (p.tage[p.heute] || []).filter((x) => x.fertig);
    kopf.textContent = lpName(e); art.textContent = '';
    if (b.fehler) { // Fehler-Check: kein Plan dahinter, dafür was noch wackelt
      const wackelt = lpfOffen(b.e); zeig('geschafft', [el('div', { class: 'lpr-jubel' }, el('div', {}, el('h1', {}, wackelt.length ? 'Gut geübt.' : 'Deine Fehler sitzen.'), el('p', {}, `${gut} von ${erg.length} richtig.${wackelt.length ? ` Übe morgen noch einmal: ${wackelt.join(', ')}.` : ''}`)), nicoBild('jubelt', { gross: true }))], [knopf('Fertig', () => zu())]);
      if (!wackelt.length) confetti(44); return;
    }
    if (offen.length) return zeig('weiter', [el('div', { class: 'lpr-naechste' }, el('p', { class: 'lpr-was' }, `Noch ${lpSumme(offen)} Minuten für heute`), el('h1', {}, lpTitel(offen[0])), el('p', {}, lpName(offen[0].e)))], [knopf('Später', () => zu(), ''), knopf('Gleich weiter', () => { if (offen[0].probe) { zu(); lprAuf(offen[0]); } else start(offen[0]); })]);
    zeig('geschafft', [el('div', { class: 'lpr-jubel' }, el('div', {}, el('h1', {}, b.frei && !heute.length ? 'Gut geübt.' : 'Für heute geschafft.'), el('p', {}, `${heute.length ? `${wPl(heute.length, 'Aufgabe', 'Aufgaben')} erledigt. ` : ''}${b.art === 'wdh' && erg.length ? `${gut} von ${erg.length} richtig, das sind ${Math.round(100 * gut / erg.length)} %. ` : ''}${danach ? `Weiter geht es ${lpTagName(danach, p.heute) === 'Morgen' ? 'morgen' : `am ${lpTagName(danach, p.heute)}`}.` : 'Du bist mit deinem Plan durch. Viel Erfolg!'}`)), nicoBild('jubelt', { gross: true })), lpWeg(e, p)], [knopf('Fertig', () => zu())]);
    confetti(44); if (typeof sfx === 'function') sfx('win');
  }
  async function start(neu) {
    if (fest) { b = neu; l = fest; fest = null; n = 0; erg = []; stand(); schritt(); return; }
    b = neu; const alt = lprPause?.id === b.id && lprPause.tag === todayIso() ? lprPause : null; lprPause = null; n = alt?.n || 0; erg = alt?.erg || []; l = alt?.l || [];
    stand(); if (!alt) { zeig('laden', [wSkeleton()], []); try { l = (lpSchritte(b) || await lprSchritte(b)).slice(); } catch (err) { if (laeuft) zeig('laden', [netzHinweis({ was: 'Das Thema', nochmal: () => start(b) })], []); return; } }
    if (ab) { const fest = l.slice(0, n), rest = l.slice(n); l = [...fest, ...rest.filter((x) => lpGruppe(x) === ab), ...rest.filter((x) => lpGruppe(x) !== ab)]; ab = ''; }
    if (laeuft) schritt();
  }
  start(b);
}
