/* NextClassmate – Anmeldung beim ersten Öffnen: eine Frage je Seite, darüber Nico oder etwas zum Antippen (Karte, Kalender).
   Die Startseite sieht aus wie der Ladebildschirm: Navy, das Logo, und Nico guckt an derselben Stelle von unten herein.
   Alle Angaben außer dem Alter sind freiwillig und bleiben auf dem Gerät. Ein Konto gibt es ab 16, Jüngere sind nach „Passt“ fertig.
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
  const a = { alter: ALTER || '', name: '', schule: '', klasse: 0, land: '', fach: '', datum: '', min: 0, user: '', pw: '', code: '' };
  const heute = todayIso(), tageBis = (d) => Math.round((new Date(`${d}T12:00`) - new Date(`${heute}T12:00`)) / 864e5), tage = (n) => `${n} ${n === 1 ? 'Tag' : 'Tage'}`;
  function ferien() {
    if (!a.land || a.schule === 'Uni / Hochschule') return null;
    const f = (FERIEN[LAND_CODES[a.land]] || []).find(([, ende]) => ende >= heute); if (!f) return null;
    const jetzt = f[0] <= heute; return { name: f[2], jetzt, n: jetzt ? tageBis(f[1]) + 1 : tageBis(f[0]) };
  }
  const stufen = () => { const g = gradeLevels(a.schule); return { ...g, list: ['Gymnasium', 'Gesamtschule'].includes(a.schule) ? g.list.filter((n) => n > 4) : g.list }; };

  /* ---------- Bilder: was über der Frage steht ---------- */
  const FAECHER = ['Mathe', 'Deutsch', 'Englisch', 'Chemie', 'Bio', 'Geschichte'];
  const CODE_LAND = Object.fromEntries(Object.entries(LAND_CODES).map(([name, c]) => [`DE-${c}`, name]));
  const NS = 'http://www.w3.org/2000/svg', knoten = (t, at = {}, ...k) => { const n = document.createElementNS(NS, t); Object.entries(at).forEach(([x, y]) => n.setAttribute(x, y)); n.append(...k); return n; };
  const nico = (pose) => nicoBild(pose, { gross: true, pulli: {} }); // immer im blauen Pullover, der hebt sich vom Navy ab
  let kal = { j: +heute.slice(0, 4), m: +heute.slice(5, 7) - 1 };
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
  // Kalender zum Antippen, von heute an zwölf Monate
  function kalender(nimm) {
    const kasten = el('div', { class: 'an-kal' }), m0 = +heute.slice(0, 4) * 12 + +heute.slice(5, 7) - 1;
    const zeig = () => {
      const m = kal.j * 12 + kal.m, erster = (new Date(kal.j, kal.m, 1).getDay() + 6) % 7, n = new Date(kal.j, kal.m + 1, 0).getDate();
      const blatt = (d, icon, name, zu) => el('button', { type: 'button', 'aria-label': name, disabled: zu, onclick: () => { kal = { j: Math.floor((m + d) / 12), m: (m + d) % 12 }; zeig(); } }, uiIcon(icon));
      kasten.replaceChildren(el('div', { class: 'an-kal-kopf' }, el('b', { 'aria-live': 'polite' }, `${new Date(kal.j, kal.m, 1).toLocaleDateString('de-DE', { month: 'long' })} ${kal.j}`), blatt(-1, 'chevron-left', 'Voriger Monat', m <= m0), blatt(1, 'chevron-right', 'Nächster Monat', m >= m0 + 11)),
        el('div', { class: 'an-kal-tage' }, ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((d) => el('span', {}, d)), Array.from({ length: n }, (_, i) => {
          const tag = `${kal.j}-${String(kal.m + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`;
          return el('button', { type: 'button', class: tag === heute ? 'heute' : '', style: i ? '' : `grid-column:${erster + 1}`, disabled: tag < heute, 'aria-pressed': String(tag === a.datum), 'aria-label': new Date(`${tag}T12:00`).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' }), onclick: () => nimm(tag) }, i + 1);
        })));
    };
    kasten.zeig = zeig; zeig(); return kasten;
  }
  // Zum Schluss: was eingestellt ist, als ruhige Liste
  function uebersicht() {
    const f = ferien(), l = [];
    if (a.datum) l.push([`${a.fach === 'Kein Test' || !a.fach ? '' : `${a.fach}-`}Test`, tageBis(a.datum) ? `noch ${tage(tageBis(a.datum))}` : 'heute']);
    if (f) l.push([f.name, f.jetzt ? `noch ${tage(f.n)}` : `in ${f.n} ${f.n === 1 ? 'Tag' : 'Tagen'}`]);
    if (a.klasse) l.push([a.schule || 'Schule', stufen().unit(a.klasse)]);
    l.push(['Fokus-Timer', `${a.min || 25} Minuten`]);
    return el('dl', { class: 'an-liste' }, l.map(([t, d]) => el('div', {}, el('dt', {}, t), el('dd', {}, d))));
  }
  // zeit: So lange bleibt eine Auswahl sichtbar, bevor die nächste Frage kommt
  const S = {
    start: { voll: 1, bild: () => [logo()] },
    alter: { zeit: 0.4, bild: () => [nico('hallo')] }, name: { bild: () => [nico('zeigt')] }, schule: { zeit: 0.4, bild: () => [nico('liest')] }, klasse: { zeit: 0.4, bild: () => [nico('daumen')] },
    land: { bild: () => [karte(s.nimm)] }, fach: { zeit: 0.4, bild: () => [nico('denkt')] }, datum: { bild: () => [s.kalender = kalender(s.nimm)] }, fokus: { zeit: 0.4, bild: () => [nico('fokus')] },
    fertig: { bild: () => [nico('jubelt')] }, konto: { bild: () => [nico('zeigt')] }, user: { bild: () => [nico('hallo')] }, pw: { bild: () => [nico('denkt')] }, code: { bild: () => [nico('daumen')] },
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
    name: () => { const knopf = weiter('Weiter', { disabled: !a.name.trim() });
      return [['Wie heißt du?', el('p', {}, 'Vorname oder Spitzname, wie du magst.'), feld({ value: a.name, maxlength: 20, placeholder: 'Dein Name', autocomplete: 'given-name', autocapitalize: 'words', enterkeyhint: 'next', oninput: (e) => { a.name = e.target.value; knopf.disabled = !a.name.trim(); if ($('.an-fehler', box).textContent) fehler(); } }), meldung()], [knopf, link('Überspringen', () => { a.name = ''; vor(); })]]; },
    schule: () => [['Auf welche Schule gehst du?', wahl([['Gymnasium'], ['Realschule'], ['Gesamtschule'], ['Hauptschule'], ['Grundschule'], ['Berufsschule'], ['Uni / Hochschule', 'Uni'], ['Andere Schule', 'Andere']], a.schule, 'zwei', (x) => { if (x !== a.schule) a.klasse = 0; a.schule = x; gewaehlt(); })], [link('Überspringen', () => { a.schule = ''; a.klasse = 0; vor(); })]],
    klasse: () => { const g = stufen(); return [[{ Klasse: 'In welche Klasse gehst du?', Lehrjahr: 'In welchem Lehrjahr bist du?', Semester: 'In welchem Semester bist du?' }[g.label], el('p', {}, 'Du bekommst Lernzettel, die zu dir passen.'), wahl(g.list.map((n) => [n]), a.klasse, 'fuenf', (x) => { a.klasse = x; gewaehlt(); })], [link('Überspringen', () => { a.klasse = 0; vor(); })]]; },
    land: () => { const knopf = weiter('Weiter', { disabled: !a.land }), platz = el('div', { 'aria-live': 'polite' }), huelle = el('div', { class: 'an-land' });
      const zeig = () => { const f = ferien(); huelle.classList.toggle('da', !!a.land); knopf.disabled = !a.land; sel.value = a.land; karteZeig(); platz.replaceChildren(...(f ? [el('div', { class: 'an-ferien' }, el('span', {}, f.name), el('b', {}, f.jetzt ? `noch ${tage(f.n)}` : `in ${f.n} ${f.n === 1 ? 'Tag' : 'Tagen'}`))] : [])); };
      const nimm = (l) => { if (!l || l === a.land) return; a.land = l; zeig(); gewaehlt(); };
      const sel = el('select', { 'aria-labelledby': 'an-titel', onchange: (e) => nimm(e.target.value) }, el('option', { value: '', disabled: true }, 'Tippe auf die Karte oder hier'), Object.keys(LAND_CODES).map((l) => el('option', { value: l }, l)));
      huelle.append(sel, uiIcon('chevron-down')); zeig();
      s.nimm = nimm;
      return [['In welchem Bundesland?', el('p', {}, 'Dann siehst du, wann Ferien sind.'), huelle, platz], [knopf, link('Überspringen', () => { a.land = ''; vor(); })]]; },
    fach: () => { const nimm = (x) => { a.fach = x; if (x === 'Kein Test') a.datum = ''; gewaehlt(); };
      const mehr = (x) => { if (x !== 'Andere') return nimm(x); $('.an-wahl', box).replaceWith(wahl([...COMMON_SUBJECTS.filter((f) => !FAECHER.includes(f)).map((f) => [f]), ['Kein Test']], a.fach, 'zwei viele', nimm)); $('.an-wahl .an-o', box).focus({ preventScroll: true }); };
      return [['Worin schreibst du als Nächstes einen Test?', wahl([...['Mathe', 'Deutsch', 'Englisch', 'Bio', 'Chemie', 'Geschichte'].map((f) => [f]), ['Andere', a.fach && !FAECHER.includes(a.fach) && a.fach !== 'Kein Test' ? a.fach : 'Andere'], ['Kein Test']], a.fach, 'zwei', mehr)], []]; },
    datum: () => { const knopf = weiter('Weiter', { disabled: !a.datum }), raus = el('output', {}), pfeil = (d, icon, name) => el('button', { type: 'button', class: 'an-o', 'aria-label': name, onclick: () => nimm(iso(addDays(new Date(`${a.datum || heute}T12:00`), a.datum || d > 0 ? d : 0))) }, uiIcon(icon)), minus = pfeil(-1, 'chevron-left', 'Einen Tag früher'), plus = pfeil(1, 'chevron-right', 'Einen Tag später');
      const zeig = () => { raus.className = a.datum ? 'da' : ''; knopf.disabled = !a.datum; minus.disabled = !a.datum || a.datum <= heute; const n = a.datum && tageBis(a.datum); raus.replaceChildren(...(a.datum ? [el('span', {}, new Date(`${a.datum}T12:00`).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' }).replace('.,', ',')), el('span', {}, n === 0 ? 'heute' : n === 1 ? 'morgen' : tage(n))] : ['Tippe auf einen Tag'])); };
      const nimm = (d) => { if (d < heute) return; a.datum = d; kal = { j: +d.slice(0, 4), m: +d.slice(5, 7) - 1 }; zeig(); s.kalender?.zeig(); gewaehlt(); };
      s.nimm = nimm;
      zeig(); return [[a.fach ? `Wann ist der ${a.fach}-Test?` : 'Wann ist der Test?', el('p', {}, 'Dann siehst du immer, wie viel Zeit noch ist.'), el('div', { class: 'an-tag' }, minus, raus, plus)], [knopf, link('Weiß ich noch nicht', () => { a.datum = ''; vor(); })]]; },
    fokus: () => [['Wie lange lernst du am Stück?', el('p', {}, 'So stellen wir deinen Fokus-Timer ein.'), wahl([15, 25, 45, 60].map((n) => [n, `${n} min`]), a.min, 'zwei', (x) => { a.min = x; gewaehlt(); })], [link('Überspringen', () => { a.min = 0; vor(); })]],
    fertig: () => [[a.name.trim() ? `Passt, ${a.name.trim()}.` : 'Passt.', el('p', {}, 'Das ist jetzt für dich eingestellt.'), uebersicht()], [weiter(a.alter === 'ok' && ACCOUNTS_READY ? 'Weiter' : 'Los geht’s')]],
    konto: () => [['Auch auf anderen Geräten lernen?', el('p', {}, 'Mit Konto hast du alles auf Handy, iPad und Computer. Ohne Konto bleibt es auf diesem Gerät.')], [weiter('Konto erstellen'), el('button', { type: 'button', class: 'an-btn rand', onclick: () => zu(hinein) }, 'Ohne Konto weiter')]],
    user: () => [['Denk dir einen Benutzernamen aus', el('p', {}, 'Kein echter Name, keine E-Mail nötig.'), feld({ name: 'username', value: a.user, maxlength: 20, placeholder: 'Benutzername', autocomplete: 'username', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'next', oninput: (e) => { a.user = e.target.value.trim(); if ($('.an-fehler', box).textContent) fehler(); } }), meldung()], [weiter(), link('Doch ohne Konto weiter', () => zu(hinein))]],
    pw: () => { const staerke = el('div', { class: 'an-staerke', 'aria-hidden': 'true' }, Array.from({ length: 8 }, () => el('i'))), zeig = () => $$('i', staerke).forEach((x, i) => x.classList.toggle('da', i < a.pw.length));
      const f = feld({ name: 'password', type: 'password', value: a.pw, placeholder: 'Passwort', autocomplete: 'new-password', enterkeyhint: 'go', oninput: (e) => { a.pw = e.target.value; zeig(); if ($('.an-fehler', box).textContent) fehler(); } }, el('button', { type: 'button', 'aria-label': 'Passwort anzeigen', 'aria-pressed': 'false', onclick: (e) => { const i = $('input', f), an = i.type === 'password'; i.type = an ? 'text' : 'password'; e.currentTarget.setAttribute('aria-pressed', String(an)); } }, uiIcon('eye')));
      zeig(); return [['Und ein Passwort', el('p', {}, 'Mindestens 8 Zeichen.'), el('input', { type: 'text', name: 'username', autocomplete: 'username', value: a.user, hidden: true, readonly: true }), f, staerke, meldung()], [weiter('Konto erstellen'), el('p', { class: 'an-recht' }, 'Damit stimmst du den ', el('a', { href: 'rechtliches.html#nutzung', target: '_blank' }, 'Nutzungsbedingungen'), ' zu. Infos zu deinen Daten: ', el('a', { href: 'rechtliches.html#datenschutz', target: '_blank' }, 'Datenschutz'))]]; },
    code: () => { const knopf = weiter('Ich habe ihn gesichert'); return [['Dein Notfall-Code', el('p', {}, 'Passwort vergessen? Nur mit diesem Code kommst du wieder rein. Heb ihn gut auf.'), el('div', { class: 'an-code' }, a.code)], [el('button', { type: 'button', class: 'an-btn', onclick: () => $('#recovery-image').click() }, 'Als Bild speichern'), link('Kopieren', () => $('#recovery-copy').click()), Object.assign(knopf, { className: 'an-btn rand' })]]; },
  };

  /* ---------- Ablauf ---------- */
  const FOLGE = ['start', 'alter', 'name', 'schule', 'klasse', 'land', 'fach', 'datum', 'fokus', 'fertig', 'konto', 'user', 'pw', 'code'];
  const FRAGEN = FOLGE.filter((k) => k !== 'start' && k !== 'fertig' && !(k === 'alter' && ALTER));
  const dabei = (k) => !(k === 'alter' && ALTER) && !(k === 'klasse' && !a.schule) && !(k === 'land' && a.schule === 'Uni / Hochschule') && !(k === 'datum' && (!a.fach || a.fach === 'Kein Test'));
  let seite = 'start', s = S.start, sperre = false, gespeichert = false;
  const nachbar = (r) => { let i = FOLGE.indexOf(seite) + r; while (FOLGE[i] && !dabei(FOLGE[i])) i += r; return FOLGE[i]; };
  const vor = () => geh(nachbar(1));
  // Nach „Passt“ ist gespeichert, nach dem Konto gibt es kein Zurück mehr
  const zurueck = () => { const z = nachbar(-1); if (z && seite !== 'konto' && seite !== 'code') geh(z); };

  // Weiter-Knopf oder Eingabetaste
  async function absenden() {
    if (sperre) return;
    if (seite === 'name') { a.name = a.name.trim(); if (a.name && !nameErlaubt(a.name)) return fehler(NAME_GESPERRT); }
    if (seite === 'fertig') { speichern(); if (a.alter !== 'ok' || !ACCOUNTS_READY) return zu(hinein); }
    if (seite === 'user') {
      if (!USERNAME_RE.test(a.user)) return fehler('3 bis 20 Zeichen: Buchstaben ohne Umlaute, Zahlen und _ . -');
      if (!nameErlaubt(a.user)) return fehler(NAME_GESPERRT);
      const frei = await beschaeftigt(() => sb('/rest/v1/rpc/username_available', { method: 'POST', body: { name: a.user } }).catch((e) => e));
      if (frei === false) return fehler('Diesen Benutzernamen gibt es schon. Nimm bitte einen anderen.');
      if (frei !== true) return fehler(authErrorText(frei instanceof Error ? frei : {}, 'signup'));
    }
    if (seite === 'pw') { { const schwach = passwortSchwach(a.pw, a.user); if (schwach) return fehler(schwach); } return beschaeftigt(konto); }
    if (seite === 'code') { $('#recovery-code').textContent = ''; return zu(hinein); }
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
    if (!a.code) return zu(hinein);
    $('#recovery-code').textContent = a.code; vor(); // „Als Bild“ und „Kopieren“ benutzen die Knöpfe der alten Seite
  }
  function speichern() {
    if (!gespeichert) { localStorage.setItem(AGE_KEY, a.alter); if (!getAuth()) ohneKonto(); gespeichert = true; }
    if (!DIREKT) angaben();
  }
  function angaben() {
    const p = { ...state.profile }; if (a.name) p.name = a.name; if (a.schule) p.school = a.schule; if (a.klasse) p.grade = a.klasse; if (a.land) p.land = a.land; state.profile = p;
    if (a.datum && a.fach) { ensureSubject(a.fach); state.events.push({ id: uid(), type: 'test', title: '', subject: a.fach, date: a.datum, note: '' }); }
    if (a.min) { fokusW.min = a.min; fokusMerken(); }
    save();
  }
  // Beim ersten Besuch geht es mit der Einführung zum Mitmachen weiter (einfuehrung.js), sie liegt schon da, wenn die Anmeldung ausblendet
  const NEU = !ab && !ALTER && !localStorage.getItem('schulplaner.tutorial');
  const hinein = () => { enterApp(); if (NEU && typeof showTutorial === 'function') showTutorial(); };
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
      platz.replaceChildren(...s.bild()); platz.setAttribute('aria-hidden', String(!['land', 'datum'].includes(k)));
      ui.replaceChildren(el('h1', { id: 'an-titel', tabindex: '-1' }, titel), ...inhalt.filter(Boolean)); fuss.replaceChildren(...knoepfe); if (k === 'land') karteZeig();
      const n = FRAGEN.indexOf(k === 'fertig' ? 'fokus' : k) + 1; $('i', balken).style.width = `${n / FRAGEN.length * 100}%`; balken.setAttribute('aria-valuenow', n); zurueckKnopf.style.visibility = k === 'konto' || k === 'code' ? 'hidden' : '';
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
