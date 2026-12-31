/* NextClassmate – Referat-Helfer: kleine Schritte bis zum Tag des Referats, Stichwortkarten und eine Stoppuhr zum Üben.
   Gibt es für Termine der Art „Referat“ (state.events) und für Aufgaben der Art „vortrag“ (state.homework). Alles steht direkt am Eintrag in ref:
   fuer (Datum, für das die Tage verteilt sind), schritte [{ k, t, d, ok }], karten [{ id, t, s }], quellen (Text), min (Ziel in Minuten), laeufe [{ d, s }].
   Was „Heute“ und der Plan davon brauchen, steht in heft.js (refListe, refStand, refHaken). Kein Mikrofon, keine Aufnahme, nichts geht an fremde Dienste. Aussehen in extras.css. */
'use strict';

// Kürzel → Name, Minuten, Tipp, Knopf (Name, Reiter)
const REF_SCHRITTE = {
  thema: ['Thema festlegen', 10, 'Schreib die eine Frage auf, die dein Referat beantworten soll. Frag auch, wie lang es dauern soll.'],
  suche: ['Infos sammeln', 30, 'Zwei oder drei gute Quellen reichen. Schreib gleich dazu, woher du was hast.', ['Quellen aufschreiben', 'quellen']],
  folge: ['Reihenfolge überlegen', 15, 'Einstieg, drei Punkte, Schluss. Mehr braucht es meistens nicht.'],
  karten: ['Stichwortkarten schreiben', 20, 'Nur Stichwörter, keine ganzen Sätze. So redest du frei, statt abzulesen.', ['Zu den Karten', 'karten']],
  folien: ['Folien oder Plakat machen', 40, 'Wenig Text, große Bilder. Nimm nur Bilder, die du benutzen darfst, und schreib die Quelle dazu.'],
  uhr: ['Laut üben mit der Uhr', 15, 'Stell dich hin und sprich so laut wie in der Klasse.', ['Zur Stoppuhr', 'ueben']],
  probe: ['Jemandem vortragen', 15, 'Frag danach, was gut war und was unklar geblieben ist.'],
};
const REF_START = [['Einstieg', 'Frage an die Klasse\nWarum ist das spannend?'], ['Punkt 1', 'Das Wichtigste zuerst\nEin Beispiel'], ['Punkt 2', 'Jahreszahl oder Name\nEin Beispiel'], ['Punkt 3', 'Vergleich\nBild zeigen'], ['Schluss', 'Antwort auf die Frage\nDanke, gibt es Fragen?']];
const REF_MAX = 20;
const rf = { id: null, dlg: null, box: null, tab: 'schritte', offen: null, lauf: null };

const refFind = (id) => refAlle().find((x) => x.id === id);
const refZeit = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const refSatz = (s) => (s < 60 ? `${s} ${s === 1 ? 'Sekunde' : 'Sekunden'}` : `${refZeit(s)} Minuten`);

/* ---------- Daten ---------- */
// Offene Schritte gleichmäßig von heute bis zum Tag davor
function refVerteilen(x) {
  const r = x.ref, heute = todayIso(), offen = r.schritte.filter((s) => !s.ok), spanne = Math.max(0, daysBetween(heute, refDatum(x)) - 1);
  offen.forEach((s, i) => { s.d = iso(addDays(parseIso(heute), offen.length > 1 ? Math.round((i * spanne) / (offen.length - 1)) : 0)); });
  r.fuer = refDatum(x);
}
// Legt alles an, was fehlt, und verteilt neu, wenn das Datum anders ist oder etwas liegen geblieben ist
function refDaten(x) {
  const r = x.ref && typeof x.ref === 'object' ? x.ref : (x.ref = {}), neu = !Array.isArray(r.schritte);
  // Früher standen vier Schritte mit Emoji in steps
  if (neu) r.schritte = Array.isArray(x.steps) && x.steps.length ? x.steps.map((s) => ({ t: String(s.t).replace(/^\P{L}+/u, ''), d: s.date, ok: Boolean(s.done), ...(s.rewarded && { r: 1 }) })) : Object.keys(REF_SCHRITTE).map((k) => ({ k, t: REF_SCHRITTE[k][0], ok: false }));
  if (x.steps) delete x.steps;
  for (const k of ['karten', 'laeufe']) if (!Array.isArray(r[k])) r[k] = [];
  if (!(r.min > 0)) r.min = 5;
  if (typeof r.quellen !== 'string') r.quellen = '';
  if (neu || r.fuer !== refDatum(x) || r.schritte.some((s) => !s.ok && s.d < todayIso())) { if (neu || refDatum(x) >= todayIso()) { refVerteilen(x); save(); } }
  return r;
}
const refQuellen = (r) => r.quellen.split('\n').filter((z) => z.trim()).length;

