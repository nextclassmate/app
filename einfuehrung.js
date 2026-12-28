/* NextClassmate – Einführung zum Mitmachen: drei kleine Aufgaben (abhaken, einsortieren, Test verschieben), dann geht es los.
   Unten steht eine Kopie der echten Leiste. Nach jeder Aufgabe leuchtet dort der Punkt auf, zu dem sie gehört, und das Bild fliegt hinein.
   Startet einmal nach der Anmeldung (anmeldung.js) und in den Einstellungen über „Einführung ansehen“. Alles hier ist nur Beispiel:
   Es wird nichts eingetragen und nichts gesendet. Aussehen in einfuehrung.css, Farben und Knöpfe kommen von .anm. */
'use strict';
const TUTORIAL_KEY = 'schulplaner.tutorial', TUT_ZAHL = 4;
let tutStep = 0; // retention.js zählt damit (nur mit Einwilligung), bei welchem Schritt jemand aufhört

const TUT = (() => {
  const RUHIG = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HAUPT = 'body > :is(.nc-top, main, .nc-tabs)'; // dahinter ist nichts bedienbar, solange die Einführung läuft
  let box, oben, platz, ui, fuss, leiste, fertig, laeuft, hilfe;

  const tab = (name) => $(`[data-view="${name}"]`, leiste);
  const guckt = () => el('span', { class: 'ein-nico', 'aria-hidden': 'true' }, el('img', { src: nicoSrc('guckt'), alt: '', width: 960, height: 522, draggable: 'false' }));
  const huepf = () => { const n = $('.ein-nico img', platz); if (n && !RUHIG()) n.animate([{ transform: 'none' }, { transform: 'scale(1.03, 1.12)', offset: .4 }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.3, .8, .4, 1)' }); };
  const texte = (titel, ...inhalt) => ui.replaceChildren(el('h1', { id: 'ein-titel', tabindex: '-1' }, titel), ...inhalt);
  // Wer erst einmal nur guckt, bekommt die Bewegung vorgemacht
  const vormachen = (knoten) => { clearTimeout(hilfe); hilfe = setTimeout(() => knoten.classList.add('ein-hilfe'), 1300); };
  const verstanden = () => { clearTimeout(hilfe); $$('.ein-hilfe', platz).forEach((x) => x.classList.remove('ein-hilfe')); };

  function geschafft(name, titel, vor, nach) {
    if (fertig) return; fertig = true; verstanden(); buzz(18); huepf();
    texte(titel, el('p', {}, vor, el('b', {}, $('span:last-child', tab(name)).textContent), nach));
    leuchten(name);
    const knopf = el('button', { type: 'button', class: 'an-btn', onclick: () => weiter(name) }, 'Weiter');
    fuss.replaceChildren(knopf); knopf.focus({ preventScroll: true });
  }
  function leuchten(name) {
    const t = tab(name); t.classList.add('active');
    if (!RUHIG()) t.animate([{ transform: 'none' }, { transform: 'translateY(-7px) scale(1.14)', offset: .35 }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.3, .8, .4, 1)' });
  }
  async function weiter(name) {
    if (laeuft) return; laeuft = true;
    const ding = $('.ein-ding', platz);
    if (ding && !RUHIG()) {
      const a = ding.getBoundingClientRect(), z = $('svg', tab(name)).getBoundingClientRect(), x = z.x + z.width / 2 - a.x - a.width / 2, y = z.y + z.height / 2 - a.y - a.height / 2;
      ui.classList.add('ein-weg'); fuss.classList.add('ein-weg');
      const flug = ding.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${x * .35}px, ${y * .3 - 26}px) scale(.62)`, opacity: 1, offset: .45 }, { transform: `translate(${x}px, ${y}px) scale(.05)`, opacity: .5 }], { duration: 520, easing: 'cubic-bezier(.45, 0, .7, 1)', fill: 'forwards' });
      await Promise.race([flug.finished.catch(() => {}), new Promise((r) => setTimeout(r, 900))]); // im Hintergrund hält der Browser Bewegungen an
      if ($('#tutorial').hidden) return;
      leuchten(name); ui.classList.remove('ein-weg'); fuss.classList.remove('ein-weg');
    }
    tutStep++; showTutorial(false);
  }

  /* ---------- 1: Hausaufgaben abhaken ---------- */
  function abhaken() {
    const zeile = ([fach, text]) => el('button', { type: 'button', class: 'ein-zeile', 'aria-pressed': 'false', onclick: (e) => {
      if (fertig) return; const b = e.currentTarget, an = b.getAttribute('aria-pressed') !== 'true';
      verstanden(); b.setAttribute('aria-pressed', String(an)); buzz(10); if (an) huepf();
      if ($$('[aria-pressed="false"]', platz).length === 0) geschafft('homework', 'Alles erledigt!', 'Hausaufgaben und Tests stehen unter ', '.');
    } }, el('i', {}, uiIcon('check')), el('span', {}, el('b', {}, fach), el('small', {}, text)));
    const karte = el('div', { class: 'ein-karte papier' }, el('div', { class: 'ein-kopf' }, el('b', {}, 'Hausaufgaben'), el('small', {}, 'Beispiel')), [['Mathe', 'Seite 42, Nummer 3'], ['Englisch', 'Vokabeln lernen'], ['Bio', 'Arbeitsblatt ausfüllen']].map(zeile));
    platz.replaceChildren(el('div', { class: 'ein-ding' }, guckt(), karte));
    texte('Hak alles ab', el('p', {}, 'Tippe auf die drei Aufgaben.')); vormachen($('.ein-zeile', karte));
  }

  /* ---------- 2: Arbeitsblatt in den Ordner ziehen ---------- */
  function einsortieren() {
    const blatt = el('button', { type: 'button', class: 'ein-blatt', 'aria-label': 'Arbeitsblatt in den Ordner legen' }, el('b', {}, 'Dreiecke'), el('i'), el('i'), el('span', {}), el('i'), el('i'));
    const mappe = el('div', { class: 'ein-mappe' }, el('div', { class: 'ein-hinten' }), guckt(), el('div', { class: 'ein-vorn' }, uiIcon(subjectIcon('Mathe')), el('b', {}, 'Mathe')));
    const ding = el('div', { class: 'ein-ding ein-ablage' }, blatt, mappe);
    platz.replaceChildren(ding); texte('Räum das Blatt weg', el('p', {}, 'Zieh es in den Ordner.')); vormachen(ding);
    let von = null, dx = 0, dy = 0, gezogen = false;
    const legen = () => { blatt.style.transform = dx || dy ? `translate(${dx}px, ${dy}px) rotate(${-8 * Math.max(0, 1 - Math.hypot(dx, dy) / 130)}deg)` : ''; };
    const weg = () => { const m = $('.ein-vorn', mappe).getBoundingClientRect(), b = blatt.offsetParent.getBoundingClientRect(); return { x: m.x + m.width / 2 - b.x - blatt.offsetLeft - blatt.offsetWidth / 2, oben: m.y - b.y - blatt.offsetTop, unten: m.bottom - b.y - blatt.offsetTop }; };
    const hinein = async () => {
      if (fertig || laeuft) return; laeuft = true; verstanden(); blatt.disabled = true; blatt.classList.remove('zieht'); mappe.classList.add('auf');
      const z = weg(), hoch = `translate(${z.x}px, ${z.oben - blatt.offsetHeight * .9}px) scale(.9)`, drin = `translate(${z.x}px, ${z.unten - 8 - blatt.offsetHeight * .9}px) scale(.8)`;
      if (!RUHIG()) {
        const kurz = (k, ms) => { const a = blatt.animate(k, { duration: ms, easing: 'cubic-bezier(.4, 0, .3, 1)', fill: 'forwards' }); return Promise.race([a.finished.catch(() => {}), new Promise((r) => setTimeout(r, ms + 300))]); };
        await kurz([{ transform: getComputedStyle(blatt).transform }, { transform: hoch }], 260);
        blatt.classList.add('drin'); await kurz([{ transform: hoch }, { transform: drin }], 300);
      }
      blatt.classList.add('drin'); blatt.style.transform = drin; mappe.classList.remove('auf'); laeuft = false;
      if (!blatt.isConnected) return;
      geschafft('dateien', 'Drin!', 'Echte Blätter scannst du unter ', '. Sie bleiben auf deinem Gerät.');
    };
    blatt.addEventListener('pointerdown', (e) => { if (fertig || laeuft || e.button) return; verstanden(); von = { x: e.clientX, y: e.clientY }; gezogen = false; blatt.setPointerCapture(e.pointerId); blatt.classList.add('zieht'); });
    blatt.addEventListener('pointermove', (e) => { if (!von) return; dx = e.clientX - von.x; dy = e.clientY - von.y; if (Math.hypot(dx, dy) > 8) gezogen = true; legen(); mappe.classList.toggle('auf', gezogen && ueber()); });
    // Es reicht, das Blatt in die Nähe zu ziehen
    const ueber = () => { const b = blatt.getBoundingClientRect(), m = mappe.getBoundingClientRect(); return b.bottom > m.top + 20 && b.right > m.left - 20 && b.left < m.right + 20; };
    const los = (e) => { if (!von) return; von = null; blatt.classList.remove('zieht'); if (e.type === 'pointerup' && gezogen && ueber()) return hinein(); dx = dy = 0; legen(); mappe.classList.remove('auf'); };
    blatt.addEventListener('pointerup', los); blatt.addEventListener('pointercancel', los);
    // Antippen und Eingabetaste gehen auch. Nach dem Ziehen kommt ebenfalls ein Klick, der zählt nicht
    blatt.addEventListener('click', () => { if (gezogen) { gezogen = false; return; } hinein(); });
  }

  /* ---------- 3: Test verschieben, der Plan verteilt sich neu ---------- */
  function verteilen() {
    const THEMEN = 6, fach = state.events.find((e) => e.type === 'test' && e.date >= todayIso() && e.subject)?.subject || 'Mathe', kurz = fach.length < 8 ? `${fach}-Test` : 'Test';
    let test = 2;
    const tage = Array.from({ length: 7 }, (_, i) => addDays(new Date(), i).toLocaleDateString('de-DE', { weekday: 'short' }).slice(0, 2));
    const steine = Array.from({ length: THEMEN }, (_, i) => el('i', { class: `ein-stein s${i % 3}` })), fahne = el('div', { class: 'ein-fahne' }, uiIcon('flag'), el('span', {}, 'Test'));
    const proTag = el('b', { class: 'ein-pro' }), wann = el('small', {});
    const regler = el('input', { type: 'range', min: 2, max: 6, step: 1, value: 2, 'aria-label': 'Test verschieben', oninput: () => setze(+regler.value), onchange: () => ende() });
    const feld = el('div', { class: 'ein-woche' }, regler, tage.map((t, i) => el('span', { class: 'ein-tag', style: `--i:${i}` }, i ? t : 'Heute')), steine, fahne);
    const zeig = () => {
      const je = Array.from({ length: test }, (_, i) => Math.floor(THEMEN / test) + (i < THEMEN % test ? 1 : 0)); let k = 0;
      je.forEach((n, tag) => { for (let h = 0; h < n; h++) steine[k++].style.cssText = `--i:${tag};--h:${h}`; });
      fahne.style.setProperty('--i', test);
      const viel = je[0], wenig = je[test - 1], text = `${viel === wenig ? viel : `${wenig}–${viel}`} ${viel === 1 ? 'Thema' : 'Themen'} am Tag`;
      proTag.textContent = text; wann.textContent = `${kurz} in ${test} Tagen`; regler.value = test; regler.setAttribute('aria-valuetext', `Test in ${test} Tagen, ${text}`);
    };
    const setze = (n) => { if (n === test) return; verstanden(); test = n; buzz(8); zeig(); };
    // Ab vier Tagen sieht man den Unterschied. Danach darf man weiter schieben
    const ende = () => { if (test >= 4) geschafft('lernplan', 'Viel entspannter!', 'Je früher du anfängst, desto weniger ist es am Tag. Das verteilt der ', ' für dich.'); else if (!fertig && test > 2) $('p', ui).textContent = 'Gut so. Schieb sie noch ein Stück weiter.'; };
    let zieht = false; const ziel = (e) => { const r = feld.getBoundingClientRect(); return Math.min(6, Math.max(2, Math.floor((e.clientX - r.x) / r.width * 7))); };
    feld.addEventListener('pointerdown', (e) => { if (laeuft || e.button) return; e.preventDefault(); zieht = true; feld.setPointerCapture(e.pointerId); feld.classList.add('zieht'); setze(ziel(e)); });
    feld.addEventListener('pointermove', (e) => { if (zieht) setze(ziel(e)); });
    for (const x of ['pointerup', 'pointercancel']) feld.addEventListener(x, () => { if (!zieht) return; zieht = false; feld.classList.remove('zieht'); ende(); });
    zeig();
    platz.replaceChildren(el('div', { class: 'ein-ding' }, guckt(), el('div', { class: 'ein-karte papier' }, el('div', { class: 'ein-kopf' }, proTag, wann), feld)));
    texte('Verschieb den Test', el('p', {}, 'Zieh die Fahne nach rechts und schau, was passiert.')); vormachen(feld);
  }

  /* ---------- 4: Los geht es ---------- */
  function start() {
    const name = (state.profile?.name || '').trim(), geh = (tun) => () => { endTutorial(); tun(); };
    platz.replaceChildren(nicoBild('jubelt', { gross: true, pulli: {} }));
    texte(name ? `Du kennst dich aus, ${name}!` : 'Du kennst dich aus!', el('p', {}, 'Auf ', el('b', {}, 'Heute'), ' siehst du jeden Tag, was ansteht. Womit fängst du an?'),
      el('div', { class: 'an-wahl' }, [['calendar-days', 'Stundenplan eintragen', () => showView('timetable')], ['camera', 'Blatt scannen', () => showView('dateien')], ['graduation-cap', 'Lernplan erstellen', () => showView('lernplan')]].map(([icon, text, tun]) => el('button', { type: 'button', class: 'an-o', onclick: geh(tun) }, uiIcon(icon), el('span', {}, text), uiIcon('chevron-right')))));
    fuss.replaceChildren(el('button', { type: 'button', class: 'an-btn', onclick: () => endTutorial() }, 'Erst mal umschauen'));
    leuchten('today'); huepfGross();
  }
  const huepfGross = () => { if (!RUHIG()) $('.nico', platz).animate([{ transform: 'translateY(40%) scale(.8)', opacity: 0 }, { transform: 'translateY(-6%) scale(1.03)', opacity: 1, offset: .6 }, { transform: 'none' }], { duration: 560, easing: 'cubic-bezier(.3, .8, .4, 1)' }); };

  const SCHRITTE = [abhaken, einsortieren, verteilen, start];
  function auf() {
    const echt = $('body > .nc-tabs').cloneNode(true); $$('button', echt).forEach((b) => b.classList.remove('active'));
    leiste = echt; leiste.setAttribute('aria-hidden', 'true'); leiste.inert = true;
    oben = el('div', { class: 'an-oben' }, el('div', { class: 'ein-teile', 'aria-hidden': 'true' }, Array.from({ length: TUT_ZAHL }, () => el('i'))), el('button', { type: 'button', class: 'ein-skip', onclick: () => endTutorial() }, 'Überspringen'));
    platz = el('div', { class: 'an-platz' }); ui = el('div', { class: 'an-ui', 'aria-live': 'polite' }); fuss = el('div', { class: 'an-fuss' });
    box = el('div', { class: 'anm ein', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'ein-titel', onkeydown: (e) => { if (e.key === 'Escape') { e.stopPropagation(); endTutorial(); } } }, oben, platz, ui, fuss, leiste);
    box.addEventListener('touchstart', () => {}, { passive: true }); // sonst zeigt Safari beim Antippen kein :active
    $('#tutorial').replaceChildren(box); $('#tutorial').hidden = false; $$(HAUPT).forEach((x) => { x.inert = true; });
    $('meta[name="theme-color"]')?.setAttribute('content', '#14286e');
  }
  function zeig() {
    fertig = laeuft = false; clearTimeout(hilfe);
    box.dataset.schritt = tutStep + 1; fuss.replaceChildren(); $$('.ein-teile i', oben).forEach((x, i) => x.classList.toggle('da', i <= tutStep)); $('.ein-skip', oben).hidden = tutStep === TUT_ZAHL - 1;
    SCHRITTE[tutStep]();
    if (!RUHIG()) for (const x of [platz, ui]) x.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.2, .8, .2, 1)' });
    box.scrollTop = 0; $('h1', ui).focus({ preventScroll: true });
  }
  function zu() {
    clearTimeout(hilfe); laeuft = true; $$(HAUPT).forEach((x) => { x.inert = false; });
    const alt = box, hier = $('#tutorial'), raus = () => { alt?.remove(); if (!hier.firstChild) hier.hidden = true; };
    if (!alt || RUHIG()) return raus();
    alt.classList.add('zu'); alt.inert = true; setTimeout(raus, 340);
  }
  return { auf, zeig, zu };
})();

function showTutorial(fromStart = true) {
  if (fromStart) { tutStep = 0; TUT.auf(); }
  TUT.zeig();
}
function endTutorial() {
  localStorage.setItem(TUTORIAL_KEY, '1');
  kopfNeu = true; showView('today'); TUT.zu(); // erst die Seite, dann blendet die Einführung darüber aus
}
$('#tutorial-again').addEventListener('click', () => showTutorial(true));
