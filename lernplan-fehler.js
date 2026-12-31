/* NextClassmate – Fehler-Check: eine zurückgegebene Arbeit auswerten. Man tippt auf dem Scan jeden Fehler an und wählt das Thema dazu.
   Die App erkennt nichts selbst und schickt nichts weg. Geübt werden Fragen aus den Lernzetteln zu genau diesen Themen und eigene Karten.
   Ein laufender Plan im selben Fach übt die Themen öfter, der nächste schlägt sie zuerst vor (lernplan-neu.js).
   Gespeichert in lpDaten().fehler: { id, subject, note: Themen untereinander, tag, datei: Nummer im Ordner oder '', punkte: [{ s: Seite, x, y, t: Thema }],
   karten: Thema → [[Frage, Antwort]], fragen: wie am Test }. Durch subject, note und fragen läuft es in der Lernrunde wie ein Test.
   Der Scan selbst bleibt im Ordner auf dem Gerät. Aussehen in lernplan.css. */
'use strict';

const LPF_MAX = 40, LPF_SEITEN = 20;
const lpfListe = () => { const d = lpDaten(); d.fehler = (d.fehler || []).filter((f) => daysBetween(f.tag, todayIso()) < 366); return d.fehler; };
const lpfGleich = (a, b) => sameSubject(a, b) || Boolean(fachOf(a) && fachOf(a) === fachOf(b));
// Eigene Karten aus dem Fehler-Check, auch für die Runden im Lernplan
const lpfKarten = (fach, t) => lpfListe().filter((f) => lpfGleich(f.subject, fach)).flatMap((f) => f.karten?.[t] || []);
// Ein Thema sitzt, wenn danach mindestens drei Fragen dran waren (oder alle eigenen Karten) und vier von fünf zuletzt richtig sind
function lpfSitzt(f, t) {
  const z = lpZettel(f, t), vorn = z ? `${z.f}/${z.i}|` : '\n', eigen = (f.karten?.[t] || []).map(([q]) => `${t}|${q}`), stand = {};
  for (const e of [f, ...state.events.filter((x) => x.fragen && lpfGleich(x.subject, f.subject))]) for (const [id, [gut, tag]] of Object.entries(e.fragen || {})) if (tag >= f.tag && (id.startsWith(vorn) || eigen.includes(id)) && (!stand[id] || tag >= stand[id][1])) stand[id] = [gut, tag];
  const l = Object.values(stand); return l.length >= (z ? 3 : Math.max(1, eigen.length)) && eigen.every((id) => stand[id]) && l.filter(([g]) => g).length / l.length >= 0.8;
}
const lpfOffen = (f) => topicsOf(f).filter((t) => !lpfSitzt(f, t));
// Was im Fach noch wackelt, das Neueste zuerst
const lpfThemen = (fach) => [...new Set(lpfListe().filter((f) => lpfGleich(f.subject, fach)).sort((a, b) => b.tag.localeCompare(a.tag)).flatMap(lpfOffen))];

/* ---------- Üben ---------- */
async function lpfFragen(f) {
  const themen = lpfOffen(f), l = themen.length ? themen : topicsOf(f), je = Math.max(3, Math.min(8, Math.floor(20 / l.length)));
  return (await Promise.all(l.map(async (t) => {
    const z = lpZettel(f, t), a = z && await lprLaden(z), p = a ? lprPool(a, z) : { quiz: [], auf: [] }, eigen = lprMix((f.karten?.[t] || []).map(([q, x]) => ({ art: 'aufgabe', eigen: true, q, a: x, id: `${t}|${q}`, von: t })), f);
    return [...eigen, ...lprMix(p.quiz, f).slice(0, je), ...lprMix(p.auf, f).slice(0, 1)].slice(0, Math.max(je, eigen.length));
  }))).flat();
}
async function lpfUeben(f) {
  let l; try { l = await lpfFragen(f); } catch (e) { toast('Dafür brauchst du kurz Internet'); return; }
  if (!l.length) { toast('Schreib dir erst eine Karte dazu'); return; }
  lprAuf({ id: `${f.id}||f`, e: f, t: 'Deine Fehler', art: 'wdh', frei: true, fehler: true, min: Math.max(5, l.length) }, '', shuffle(l.slice(0, 24)));
}