/* ---------- Fenster ---------- */
function refAuf(x, tab = 'schritte') {
  Object.assign(rf, { id: x.id, tab, offen: null });
  refDaten(x);
  rf.box = el('div', { class: 'np-in rf-in' });
  rf.dlg = npDialog(refThema(x) || 'Referat', 'rf', rf.box);
  // Schließen heißt auch: „Heute“ und der Plan zeigen den neuen Stand
  rf.dlg.addEventListener('close', () => { rf.id = null; render(); });
  refZeichnen();
}
function refZeichnen() {
  const x = refFind(rf.id); if (!rf.dlg?.open) return;
  if (!x || !refIst(x)) { rf.dlg.close(); return; } // gelöscht oder kein Referat mehr
  const r = refDaten(x), datum = refDatum(x), reiter = [['schritte', 'Schritte'], ['karten', 'Karten'], ['ueben', 'Üben']];
  $('.np-kopf h2', rf.dlg).textContent = refThema(x) || 'Referat';
  rf.box.replaceChildren(
    el('div', { class: 'rf-info' }, el('p', { class: 'hw-sub' }, x.subject && fachName(x.subject), el('span', {}, datum < todayIso() ? 'Schon vorbei' : `Referat ${vtCountdown(datum)}`)), el('button', { type: 'button', class: 'nc-link', onclick: () => refBearbeiten(x) }, 'Bearbeiten')),
    el('div', { class: 'segmented', role: 'tablist', 'aria-label': 'Referat vorbereiten' }, reiter.map(([k, n]) => el('button', { type: 'button', role: 'tab', class: k === rf.tab ? 'active' : '', 'aria-selected': String(k === rf.tab), onclick: () => refTab(k) }, n))),
    el('div', { class: 'rf-teil' }, { schritte: refSchritte, karten: refKarten, ueben: refUeben }[rf.tab](x, r)));
}
function refTab(k) { rf.tab = k; refZeichnen(); $('.rf .segmented .active')?.focus({ preventScroll: true }); rf.dlg.scrollTop = 0; }
function refBearbeiten(x) {
  const termin = state.events.includes(x), dlg = termin ? dlgEvent : dlgHomework;
  dlg.addEventListener('close', () => setTimeout(refZeichnen, 0), { once: true });
  if (termin) openEvent(x); else openHomework(x);
}
// Kleines Fenster mit einem Formular. tun(knopf) gibt false zurück, wenn es offen bleiben soll
function refFrage(titel, felder, tun, { weg = '', ja = 'Speichern' } = {}) {
  const dlg = el('dialog', { class: 'k-dlg' }, el('form', { method: 'dialog', class: 'dlg' }, el('h2', {}, titel), felder,
    el('div', { class: 'dlg-actions' }, weg && el('button', { value: 'delete', class: 'btn danger-text' }, weg), el('span', { class: 'spacer' }), el('button', { value: 'cancel', class: 'btn' }, 'Abbrechen'), el('button', { value: 'save', class: 'btn primary' }, ja))));
  setupDialog(dlg, (was) => (was === 'cancel' ? true : tun(was)));
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg); dlg.showModal();
  return dlg;
}

