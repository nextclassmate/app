/* NextClassmate – Anmeldung beim ersten Öffnen: Alter, Klasse und Bundesland, eine Frage je Seite, darüber Nico oder die Karte zum Antippen. Mehr nicht: Alles andere steht in den Einstellungen.
   Die Startseite sieht aus wie der Ladebildschirm: Navy, das Logo, und Nico guckt an derselben Stelle von unten herein.
   Alle Angaben außer dem Alter sind freiwillig und bleiben auf dem Gerät. Ein Konto gibt es ab 16, Jüngere sind nach dem Bundesland fertig.
   Fehlt diese Datei, erscheint die einfache Altersfrage aus index.html. Aussehen in anmeldung.css, Karte in anmeldung-karte.js, Namensfilter in namen.js. */
'use strict';
// ab: Seite, mit der es losgeht, wenn jemand auf „Neu hier“ oder „Konto erstellen“ tippt. Ohne Angabe: der erste Besuch
function anmeldung(ab = '') {
  // Wer das Alter schon gesagt hat, wird nicht noch einmal gefragt. Wer hier schon ein Konto hatte, landet zuerst beim Anmelden
  const ALTER = localStorage.getItem(AGE_KEY);
  if (document.querySelector('.anm:not(.zu)') || (!ab && ALTER && (getAuth() || localStorage.getItem('schulplaner.hadAccount')))) return;
  const RUHIG = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Wer über einen Link auf ein bestimmtes Thema kommt, will dorthin: Dann bleibt es bei der Altersfrage
  const DIREKT = !ab && !ALTER && startHash.length > 1 && startHash !== '#today';

  /* ---------- Angaben ---------- */
  const a = { alter: ALTER || '', schule: '', klasse: 0, land: '', user: '', pw: '', code: '' };
  const heute = todayIso(), tageBis = (d) => Math.round((new Date(`${d}T12:00`) - new Date(`${heute}T12:00`)) / 864e5), tage = (n) => `${n} ${n === 1 ? 'Tag' : 'Tage'}`;
  function ferien() {
    if (!a.land || a.schule === 'Uni / Hochschule') return null;
    const f = (FERIEN[LAND_CODES[a.land]] || []).find(([, ende]) => ende >= heute); if (!f) return null;
    const jetzt = f[0] <= heute; return { name: f[2], jetzt, n: jetzt ? tageBis(f[1]) + 1 : tageBis(f[0]) };
  }

  /* ---------- Bilder: was über der Frage steht ---------- */
  const CODE_LAND = Object.fromEntries(Object.entries(LAND_CODES).map(([name, c]) => [`DE-${c}`, name]));
  const NS = 'http://www.w3.org/2000/svg', knoten = (t, at = {}, ...k) => { const n = document.createElementNS(NS, t); Object.entries(at).forEach(([x, y]) => n.setAttribute(x, y)); n.append(...k); return n; };
  const nico = (pose) => nicoBild(pose, { gross: true, pulli: {} }); // immer im blauen Pullover, der hebt sich vom Navy ab
  const logo = () => { const l = $('#nc-boot svg')?.cloneNode(true) || knoten('svg'); l.innerHTML = l.innerHTML.replaceAll('nc-boot-m', 'an-logo-m'); return l; };
  // Karte der 16 Länder zum Antippen. nimm(land) kommt von der Seite
  function karte(nimm) {
    const svg = knoten('svg', { viewBox: '0 0 1500 2000', class: 'an-karte' }, ...ANM_KARTE.items.slice().sort((x, y) => y[3] - x[3]).map((i) => { const p = knoten('path', { d: i[1] }); p.dataset.land = CODE_LAND[i[0]]; return p; }));
    // Kleine Länder treffen auch, wer knapp daneben tippt
    svg.addEventListener('click', (e) => {
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); let best = null, weit = 170;
      for (const i of ANM_KARTE.items) { const klein = ['DE-HB', 'DE-HH', 'DE-BE', 'DE-SL'].includes(i[0]), d = Math.hypot(p.x - i[2], p.y - i[3]); if (klein && d < 60) { best = i; break; } if (d < weit) { best = i; weit = d; } }
      const treffer = best && ['DE-HB', 'DE-HH', 'DE-BE', 'DE-SL'].includes(best[0]) ? CODE_LAND[best[0]] : e.target.dataset.land || (best && CODE_LAND[best[0]]);
      if (treffer) nimm(treffer);
    });
    return svg;
  }
  const karteZeig = () => $$('.an-karte path', box).forEach((p) => p.classList.toggle('da', p.dataset.land === a.land));
  // zeit: So lange bleibt eine Auswahl sichtbar, bevor die nächste Frage kommt
  const S = {
    start: { voll: 1, bild: () => [logo()] },
    alter: { zeit: 0.4, bild: () => [nico('hallo')] }, klasse: { zeit: 0.4, bild: () => [nico('liest')] },
    land: { bild: () => [karte(s.nimm)] }, konto: { bild: () => [nico('zeigt')] }, user: { bild: () => [nico('hallo')] }, pw: { bild: () => [nico('denkt')] }, code: { bild: () => [nico('daumen')] },
  };

  /* ---------- Bausteine der Seiten ---------- */
  const haken = () => uiIcon('check');
  const weiter = (text = 'Weiter', extra = {}) => el('button', { type: 'submit', class: 'an-btn', form: 'an-form', ...extra }, text);
  const link = (text, tun) => el('button', { type: 'button', class: 'an-link', onclick: tun }, text);
  const wahl = (liste, akt, cls, tun) => { const box = el('div', { class: `an-wahl ${cls}`, role: 'group', 'aria-labelledby': 'an-titel' }, liste.map(([wert, text = wert]) => el('button', { type: 'button', class: 'an-o', 'aria-pressed': String(wert === akt), onclick: (e) => { $$('.an-o', box).forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); tun(wert); } }, String(text), cls.includes('fuenf') ? null : haken()))); return box; };
  const fehler = (text = '') => { const p = $('.an-fehler', box), f = $('.an-feld', box); if (p) p.textContent = text; if (f) { f.classList.remove('falsch'); if (text) { void f.offsetWidth; f.classList.add('falsch'); buzz?.([20, 40, 20]); $('input', f).focus(); } } return false; };
  const feld = (attr, extra) => el('div', { class: 'an-feld' }, el('input', { 'aria-labelledby': 'an-titel', 'aria-describedby': 'an-fehler', ...attr }), extra);
  const meldung = () => el('p', { class: 'an-fehler', id: 'an-fehler', role: 'alert' });
  // Auswahl getroffen: kurz zeigen, dann von selbst weiter
  let warte = null;
  const gewaehlt = (tun) => { clearTimeout(warte); if (s.zeit) warte = setTimeout(tun || vor, s.zeit * 1000); };

  const SEITEN = {
    start: () => [['NextClassmate', el('p', {}, 'Die kostenlose Lern-App für Tests, Hausaufgaben, Stundenplan und Noten.')],
      [weiter('Los geht’s'), ALTER === 'under' ? '' : link(ALTER ? 'Ich habe schon ein Konto' : 'Ich bin 16 oder älter und habe schon ein Konto', () => { zu(() => { alterGesagt('ok', true); $('#login').scrollTop = 0; }); }),
        el('p', { class: 'an-recht' }, el('a', { href: 'rechtliches.html#impressum' }, 'Impressum'), ' · ', el('a', { href: 'rechtliches.html#datenschutz' }, 'Datenschutz'), ' · ', el('a', { href: 'rechtliches.html#nutzung' }, 'Nutzung'), ' · ', el('a', { href: 'umzug.html' }, 'Alte Daten holen'))]],
    alter: () => [['Bist du schon 16?', el('p', {}, 'Du kannst in jedem Alter alles lernen. Ein Konto gibt es aber erst ab 16. Wir merken uns nur deine Antwort, nicht dein Geburtsdatum.'), wahl([['under', 'Unter 16'], ['ok', '16 oder älter']], a.alter, '', (x) => { a.alter = x; gewaehlt(DIREKT ? () => zu(fertig) : vor); })], []],
    // Eine Seite für Schule und Klasse: Die genaue Schulart steht in den Einstellungen
    klasse: () => [['In welche Klasse gehst du?', el('p', {}, 'Du bekommst Lernzettel, die zu dir passen.'), wahl([5, 6, 7, 8, 9, 10, 11, 12, 13].map((n) => [n]), a.klasse, 'fuenf', (x) => { a.klasse = x; a.schule = ''; gewaehlt(); }),
      wahl([['Grundschule'], ['Berufsschule'], ['Uni / Hochschule', 'Uni']], a.schule, 'drei', (x) => { a.schule = x; a.klasse = 0; gewaehlt(); })], [link('Überspringen', () => { a.schule = ''; a.klasse = 0; vor(); })]],
    land: () => { const knopf = weiter('Weiter', { disabled: !a.land }), platz = el('div', { 'aria-live': 'polite' }), huelle = el('div', { class: 'an-land' });
      const zeig = () => { const f = ferien(); huelle.classList.toggle('da', !!a.land); knopf.disabled = !a.land; sel.value = a.land; karteZeig(); platz.replaceChildren(...(f ? [el('div', { class: 'an-ferien' }, el('span', {}, f.name), el('b', {}, f.jetzt ? `noch ${tage(f.n)}` : `in ${f.n} ${f.n === 1 ? 'Tag' : 'Tagen'}`))] : [])); };
      const nimm = (l) => { if (!l || l === a.land) return; a.land = l; zeig(); gewaehlt(); };
      const sel = el('select', { 'aria-labelledby': 'an-titel', onchange: (e) => nimm(e.target.value) }, el('option', { value: '', disabled: true }, 'Tippe auf die Karte oder hier'), Object.keys(LAND_CODES).map((l) => el('option', { value: l }, l)));
      huelle.append(sel, uiIcon('chevron-down')); zeig();
      s.nimm = nimm;
      return [['In welchem Bundesland?', el('p', {}, 'Dann siehst du, wann Ferien sind.'), huelle, platz], [knopf, link('Überspringen', () => { a.land = ''; vor(); })]]; },
    konto: () => [['Auch auf anderen Geräten lernen?', el('p', {}, 'Mit Konto hast du alles auf Handy, iPad und Computer. Ohne Konto bleibt es auf diesem Gerät.')], [weiter('Konto erstellen'), el('button', { type: 'button', class: 'an-btn rand', onclick: () => zu(enterApp) }, 'Ohne Konto weiter')]],
    user: () => [['Denk dir einen Benutzernamen aus', el('p', {}, 'Kein echter Name, keine E-Mail nötig.'), feld({ name: 'username', value: a.user, maxlength: 20, placeholder: 'Benutzername', autocomplete: 'username', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'next', oninput: (e) => { a.user = e.target.value.trim(); if ($('.an-fehler', box).textContent) fehler(); } }), meldung()], [weiter(), link('Doch ohne Konto weiter', () => zu(enterApp))]],
    pw: () => { const staerke = el('div', { class: 'an-staerke', 'aria-hidden': 'true' }, Array.from({ length: 8 }, () => el('i'))), zeig = () => $$('i', staerke).forEach((x, i) => x.classList.toggle('da', i < a.pw.length));
      const f = feld({ name: 'password', type: 'password', value: a.pw, placeholder: 'Passwort', autocomplete: 'new-password', enterkeyhint: 'go', oninput: (e) => { a.pw = e.target.value; zeig(); if ($('.an-fehler', box).textContent) fehler(); } }, el('button', { type: 'button', 'aria-label': 'Passwort anzeigen', 'aria-pressed': 'false', onclick: (e) => { const i = $('input', f), an = i.type === 'password'; i.type = an ? 'text' : 'password'; e.currentTarget.setAttribute('aria-pressed', String(an)); } }, uiIcon('eye')));
      zeig(); return [['Und ein Passwort', el('p', {}, 'Mindestens 8 Zeichen.'), el('input', { type: 'text', name: 'username', autocomplete: 'username', value: a.user, hidden: true, readonly: true }), f, staerke, meldung()], [weiter('Konto erstellen'), el('p', { class: 'an-recht' }, 'Damit stimmst du den ', el('a', { href: 'rechtliches.html#nutzung', target: '_blank' }, 'Nutzungsbedingungen'), ' zu. Infos zu deinen Daten: ', el('a', { href: 'rechtliches.html#datenschutz', target: '_blank' }, 'Datenschutz'))]]; },
    code: () => { const knopf = weiter('Ich habe ihn gesichert'); return [['Dein Notfall-Code', el('p', {}, 'Passwort vergessen? Nur mit diesem Code kommst du wieder rein. Heb ihn gut auf.'), el('div', { class: 'an-code' }, a.code)], [el('button', { type: 'button', class: 'an-btn', onclick: () => $('#recovery-image').click() }, 'Als Bild speichern'), link('Kopieren', () => $('#recovery-copy').click()), Object.assign(knopf, { className: 'an-btn rand' })]]; },
  };

  /* ---------- Ablauf ---------- */
  const FOLGE = ['start', 'alter', 'klasse', 'land', 'konto', 'user', 'pw', 'code'];
  const FRAGEN = ['alter', 'klasse', 'land'].filter((k) => !(k === 'alter' && ALTER)); // für den Balken, danach ist er voll
  const dabei = (k) => !(k === 'alter' && ALTER) && !(k === 'land' && a.schule === 'Uni / Hochschule');
  let seite = 'start', s = S.start, sperre = false, gespeichert = false;
  const nachbar = (r) => { let i = FOLGE.indexOf(seite) + r; while (FOLGE[i] && !dabei(FOLGE[i])) i += r; return FOLGE[i]; };
  // Nach der letzten Frage wird gespeichert. Ein Konto gibt es ab 16, Jüngere sind dann in der App. Danach geht es nicht mehr zurück
  const vor = () => { const k = nachbar(1); if (k !== 'konto') return geh(k); speichern(); if (a.alter !== 'ok' || !ACCOUNTS_READY) zu(enterApp); else geh(k); };
  const zurueck = () => { const z = nachbar(-1); if (z && seite !== 'konto' && seite !== 'code') geh(z); };

  // Weiter-Knopf oder Eingabetaste
  async function absenden() {
    if (sperre) return;
    if (seite === 'user') {
      if (!USERNAME_RE.test(a.user)) return fehler('3 bis 20 Zeichen: Buchstaben ohne Umlaute, Zahlen und _ . -');
      if (!nameErlaubt(a.user)) return fehler(NAME_GESPERRT);
      const frei = await beschaeftigt(() => sb('/rest/v1/rpc/username_available', { method: 'POST', body: { name: a.user } }).catch((e) => e));
      if (frei === false) return fehler('Diesen Benutzernamen gibt es schon. Nimm bitte einen anderen.');
      if (frei !== true) return fehler(authErrorText(frei instanceof Error ? frei : {}, 'signup'));
    }
    if (seite === 'pw') { { const schwach = passwortSchwach(a.pw, a.user); if (schwach) return fehler(schwach); } return beschaeftigt(konto); }
    if (seite === 'code') { $('#recovery-code').textContent = ''; return zu(enterApp); }
    vor();
  }
  async function beschaeftigt(tun) { const b = $('.an-btn', box); sperre = true; b.disabled = true; try { return await tun(); } finally { sperre = false; b.disabled = false; } }
  async function konto() {
    try {
      const r = await sb('/auth/v1/signup', { method: 'POST', body: { email: usernameToEmail(a.user), password: a.pw, data: { username: a.user } } });
      if (!r.access_token) return fehler('Das hat nicht geklappt. Versuch es später nochmal.');
      saveSession(r, a.user);
    } catch (e) {
      const text = authErrorText(e, 'signup');
      if (/Benutzername/.test(text)) { geh('user'); setTimeout(() => fehler(text), 700); return; }
      return fehler(text);
    }
    // Ab hier gibt es das Konto. Klappt etwas nicht, holt die App es später nach
    // Lagen hier Daten eines anderen Kontos, sind sie jetzt weg: die eigenen Angaben noch einmal eintragen
    if (await syncAfterLogin() === 'leer') { angaben(); await pushNow(true); }
    adoptUsername(); try { await claimReferral(); } catch (e) { /* egal */ }
    a.code = await neuerNotfallCode(a.pw); a.pw = '';
    if (!a.code) return zu(enterApp);
    $('#recovery-code').textContent = a.code; vor(); // „Als Bild“ und „Kopieren“ benutzen die Knöpfe der alten Seite
  }
  function speichern() {
    if (!gespeichert) { localStorage.setItem(AGE_KEY, a.alter); if (!getAuth()) ohneKonto(); gespeichert = true; }
    if (!DIREKT) angaben();
  }
  function angaben() {
    const p = { ...state.profile }; 
    // Klasse und Schulart müssen zusammenpassen, auch wenn vorher schon etwas eingetragen war
    if (a.schule) { p.school = a.schule; if (!gradeLevels(p.school).list.includes(+p.grade)) delete p.grade; }
    if (a.klasse) { p.grade = a.klasse; if (!gradeLevels(p.school).list.includes(a.klasse)) delete p.school; }
    if (a.land) p.land = a.land; state.profile = p;
    save();
  }
  const fertig = () => { speichern(); enterApp(); };
  // Zum Schluss blendet die Anmeldung aus, dahinter steht die App
  function zu(tun) {
    clearTimeout(warte); document.body.classList.remove('age-check'); $('#age-gate').hidden = true; tun(); box.classList.add('zu'); box.inert = true;
    setTimeout(() => { box.remove(); for (const x of ['resize', 'scroll']) window.visualViewport?.removeEventListener(x, tastatur); }, RUHIG ? 30 : 340);
  }

  function geh(k) {
    if (!k) return; clearTimeout(warte); const nurStart = !box.isConnected; seite = k; s = S[k];
    const bauen = () => {
      box.classList.remove('weg'); box.classList.toggle('voll', !!s.voll); box.dataset.seite = k;
      const [[titel, ...inhalt], knoepfe] = SEITEN[k]();
      platz.replaceChildren(...s.bild()); platz.setAttribute('aria-hidden', String(k !== 'land'));
      ui.replaceChildren(el('h1', { id: 'an-titel', tabindex: '-1' }, titel), ...inhalt.filter(Boolean)); fuss.replaceChildren(...knoepfe); if (k === 'land') karteZeig();
      const n = FRAGEN.indexOf(k) + 1 || FRAGEN.length; $('i', balken).style.width = `${n / FRAGEN.length * 100}%`; balken.setAttribute('aria-valuenow', n); zurueckKnopf.style.visibility = k === 'konto' || k === 'code' ? 'hidden' : '';
      box.scrollTop = 0; const feldchen = $('.an-feld input', ui);
      if (feldchen && (matchMedia('(pointer: fine)').matches || k === 'pw')) feldchen.focus({ preventScroll: true }); else if (!nurStart) $('h1', ui).focus({ preventScroll: true });
    };
    if (nurStart || RUHIG) bauen(); else { box.classList.add('weg'); setTimeout(bauen, 150); }
  }

  const zurueckKnopf = el('button', { type: 'button', 'aria-label': 'Zurück', onclick: zurueck }, uiIcon('chevron-left')), balken = el('div', { class: 'an-balken', role: 'progressbar', 'aria-label': 'Fortschritt', 'aria-valuemin': 0, 'aria-valuemax': FRAGEN.length }, el('i'));
  const platz = el('div', { class: 'an-platz' }), ui = el('form', { class: 'an-ui', id: 'an-form', novalidate: true, onsubmit: (e) => { e.preventDefault(); absenden(); } }), fuss = el('div', { class: 'an-fuss' });
  const gucker = el('img', { class: 'an-guckt', src: $('#nc-boot-nico')?.getAttribute('src') || nicoSrc('guckt'), alt: '', width: 960, height: 522 });
  const box = el('div', { class: 'anm', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'an-titel' }, el('div', { class: 'an-oben' }, zurueckKnopf, balken), platz, ui, fuss, gucker);
  box.addEventListener('touchstart', () => {}, { passive: true }); // sonst zeigt Safari beim Antippen kein :active
  // Ist die Handy-Tastatur offen, passt sich die Seite in den freien Platz darüber ein: Frage, Feld und Knopf bleiben sichtbar
  function tastatur() {
    const v = window.visualViewport; if (!v || !box.isConnected) return;
    const auf = v.scale < 1.05 && document.documentElement.clientHeight - v.height > 120 && !!document.activeElement?.matches?.('.an-feld input');
    box.classList.toggle('tippt', auf); box.classList.toggle('eng', auf && v.height < 330);
    box.style.setProperty('--frei', `${v.height}px`); box.style.height = auf ? `${v.height}px` : ''; box.style.top = auf ? `${v.offsetTop}px` : ''; if (auf) box.scrollTop = 0;
  }
  for (const x of ['resize', 'scroll']) window.visualViewport?.addEventListener(x, tastatur);
  box.addEventListener('focusout', () => setTimeout(tastatur, 60));

  document.body.classList.add('age-check'); $('#age-gate').hidden = true; geh(ab || 'start'); document.body.append(box);
  $('meta[name="theme-color"]')?.setAttribute('content', '#14286e');
}
anmeldung();