/* ---------- Auf der Lernplan-Seite ---------- */
function lpfKarte() {
  const l = lpfListe().slice().sort((a, b) => b.tag.localeCompare(a.tag)).slice(0, 4);
  return el('section', { class: 'lpf papier' }, el('div', {}, el('h2', {}, 'Fehler-Check'), el('p', {}, 'Arbeit zurückbekommen? Markier, was falsch war, und übe genau das.')),
    el('button', { type: 'button', class: 'btn', onclick: () => lpfNeu() }, uiIcon('plus'), 'Arbeit auswerten'),
    l.length > 0 && el('ul', {}, l.map((f) => { const n = topicsOf(f).length, da = n - lpfOffen(f).length; return el('li', {}, el('button', { type: 'button', onclick: () => lpfUebersicht(f) }, el('b', {}, `${f.subject}, ${lpDatum(f.tag)}`), el('span', {}, da === n ? 'Alles sitzt' : `${da} von ${wPl(n, 'Thema sitzt', 'Themen sitzen')}`), uiIcon(da === n ? 'check' : 'chevron-right'))); })));
}

/* ---------- Anfang: Fach und Blatt ---------- */
const lpfFachVon = (d) => (d?.ort?.startsWith('f:') ? d.ort.slice(2) : '');
const lpfZeile = (icon, t, s, tun) => el('button', { type: 'button', class: 'lpf-zeile', onclick: tun }, uiIcon(icon), el('span', {}, el('b', {}, t), el('small', {}, s)), uiIcon('chevron-right'));
function lpfNeu(d = null) {
  if ($('.lpr:not(.zu)')) return;
  const vorbei = state.events.filter((e) => DR_TESTS.includes(e.type) && e.subject && e.date <= todayIso()).sort((a, b) => b.date.localeCompare(a.date))[0], faecher = [...new Set([...Object.keys(state.subjects || {}), ...gradeSubjects(), 'Mathe', 'Deutsch', 'Englisch'])].filter(Boolean).sort((a, b) => a.localeCompare(b, 'de'));
  let fach = lpfFachVon(d) || (vorbei && daysBetween(vorbei.date, todayIso()) < 60 ? vorbei.subject : '') || faecher[0];
  if (d && lpfFachVon(d)) { lpfAuf({ fach, d }); return; }
  const r = lprRahmen('Fehler-Check', () => r.weg()); r.kopf.textContent = 'Fehler-Check'; r.stand(0, 3);
  const wahl = el('label', { class: 'lpf-fach' }, el('span', {}, 'Fach'), el('select', { onchange: (ev) => { fach = ev.target.value; } }, faecher.map((f) => el('option', { value: f, selected: f === fach }, f)))), los = (x) => { r.weg(true); lpfAuf({ fach, d: x }); };
  const anfang = () => r.zeig('fehler', [el('h1', {}, 'Welche Arbeit war es?'), wahl, el('div', { class: 'lpf-wege' }, ...(d ? [lpfZeile('file-text', 'Weiter mit diesem Blatt', d.name, () => los(d))] : [
    lpfZeile('camera', 'Arbeit scannen', 'Fotografieren, der Scan kommt in deinen Ordner', () => { const f = fach; r.weg(true); blattScannen({ name: `Arbeit ${f}, ${daTag()}`, ort: `f:${f}`, dann: (x) => lpfAuf({ fach: lpfFachVon(x) || f, d: x }) }); }),
    window.indexedDB && lpfZeile('folder', 'Aus dem Ordner', 'Ein Blatt, das schon da ist', () => ordner()), lpfZeile('pencil', 'Ohne Foto', 'Du trägst nur die Themen ein', () => los(null))].filter(Boolean)))], []);
  const ordner = async () => {
    let S; try { S = await daStand(); } catch (e) { toast('Dein Browser lässt hier keine Ordner zu'); return; } if (!r.offen()) return;
    const l = S.da.filter((x) => ['scan', 'pdf', 'bild'].includes(x.art)).sort((a, b) => lpfGleich(lpfFachVon(b), fach) - lpfGleich(lpfFachVon(a), fach) || b.am - a.am).slice(0, 40);
    r.zeig('fehler', [el('h1', {}, l.length ? 'Welches Blatt ist es?' : 'Noch keine Blätter da'), l.length ? el('div', { class: 'lpf-blaetter' }, l.map((x) => { const k = lpoBlatt(x), neu = k.cloneNode(true); neu.addEventListener('click', () => los(x)); return neu; })) : el('p', { class: 'lpr-folge' }, 'Scanne die Arbeit oder leg sie zuerst in deinen Ordner.')], [lpcKnopf('Zurück', anfang, '')]);
  };
  anfang();
}