/* ---------- 1. Schritte ---------- */
function refSchritte(x, r) {
  const fertig = r.schritte.filter((s) => s.ok).length, n = r.schritte.length, dran = r.schritte.findIndex((s) => !s.ok), auf = rf.offen ?? dran, vorbei = refDatum(x) < todayIso();
  const zeile = (s, i) => {
    const [, min, tipp, knopf] = REF_SCHRITTE[s.k] || [], offen = i === auf;
    return el('li', { class: `${s.ok ? 'ok' : ''} ${offen ? 'auf' : ''}` },
      el('button', { type: 'button', class: `hw-check ${s.ok ? 'on' : ''}`, 'aria-label': `${s.t}: ${s.ok ? 'als offen markieren' : 'als erledigt markieren'}`, onclick: () => { rf.offen = null; refHaken(x, i); refZeichnen(); } }, uiIcon('check')),
      el('button', { type: 'button', class: 'rf-s', 'aria-expanded': String(offen), onclick: () => { rf.offen = offen ? -1 : i; refZeichnen(); } }, el('b', {}, s.t), el('small', {}, s.ok ? 'Erledigt' : [!vorbei && relativeDay(s.d), min && `${min} Min.`].filter(Boolean).join(', '))),
      offen && el('div', { class: 'rf-mehr' }, tipp && el('p', {}, tipp),
        el('div', { class: 'rf-reihe' }, knopf && el('button', { type: 'button', class: 'btn small-btn', onclick: () => (knopf[1] === 'quellen' ? refQuellenAuf(x) : refTab(knopf[1])) }, knopf[0]),
          el('button', { type: 'button', class: 'nc-link', onclick: () => { r.schritte.splice(i, 1); rf.offen = null; save(); refZeichnen(); } }, 'Schritt entfernen'))));
  };
  const q = refQuellen(r);
  return [
    n > 0 && el('div', { class: 'rf-stand' }, el('p', {}, fertig === n ? 'Alles vorbereitet. Du kannst das.' : `${fertig} von ${n} geschafft`), el('div', { class: 'np-bahn', 'aria-hidden': 'true' }, el('i', { style: `width:${(100 * fertig) / n}%` }))),
    el('ul', { class: 'rf-liste' }, r.schritte.map(zeile)),
    el('div', { class: 'rf-reihe' }, n < REF_MAX && el('button', { type: 'button', class: 'nc-link', onclick: () => refEigen(x) }, 'Eigener Schritt'), el('button', { type: 'button', class: 'nc-link', onclick: () => refQuellenAuf(x) }, q ? `Quellen (${q})` : 'Quellen')),
  ];
}
function refEigen(x) {
  const f = el('input', { autocomplete: 'off', maxlength: 60, placeholder: 'Zum Beispiel Plakat kaufen' });
  refFrage('Eigener Schritt', el('label', {}, 'Was ist zu tun?', f), () => {
    const t = f.value.trim(), y = refFind(x.id); if (!t) { f.focus(); return false; } if (!y) return true;
    refDaten(y).schritte.push({ t, ok: false }); refVerteilen(y); save(); refZeichnen(); return true;
  });
  f.focus();
}
function refQuellenAuf(x) {
  const f = el('textarea', { rows: 6, maxlength: 4000, placeholder: 'Buch: Titel, Seite\nInternet: Adresse, wann angesehen\nBild: wer es gemacht hat' }); f.value = refDaten(x).quellen;
  refFrage('Meine Quellen', el('label', {}, 'Eine pro Zeile', f), () => { const y = refFind(x.id); if (y) { refDaten(y).quellen = f.value.trim(); save(); refZeichnen(); } return true; });
}

