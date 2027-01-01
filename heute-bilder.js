/* NextClassmate – „Heute“ mit Nico: links steht, was gerade ist, rechts zeigt Nico eine Szene, die zur Tageszeit passt (nico-szene.js).
   Ohne Stundenplan steht dort der Satz aus tag.js, auf Wunsch die Berge aus landschaft.js. */
'use strict';

/* ---------- Was gerade ist ---------- */
function tbDaten({ s, tag, offen, rest }) {
  const unterwegs = ['stunde', 'pause', 'gleich'].includes(s.art), dran = tag.findIndex((x) => x.jetzt), an = !unterwegs ? -1 : dran >= 0 ? dran : tag.findIndex((x) => !x.war);
  const d = { art: s.art, tag, an, l: s.art === 'stunde' ? s.l : null }, noch = rest && `Noch ${rest.join(' ')}`, [bis, ...wo] = String(s.d || '').split(/\s· /);
  if (s.art === 'stunde') Object.assign(d, { titel: s.v, z1: `${noch}, ${bis}`, z2: wo.join(' · ') });
  else if (s.art === 'pause') Object.assign(d, { titel: 'Pause', z1: noch, z2: `${s.d} mit ${s.v}` });
  else if (s.art === 'gleich' && tdFrueh(s)) { // morgens: Beginn, Raum und Schluss in einer Zeile, daneben der ganze Tag
    const liste = tdTagListe(new Date());
    Object.assign(d, { frueh: true, tag: liste, an: liste.findIndex((x) => !x.aus), titel: s.v, z1: `Beginnt um ${s.start} Uhr${s.min < 100 ? `, in ${rest.join(' ')}` : ''}`, z2: [s.room, `Schluss um ${fmtMinutes(Math.max(...liste.filter((x) => !x.aus).map((x) => x.b)))} Uhr`].filter(Boolean).join('\u00a0· ') });
  } else if (s.art === 'gleich') Object.assign(d, { titel: s.v, z1: `Beginnt in ${rest.join(' ')}`, z2: s.d });
  else if (s.art === 'ferien') Object.assign(d, { titel: s.v, z1: s.big === 1 ? 'Heute ist der letzte freie Tag' : `Noch ${s.big} Tage frei`, z2: s.big === 1 ? '' : s.d });
  else Object.assign(d, { titel: s.art === 'aus' ? 'Geschafft' : 'Frei', z1: offen ? `Noch ${aufgabenWort(offen)}` : 'Alles erledigt', z2: s.d });
  return d;
}
function tbKopf(d) {
  const lang = Math.max(...d.titel.split(/[\s-]+/).map((w) => w.length));
  return el('div', { class: 'tb-text' }, el(d.l ? 'button' : 'p', { class: 'tb-titel', style: `--w:${lang}`, ...(d.l ? { type: 'button', title: 'Ausfall oder Vertretung eintragen', onclick: () => openChange(d.l, todayIso()) } : {}) }, d.titel),
    el('p', { class: 'tb-z1' }, d.z1), d.z2 && el('p', { class: 'tb-z2' }, d.z2));
}
// Der ganze Tag für Vorlesehilfen, im Bild steht er nur gezeichnet
const tbVorlesen = (d) => d.tag.length > 0 && el('p', { class: 'tb-lesen' }, `Heute: ${d.tag.map((x) => `${fmtMinutes(x.a)} ${x.n}${x.hin ? ` (${x.hin})` : ''}`).join(', ')}`);

/* ---------- Nico ---------- */
// Der normale Pullover ist Navy, auf der Fläche in Navy aber eine Spur heller, damit er sich abhebt. Eine selbst gewählte Farbe bleibt.
const tbPulli = () => { const p = nicoPulli(); return p.id === 'p-blau' ? { ...p, f: 'hue-rotate(-8deg) saturate(.86) brightness(.74)' } : p; };
function tbNico(d) {
  const szene = { gleich: 'morgens', stunde: 'unterricht', aus: 'schulaus', ferien: 'ferien', pause: '' }[d.art] ?? 'wochenende';
  // Die Liste rückt weiter, damit die laufende Stunde immer auf Höhe der Hand steht
  const liste = d.an >= 0 && el('ol', { class: 'tb-tafel', style: `--an:${d.an}`, 'aria-hidden': 'true' }, d.tag.map((x, i) => el('li', { class: i === d.an ? 'an' : x.war || x.aus ? 'war' : '', style: `--n:${i}` }, el('time', {}, fmtMinutes(x.a)), el('span', {}, x.n), x.hin && el('small', {}, x.hin))));
  return [tbKopf(d), el('div', { class: `tb-buehne ${liste ? '' : 'allein'} ${d.frueh ? `frueh ${d.tag.length > 6 ? 'viel' : ''}` : ''} ${szene ? `ns-${szene}` : ''}`, style: `--zahl:${d.tag.length}` }, szene === 'schulaus' && nicoKonfetti(), szene ? nicoSzene(szene) : nicoBild('fokus', { cls: 'tb-nico', gross: true, pulli: tbPulli() }), liste)];
}

function tbHeute(bild, neben) {
  const d = tbDaten(bild);
  return el('div', { class: 'hs tb' }, neben && el('p', { class: 'hs-neben' }, neben), tbNico(d), tbVorlesen(d));
}