// Aus dem Ordner: bei einem Blatt unter „Lernen“ (dateien.js)
if (typeof DA_LERNEN !== 'undefined') DA_LERNEN.push(['target', 'Fehler-Check', 'Markieren, was in der Arbeit falsch war', (d) => lpfNeu(d)]);

/* ---------- Seiten des Blatts als Bilder ---------- */
async function lpfSeiten(d, urls) {
  const teile = await daInhalt(d.id); if (!teile) throw new Error('weg'); const url = (b) => { const u = URL.createObjectURL(b); urls.push(u); return u; };
  if (d.art !== 'pdf') return teile.slice(0, LPF_SEITEN).map((t) => url(new Blob([t], { type: d.art === 'scan' ? 'image/jpeg' : d.mime })));
  const lader = await daPdfAuf(teile[0]), pdf = await lader.promise, out = [];
  try { for (let i = 1; i <= Math.min(LPF_SEITEN, pdf.numPages); i++) { const c = await daPdfSeite(pdf, i, 1100); out.push(url(await new Promise((ok) => { c.toBlob(ok, 'image/jpeg', 0.85); }))); c.width = c.height = 0; } } finally { lader.destroy(); }
  return out;
}

/* ---------- Markieren und Themen wählen ---------- */
async function lpfAuf({ fach, d, f = null }) {
  if ($('.lpr:not(.zu)')) return;
  const urls = [], punkte = (f?.punkte || []).map((p) => ({ ...p, karte: null })); let geaendert = false, seiten = [], bilder = [];
  for (const [t, l] of Object.entries(f?.karten || {})) for (const k of l) { const p = punkte.find((x) => x.t === t && !x.karte); if (p) p.karte = [...k]; else punkte.push({ s: -1, x: 0, y: 0, t, karte: [...k] }); }
  const zu = () => { r.weg(); setTimeout(() => urls.forEach((u) => URL.revokeObjectURL(u)), 400); if (currentView === 'lernplan') renderLernplan(); };
  const r = lprRahmen('Fehler-Check', () => { if (!geaendert || confirm('Fehler-Check abbrechen? Was du markiert hast, geht verloren.')) zu(); });
  r.kopf.textContent = `Fehler-Check ${fach}`; r.stand(0, 3); r.zeig('laden', [wSkeleton()], []);
  if (!wk.index) await wIndex().catch(() => {});
  if (d) { try { seiten = await lpfSeiten(d, urls); } catch (e) { if (r.offen()) r.zeig('fehler', [el('h1', {}, 'Das Blatt lässt sich nicht öffnen.'), el('p', { class: 'lpr-folge' }, 'Du kannst die Themen auch ohne Foto eintragen.')], [lpcKnopf('Ohne Foto weiter', () => { d = null; if (!punkte.length) neuer(); themen(0); })]); return; } }
  if (!r.offen()) { urls.forEach((u) => URL.revokeObjectURL(u)); return; }
  const neuer = () => { if (punkte.length < LPF_MAX) punkte.push({ s: -1, x: 0, y: 0, t: '', karte: null }); };

  function markieren() {
    r.stand(0, 3); r.art.textContent = ''; const weiter = lpcKnopf('Weiter', () => { punkte.sort((a, b) => (a.s < 0) - (b.s < 0) || a.s - b.s || a.y - b.y); themen(0); }), zahl = el('p', { class: 'lpf-zahl', role: 'status' });
    bilder = seiten.map((u, s) => {
      const bild = el('img', { src: u, alt: `Seite ${s + 1} deiner Arbeit`, draggable: false });
      return el('div', { class: 'lpf-seite', 'data-s': s, onclick: (ev) => {
        if (ev.target.closest('.lpf-punkt')) return; const b = bild.getBoundingClientRect(), x = (ev.clientX - b.left) / b.width, y = (ev.clientY - b.top) / b.height; if (!(x >= 0 && x <= 1 && y >= 0 && y <= 1)) return;
        if (punkte.length >= LPF_MAX) { toast(`Höchstens ${LPF_MAX} Fehler`); return; } punkte.push({ s, x: +x.toFixed(4), y: +y.toFixed(4), t: '', karte: null }); geaendert = true; buzz(8); zeichne();
      } }, bild);
    });
    const zeichne = () => {
      $$('.lpf-punkt', r.mitte).forEach((x) => x.remove());
      punkte.forEach((p, i) => { if (p.s >= 0) bilder[p.s]?.append(el('button', { type: 'button', class: 'lpf-punkt', style: `left:${p.x * 100}%;top:${p.y * 100}%`, 'aria-label': `Fehler ${i + 1} entfernen`, onclick: () => { punkte.splice(punkte.indexOf(p), 1); geaendert = true; zeichne(); } }, i + 1)); });
      weiter.disabled = !punkte.length; zahl.textContent = punkte.length ? `${wPl(punkte.length, 'Fehler', 'Fehler')} markiert` : 'Noch nichts markiert';
    };
    r.zeig('fehler', [el('h1', {}, 'Tippe auf jeden Fehler'), el('p', { class: 'lpr-folge' }, 'Tippst du auf eine Nummer, verschwindet sie wieder.'), el('div', { class: 'lpf-seiten' }, bilder)], [zahl, weiter]); zeichne();
  }
  // Der Ausschnitt um die markierte Stelle
  function ausschnitt(p) {
    const c = el('canvas', { class: 'lpf-schnitt', width: 960, height: 420, role: 'img', 'aria-label': 'Die markierte Stelle' }), b = new Image();
    b.onload = () => { const w = Math.min(b.naturalWidth, b.naturalWidth * 0.62), h = w * 420 / 960, x = Math.max(0, Math.min(b.naturalWidth - w, p.x * b.naturalWidth - w / 2)), y = Math.max(0, Math.min(Math.max(0, b.naturalHeight - h), p.y * b.naturalHeight - h / 2)); c.getContext('2d').drawImage(b, x, y, w, h, 0, 0, 960, 420); }; b.src = seiten[p.s]; return c;
  }
  const test = state.events.filter((e) => DR_TESTS.includes(e.type) && lpfGleich(e.subject, fach) && e.date <= todayIso() && daysBetween(e.date, todayIso()) < 60).sort((a, b) => b.date.localeCompare(a.date))[0], vor = [...new Set([...(test?.rueck?.kam || []), ...(test ? topicsOf(test) : [])])];
  const alle = (wk.index || []).filter((x) => x.f === fachOf(fach)), stufe = +state.profile?.grade || 0; let neuste = [];
  function themen(i) {
    const p = punkte[i]; if (!p) { fertig(); return; }
    r.stand(1 + i / punkte.length, 3); r.art.textContent = `Fehler ${i + 1} von ${punkte.length}`;
    const liste = el('div', { class: 'lpc-liste' }), feld = el('input', { type: 'text', maxlength: 80, placeholder: 'Thema suchen oder eintippen', 'aria-label': 'Thema suchen oder eintippen', autocomplete: 'off', enterkeyhint: 'done', oninput: () => zeig(), onkeydown: (ev) => { if (ev.key === 'Enter' && !ev.isComposing) { ev.preventDefault(); const k = $('.lpc-wahl', liste); if (feld.value.trim() && k) k.click(); } } });
    const frage = el('input', { type: 'text', maxlength: 200, value: p.karte?.[0] || '', placeholder: 'Frage oder Aufgabe', 'aria-label': 'Frage oder Aufgabe', autocomplete: 'off', oninput: () => merk() }), antwort = el('input', { type: 'text', maxlength: 300, value: p.karte?.[1] || '', placeholder: 'So ist es richtig', 'aria-label': 'So ist es richtig', autocomplete: 'off', oninput: () => merk() });
    const hin = el('p', {}), karte = el('details', { class: 'lpf-karte', open: Boolean(p.karte) }, el('summary', {}, 'Eigene Karte dazu'), hin, frage, antwort);
    const weiter = lpcKnopf(i === punkte.length - 1 ? 'Fertig' : 'Nächster Fehler', () => { neuste = [p.t, ...neuste.filter((t) => t !== p.t)]; themen(i + 1); });
    const merk = () => { const q = frage.value.trim(), a = antwort.value.trim(); p.karte = q && a ? [q, a] : null; geaendert = true; };
    const zettel = (t) => lpZettel({ subject: fach, note: t }, t);
    const nimm = (t) => { p.t = t; geaendert = true; buzz(6); feld.value = ''; zeig(); if (!zettel(t)) karte.open = true; };
    const zeig = () => {
      const q = feld.value.replace(/\s+/g, ' ').trim(), w = q.toLowerCase().split(' ').filter(Boolean), treffer = q ? alle.filter((x) => w.every((y) => `${x.t} ${x.b} ${x.s}`.toLowerCase().includes(y))).sort((a, b) => w.every((y) => b.t.toLowerCase().includes(y)) - w.every((y) => a.t.toLowerCase().includes(y))) : [];
      const l = q ? treffer.slice(0, 6).map((x) => x.t) : [...new Set([p.t, ...neuste, ...vor, ...alle.filter((x) => stufe >= x.v && stufe <= x.z).map((x) => x.t)].filter(Boolean))].slice(0, 6);
      const eigen = q && !l.some((t) => t.toLowerCase() === q.toLowerCase()) && q;
      liste.replaceChildren(...[...l, eigen].filter(Boolean).map((t) => el('button', { type: 'button', class: 'lpc-wahl', 'aria-pressed': String(t === p.t), onclick: () => nimm(t) }, el('span', {}, t === eigen ? `Eigenes Thema: ${t}` : t), uiIcon('check'))));
      weiter.disabled = !p.t; hin.textContent = p.t && !zettel(p.t) ? 'Zu diesem Thema haben wir keine Fragen. Schreib dir eine Karte, dann kannst du es üben.' : 'Freiwillig: Schreib auf, wie es richtig ist. Die Karte kommt beim Üben dran.';
    };
    r.zeig('fehler', [el('h1', {}, 'Worum ging es da?'), p.s >= 0 && seiten[p.s] && ausschnitt(p), el('div', { class: 'lpc-feld' }, feld), liste, karte],
      [(i > 0 || seiten.length > 0) && lpcKnopf('Zurück', () => (i > 0 ? themen(i - 1) : markieren()), ''), !seiten.length && i === punkte.length - 1 && lpcKnopf('Noch ein Fehler', () => { if (!p.t) { toast('Wähle erst ein Thema'); return; } neuste = [p.t, ...neuste.filter((t) => t !== p.t)]; neuer(); themen(i + 1); }, ''), weiter]); zeig();
  }
  function fertig() {
    const themen = [...new Set(punkte.map((p) => p.t))], karten = {}; for (const p of punkte) if (p.karte) (karten[p.t] = karten[p.t] || []).push(p.karte);
    const neu = { id: f?.id || uid(), subject: fach, note: themen.join('\n'), tag: f?.tag || todayIso(), datei: d?.id || f?.datei || '', punkte: punkte.filter((p) => p.s >= 0).map(({ s, x, y, t }) => ({ s, x, y, t })), karten, fragen: f?.fragen || {} }, l = lpfListe(), i = l.findIndex((x) => x.id === neu.id);
    if (i < 0) l.push(neu); else l[i] = neu;
    // Ein laufender Plan im selben Fach übt diese Themen ab jetzt öfter
    for (const e of lpTests()) if (lpfGleich(e.subject, fach)) themen.filter((t) => topicsOf(e).includes(t)).forEach((t) => lpStandSetzen(e, t, 0));
    lpVor.clear(); save(); zu(); setTimeout(() => lpfUebersicht(neu, true), 0);
  }
  if (seiten.length) markieren(); else { if (!punkte.length) neuer(); themen(0); }
}