/* ---------- 2. Stichwortkarten ---------- */
const refZeilen = (k) => k.s.split('\n').map((z) => z.replace(/^\s*[-•*–]\s*/, '').trim()).filter(Boolean);
function refKarten(x, r) {
  const neu = () => refKarte(x, null);
  if (!r.karten.length) {
    return [el('div', { class: 'rf-leer' }, el('h3', {}, 'Schreib dir Stichwörter auf'), el('p', { class: 'np-klein' }, 'Für jeden Teil eine Karte. Beim Üben siehst du sie groß, eine nach der anderen.'),
      el('button', { type: 'button', class: 'btn primary', onclick: () => { r.karten = REF_START.map(([t]) => ({ id: uid(), t, s: '' })); save(); refZeichnen(); } }, 'Mit fünf Karten anfangen'),
      el('button', { type: 'button', class: 'btn', onclick: neu }, 'Eigene Karte'))];
  }
  return [
    el('ol', { class: 'rf-karten' }, r.karten.map((k, i) => { const z = refZeilen(k); return el('li', {},
      el('button', { type: 'button', class: 'rf-k', onclick: () => refKarte(x, k.id) }, el('i', {}, i + 1), el('span', {}, el('b', {}, k.t || 'Ohne Titel'), el('small', {}, z.length ? z.join(', ') : 'Noch leer, antippen zum Schreiben'))),
      i > 0 && el('button', { type: 'button', class: 'nc-icon', 'aria-label': `${k.t || 'Karte'} nach oben`, onclick: () => { r.karten.splice(i - 1, 0, r.karten.splice(i, 1)[0]); save(); refZeichnen(); } }, uiIcon('arrow-up'))); })),
    el('div', { class: 'rf-knoepfe' }, el('button', { type: 'button', class: 'btn primary', onclick: () => refTab('ueben') }, 'Mit den Karten üben'), r.karten.length < REF_MAX && el('button', { type: 'button', class: 'btn', onclick: neu }, uiIcon('plus'), 'Neue Karte')),
  ];
}
function refKarte(x, id) {
  const alt = id && refDaten(x).karten.find((k) => k.id === id), idee = REF_START.find(([t]) => t === alt?.t)?.[1] || 'Jahreszahl\nWichtiger Name\nEin Beispiel';
  const t = el('input', { autocomplete: 'off', maxlength: 60, placeholder: 'Zum Beispiel Einstieg' }), s = el('textarea', { rows: 6, maxlength: 600, placeholder: idee }), hinweis = el('p', { class: 'muted small', 'aria-live': 'polite' });
  t.value = alt?.t || ''; s.value = alt?.s || '';
  const pruef = () => { const z = refZeilen({ s: s.value }); hinweis.textContent = z.some((l) => l.length > 60) ? 'Das ist schon fast ein ganzer Satz. Kürzer kannst du es beim Reden schneller erfassen.' : z.length > 6 ? 'Ganz schön viel für eine Karte. Teil sie besser auf zwei auf.' : ''; };
  s.addEventListener('input', pruef); pruef();
  refFrage(alt ? 'Karte bearbeiten' : 'Neue Karte', [el('label', {}, 'Titel', t), el('label', {}, 'Stichwörter, eins pro Zeile', s), hinweis], (was) => {
    const y = refFind(x.id); if (!y) return true; const r = refDaten(y), k = alt && r.karten.find((c) => c.id === id);
    if (was === 'delete') r.karten = r.karten.filter((c) => c !== k);
    else { const daten = { t: t.value.trim(), s: s.value.trim() }; if (!daten.t && !daten.s) { t.focus(); return false; } if (k) Object.assign(k, daten); else r.karten.push({ id: uid(), ...daten }); }
    save(); refZeichnen(); return true;
  }, { weg: alt ? 'Löschen' : '' });
  (alt ? s : t).focus();
}

