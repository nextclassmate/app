/* NextClassmate – Tools: Rechner, Dateien, Schrift, Fokus-Timer, Instrumente und Spiele. Dazu der Kopf der Einstellungen mit deinem Profil. */
'use strict';

function renderProfil() {
  const a = getAuth(), konto = a && a.mode === 'account', p = state.profile || {}, name = p.name || (konto ? a.username : 'Gast');
  const klasse = p.grade ? (/^\d/.test(p.grade) ? `Klasse ${p.grade}` : p.grade) : '';
  const mehr = $('#ueber-dich'), zeig = (e) => { mehr.hidden = !mehr.hidden; e.currentTarget.textContent = mehr.hidden ? 'Bearbeiten' : 'Fertig'; e.currentTarget.setAttribute('aria-expanded', String(!mehr.hidden)); };
  $('#profil-main').replaceChildren(el('span', { class: 'nn-avatar' }, name.slice(0, 1).toUpperCase()),
    el('div', {}, el('h2', {}, name), el('p', {}, [klasse, p.school].filter(Boolean).join(', ') || 'Klasse und Schule sind noch nicht eingetragen.')),
    el('button', { type: 'button', class: 'btn small-btn', 'aria-expanded': String(!mehr.hidden), 'aria-controls': 'ueber-dich', onclick: zeig }, mehr.hidden ? 'Bearbeiten' : 'Fertig'));
}

// Musikinstrumente gehören zu den Tools und zum Fach Musik. Von hier aus führt der Pfeil zurück zu den Tools
function musikAuf(teil, instrument = null) {
  musTab = teil; localStorage.setItem('schulplaner.musictab', teil);
  mi3.cur = instrument; mi3Save(); musikTools = true; showView('music');
}
function renderWerkzeuge() {
  const teil = (k) => () => rechnerAuf(k);
  const los = (k) => { if (toNeu) k.classList.add('los'); return k; }; // beim ersten Zeigen bewegen sich die Bilder
  $('#werkzeuge-main').replaceChildren(
    el('div', { class: 'to-gross sechs' },
      toKachel('rechner', 'Rechner', 'Mit Rechenweg und Graphen', toRechner(), teil()),
      los(biKachel('dateien', 'Meine Dateien', 'Blätter scannen und ablegen', () => showView('dateien'))),
      toKachel('schrift', 'Meine Schrift', 'Text in deiner Handschrift', toSchrift(), () => showView('font')),
      toKachel('fokus', 'Fokus-Timer', 'Lernen ohne Ablenkung', toFokus(fokusW.min), () => showView('fokus')),
      toKachel('spiele', 'Spiele', 'Kurze Pause zwischendurch', toSpiele(), () => showView('spiele')),
      los(biKachel('musik', 'Musik', 'Instrumente, Metronom, Gehör und Noten', () => showView('musik')))),
    el('h2', { class: 'ui-label' }, 'Mehr zum Rechnen'),
    el('div', { class: 'to-gross fuenf' },
      los(biKachel('prozent', 'Prozent und Zinsen', 'Auch Dreisatz und Rabatt', teil('proz'))),
      los(biKachel('einheiten', 'Einheiten umrechnen', 'Länge, Fläche, Zeit und mehr', teil('umr'))),
      los(biKachel('geometrie', 'Geometrie', 'Flächen, Volumen und Umfang', teil('form'))),
      los(biKachel('zahlen', 'Zahlen untersuchen', 'Teiler, ggT, kgV und Primzahlen', teil('zahl'))),
      los(biKachel('funktion', 'Funktion bestimmen', 'Steckbriefaufgaben mit Rechenweg', teil('stk')))));
  toNeu = false;
}
// Alles zur Musik auf einer Seite: oben die großen Werkzeuge, darunter die Instrumente
function renderMusik() {
  const instr = (k, name, auf) => el('button', { type: 'button', class: 'to-instr', onclick: auf }, m8Art(k), el('b', {}, name));
  $('#musik-main').replaceChildren(
    el('div', { class: 'to-gross' },
      biKachel('musik', 'Klavier', 'Direkt losspielen', () => musikAuf('spielen')),
      biKachel('metronom', 'Metronom', 'Hält dein Tempo beim Üben', () => musikAuf('werkzeuge')),
      biKachel('gehoer', 'Noten und Gehör üben', 'Noten lesen, Töne erkennen', () => musikAuf('ueben')),
      biKachel('notenblatt', 'Noten schreiben', 'Eigene Melodien aufschreiben und anhören', () => musikAuf('schreiben'))),

    el('h2', { class: 'ui-label' }, 'Musikinstrumente'),
    el('div', { class: 'to-musik' }, instr('klavier', 'Klavier', () => musikAuf('spielen')), Object.entries(MI3_DEFS).map(([k, d]) => instr(k, d.name, () => musikAuf('instrumente', k))),
      instr('drums', 'Schlagzeug', () => { musikAuf('spielen'); setTimeout(() => $('#music-main .mus-drums')?.scrollIntoView(), 60); })));
}