/* ---------- Ergebnis und spätere Ansicht ---------- */
function lpfUebersicht(f, neu = false) {
  if ($('.lpr:not(.zu)')) return;
  const r = lprRahmen('Fehler-Check', () => zu()), zu = () => { r.weg(); if (currentView === 'lernplan') renderLernplan(); }, themen = topicsOf(f), offen = lpfOffen(f), n = (t) => Math.max(1, f.punkte.filter((p) => p.t === t).length, (f.karten?.[t] || []).length), kann = themen.some((t) => lpZettel(f, t) || f.karten?.[t]?.length);
  r.kopf.textContent = `Fehler-Check ${f.subject}`; r.stand(3, 3);
  const plan = lpTests().find((e) => e.lerntage?.length && lpfGleich(e.subject, f.subject)), fehlt = plan ? offen.filter((t) => !topicsOf(plan).includes(t)) : [], satz = el('p', { class: 'lpr-folge', role: 'status' });
  const sag = (t) => { satz.textContent = t; };
  sag(!offen.length ? 'Du hast alles geübt, was falsch war.' : !plan ? `Bei deinem nächsten Lernplan für ${f.subject} stehen diese Themen ganz oben.` : fehlt.length ? '' : `${lpWas(plan)} ${plan.subject}: Dein Lernplan übt diese Themen jetzt öfter.`);
  const rein = plan && fehlt.length > 0 && el('button', { type: 'button', class: 'btn', onclick: (ev) => { plan.note = [...topicsOf(plan), ...fehlt].join('\n'); fehlt.forEach((t) => lpStandSetzen(plan, t, 0)); lpVor.clear(); save(); ev.currentTarget.remove(); sag(`Steht jetzt in deinem Lernplan für ${plan.subject}.`); } }, uiIcon('calendar-check'), `In den Lernplan für ${lpWas(plan)} ${plan.subject}`);
  const mehr = el('div', { class: 'lpf-mehr' }, el('button', { type: 'button', class: 'nc-link', onclick: async () => { let d = null; if (f.datei) { try { d = (await daAlle()).find((x) => x.id === f.datei && !x.weg && x.wer === daIch()) || null; } catch (e) { /* kein Speicher */ } if (!d) toast('Das Blatt ist nicht auf diesem Gerät'); } r.weg(true); lpfAuf({ fach: f.subject, d, f }); } }, 'Ändern'),
    el('button', { type: 'button', class: 'nc-link', onclick: () => { if (!confirm('Diesen Fehler-Check löschen? Der Scan bleibt in deinem Ordner.')) return; lpDaten().fehler = lpfListe().filter((x) => x.id !== f.id); save(); zu(); toast('Gelöscht'); } }, 'Löschen'));
  r.zeig('ende', [el('h1', {}, neu ? 'Das übst du jetzt' : `${f.subject}, ${lpDatum(f.tag)}`), el('ul', { class: 'lpf-themen' }, themen.map((t) => { const da = !offen.includes(t); return el('li', { class: da ? 'da' : '' }, el('b', {}, t), el('span', {}, da ? [uiIcon('check'), 'Sitzt'] : lpZettel(f, t) || f.karten?.[t]?.length ? wPl(n(t), 'Fehler', 'Fehler') : 'Noch keine Karte')); })), satz, rein, mehr].filter(Boolean),
    [lpcKnopf(neu ? 'Später' : 'Schließen', zu, ''), kann && lpcKnopf('Jetzt üben', () => { r.weg(); lpfUeben(f); })]);
}