/* ---------- 3. Üben mit der Stoppuhr ---------- */
function refUeben(x, r) {
  const stell = (n) => { r.min = Math.max(1, Math.min(45, r.min + n)); save(); refZeichnen(); $(`.np-stell [data-n="${n}"]`, rf.dlg)?.focus(); };
  const knopf = (n, icon, name) => el('button', { type: 'button', 'data-n': n, 'aria-label': name, onclick: () => stell(n) }, uiIcon(icon)), letzte = r.laeufe.slice(-4).reverse();
  return [
    el('div', { class: 'np-stell' }, knopf(-1, 'minus', 'Eine Minute kürzer'), el('div', { 'aria-live': 'polite' }, el('b', { class: 'np-z' }, r.min), el('span', {}, r.min === 1 ? 'Minute soll es dauern' : 'Minuten soll es dauern')), knopf(1, 'plus', 'Eine Minute länger')),
    el('button', { type: 'button', class: 'btn primary rf-los', onclick: () => refLaufStart(x) }, uiIcon('timer'), 'Stoppuhr starten'),
    el('p', { class: 'np-klein' }, r.karten.length ? 'Tipp auf „Weiter“, wenn du zum nächsten Teil kommst. Am Ende siehst du, wie lange du bei jeder Karte warst.' : 'Mit Stichwortkarten siehst du am Ende auch, wie lange jeder Teil gedauert hat.'),
    letzte.length > 0 && el('div', { class: 'np-plan' }, el('h3', {}, 'Letzte Durchgänge'), el('ul', { class: 'np-wege' }, letzte.map((l) => el('li', {}, el('span', {}, relativeDay(l.d)), el('b', {}, refZeit(l.s)))))),
  ];
}
function refLaufStart(x) {
  const r = refDaten(x), karten = r.karten.length ? r.karten.map((k) => ({ t: k.t || 'Ohne Titel', z: refZeilen(k) })) : [{ t: refThema(x) || 'Dein Referat', z: [] }];
  const L = rf.lauf = { id: x.id, ziel: r.min * 60, karten, i: 0, zeit: karten.map(() => 0), ab: Date.now() }; // ab: seit wann die Uhr läuft, null bei Pause
  const uhr = el('b', { class: 'rf-uhr', role: 'timer' }), rest = el('span', {}), bahn = el('i'), buehne = el('div', { class: 'rf-buehne', 'aria-live': 'polite' }), fuss = el('div', { class: 'rf-fuss' });
  const dlg = el('dialog', { class: 'rf-lauf', 'aria-label': 'Referat üben' }, el('header', {}, el('button', { type: 'button', class: 'nc-icon', 'aria-label': 'Abbrechen', onclick: () => dlg.close() }, uiIcon('x')), el('div', {}, uhr, rest)), el('div', { class: 'np-bahn', 'aria-hidden': 'true' }, bahn), buehne, fuss);
  // Die Zeit seit dem letzten Mal gehört der Karte, die gerade offen ist. Gerechnet wird mit der Uhrzeit, so stimmt es auch nach einer Bildschirmsperre
  const buchen = () => { if (L.ab == null) return; const jetzt = Date.now(); L.zeit[L.i] += jetzt - L.ab; L.ab = jetzt; }, summe = () => Math.floor(L.zeit.reduce((a, b) => a + b, 0) / 1000);
  const tick = () => { buchen(); const s = summe(), d = L.ziel - s; uhr.textContent = refZeit(s); rest.textContent = L.ab == null ? 'Pause' : d >= 0 ? `noch ${refZeit(d)}` : `${refZeit(-d)} über der Zeit`; dlg.classList.toggle('drueber', d < 0); bahn.style.width = `${Math.min(100, (100 * s) / L.ziel)}%`; };
  const weiter = (n) => { buchen(); const neu = L.i + n; if (neu < 0) return; if (neu >= karten.length) { ende(); return; } L.i = neu; buzz(6); zeichnen(); };
  const pause = () => { buchen(); L.ab = L.ab == null ? Date.now() : null; fokusLicht(L.ab != null); zeichnen(); $('.rf-pause', fuss)?.focus(); };
  const zeichnen = () => {
    const k = karten[L.i], letzte = L.i === karten.length - 1; tick();
    buehne.replaceChildren(el('div', { class: 'rf-blatt' }, karten.length > 1 && el('small', {}, `${L.i + 1} von ${karten.length}`), el('h2', {}, k.t), k.z.length > 0 && el('ul', {}, k.z.map((z) => el('li', {}, z))))); buehne.scrollTop = 0;
    fuss.replaceChildren(el('button', { type: 'button', class: 'btn', 'aria-label': 'Vorige Karte', disabled: L.i === 0, onclick: () => weiter(-1) }, uiIcon('arrow-left')),
      el('button', { type: 'button', class: 'btn rf-pause', 'aria-label': L.ab == null ? 'Weiterlaufen lassen' : 'Pause', onclick: pause }, uiIcon(L.ab == null ? 'play' : 'pause')),
      el('button', { type: 'button', class: 'btn primary rf-weiter', onclick: () => weiter(1) }, letzte ? 'Fertig' : 'Weiter'));
  };
  const ende = () => {
    clearInterval(takt); L.ab = null; L.aus = true; fokusLicht(false); const y = refFind(L.id), s = summe();
    if (y && s >= 10) {
      const ry = refDaten(y), i = ry.schritte.findIndex((z) => z.k === 'uhr' && !z.ok); ry.laeufe = [...ry.laeufe, { d: todayIso(), s }].slice(-10);
      if (i >= 0 && s >= L.ziel / 2) refHaken(y, i); else save();
    }
    refErgebnis(L, s, dlg, buehne, fuss);
  };
  // Wischen nach links heißt weiter, nach rechts zurück; am Computer gehen die Pfeiltasten und die Leertaste
  let sx = null, sy = 0;
  buehne.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; });
  buehne.addEventListener('pointerup', (e) => { const dx = sx == null ? 0 : e.clientX - sx, dy = e.clientY - sy; sx = null; if (!L.aus && Math.abs(dx) > 60 && Math.abs(dx) > 1.5 * Math.abs(dy)) weiter(dx < 0 ? 1 : -1); });
  buehne.addEventListener('pointercancel', () => { sx = null; });
  dlg.addEventListener('keydown', (e) => {
    if (L.aus) return;
    if (e.key === 'ArrowRight') weiter(1); else if (e.key === 'ArrowLeft') weiter(-1); else if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); pause(); }
  });
  const wach = () => { if (!document.hidden && L.ab != null) fokusLicht(true); };
  document.addEventListener('visibilitychange', wach);
  const takt = setInterval(() => { if (L.ab != null) tick(); }, 250);
  dlg.addEventListener('close', () => { clearInterval(takt); document.removeEventListener('visibilitychange', wach); fokusLicht(false); rf.lauf = null; dlg.remove(); refZeichnen(); });
  zeichnen(); document.body.append(dlg); dlg.showModal(); $('.rf-weiter', fuss).focus(); fokusLicht(true);
}
function refErgebnis(L, s, dlg, buehne, fuss) {
  const d = s - L.ziel, passt = Math.abs(d) <= Math.max(15, L.ziel * 0.1), sek = L.zeit.map((z) => Math.round(z / 1000)), max = Math.max(1, ...sek), viele = sek.length > 1, lang = L.karten[sek.indexOf(max)].t, kurz = L.karten[sek.indexOf(Math.min(...sek))].t;
  const satz = s < 10 ? 'Das war nur ein kurzer Test. Er wird nicht gespeichert.' : passt ? 'Das passt genau in die Zeit.' : d < 0 ? `Du warst ${refSatz(-d)} zu schnell. ${viele ? `Sprich langsamer oder erzähl bei „${kurz}“ etwas mehr.` : 'Sprich langsamer und mach kleine Pausen.'}` : `Du warst ${refSatz(d)} zu lang. ${viele ? `Am längsten warst du bei „${lang}“. Lass dort etwas weg.` : 'Lass etwas weg, das nicht so wichtig ist.'}`;
  dlg.classList.add('fertig'); dlg.classList.remove('drueber');
  buehne.replaceChildren(el('div', { class: 'rf-blatt rf-erg' }, el('small', {}, 'Deine Zeit'), el('h2', { class: 'rf-gross' }, refZeit(s)), el('p', {}, satz),
    viele && s >= 10 && el('ul', { class: 'rf-balken' }, L.karten.map((k, i) => el('li', {}, el('span', {}, k.t), el('b', {}, refZeit(sek[i])), el('i', { 'aria-hidden': 'true' }, el('u', { style: `width:${(100 * sek[i]) / max}%` })))))));
  fuss.replaceChildren(el('button', { type: 'button', class: 'btn', onclick: () => { dlg.addEventListener('close', () => { const y = refFind(L.id); if (y) refLaufStart(y); }, { once: true }); dlg.close(); } }, 'Nochmal'), el('button', { type: 'button', class: 'btn primary rf-weiter', onclick: () => dlg.close() }, 'Fertig'));
  $('.rf-weiter', fuss).focus();
}

/* ---------- Von „Tools“ und aus der Suche ---------- */
// Zeigt die Referate, die noch kommen, und ohne eins gleich das kleine Formular
function refStart() {
  const l = refListe();
  if (!l.length) { refNeu(); return; }
  const dlg = npDialog('Deine Referate', 'rf', el('div', { class: 'np-in' }, el('ul', { class: 'hw-list' }, l.map((x) => el('li', { class: 'hw-row' }, el('button', { type: 'button', class: 'hw-main', onclick: () => { dlg.close(); refAuf(x); } }, el('span', { class: 'hw-text' }, refThema(x) || 'Referat'), el('span', { class: 'hw-sub' }, x.subject && fachName(x.subject), el('span', {}, vtCountdown(refDatum(x))), el('span', {}, refStand(x)))), uiIcon('chevron-right', 'ui-chev')))),
    el('button', { type: 'button', class: 'btn', onclick: () => { dlg.close(); refNeu(); } }, uiIcon('plus'), 'Neues Referat')));
}
function refNeu() {
  const thema = el('input', { autocomplete: 'off', maxlength: 80, placeholder: 'Zum Beispiel Vulkane' }), fach = el('input', { autocomplete: 'off', list: 'subject-options', placeholder: 'Zum Beispiel Erdkunde' }), datum = el('input', { type: 'date', min: todayIso() }), fehler = el('p', { class: 'dlg-fehler', role: 'alert', hidden: true });
  datum.value = iso(addDays(new Date(), 14));
  const dlg = refFrage('Neues Referat', [el('label', {}, 'Thema', thema), el('label', {}, 'Fach', fach), el('label', {}, 'Wann hältst du es?', datum), fehler], () => {
    const f = $('form', dlg), t = thema.value.trim(), roh = fach.value.trim(), s = Object.keys(state.subjects).find((n) => n.toLowerCase() === roh.toLowerCase()) || roh;
    if (!t && !s) return dlgFehler(f, 'Trag ein Thema oder ein Fach ein.', thema);
    if (!datum.value || datum.value < todayIso()) return dlgFehler(f, 'Wähle ein Datum ab heute.', datum);
    if (s) ensureSubject(s);
    const e = { id: uid(), type: 'referat', title: ['Referat', s].filter(Boolean).join(' '), subject: s, date: datum.value, note: t };
    state.events.push(e); save(); render(); setTimeout(() => refAuf(e), 0); return true;
  }, { ja: 'Los geht’s' });
  thema.focus();
}
S_ORTE.push(['Referat', 'mic', refStart, 'referat vortrag prasentation stichwortkarten stoppuhr plakat folien']);
