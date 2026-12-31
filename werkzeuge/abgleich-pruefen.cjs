// Prüft das Zusammenführen von zwei Geräten: node werkzeuge/abgleich-pruefen.cjs
const { agAbdruck, agZusammen, agText } = require('../abgleich.js'), assert = require('assert');
const kopie = (x) => JSON.parse(JSON.stringify(x)), basis = { homework: [{ id: 'a', text: 'eins', done: false }, { id: 'b', text: 'zwei', done: false }], timetable: { '0-0': { subject: 'Mathe' } }, rewards: { days: ['2026-01-01'], coins: 5 }, decks: [{ id: 'd', name: 'Vok', cards: [{ id: 'k1', q: 'x' }] }], profile: {} };
const pruef = (name, hier, dort, soll) => { const h = kopie(basis), d = kopie(basis); hier(h); dort(d); const r = agZusammen(agAbdruck(basis), h, d); soll(r); console.log('ok ', name); };
pruef('beide fügen etwas hinzu', (h) => h.homework.push({ id: 'h', text: 'Handy' }), (d) => d.homework.push({ id: 'i', text: 'iPad' }), (r) => assert.deepEqual(r.homework.map((x) => x.id).sort(), ['a', 'b', 'h', 'i']));
pruef('hier gelöscht, dort unverändert', (h) => h.homework.shift(), (d) => { d.profile.name = 'Mia'; }, (r) => { assert.deepEqual(r.homework.map((x) => x.id), ['b']); assert.equal(r.profile.name, 'Mia'); });
pruef('dort gelöscht, hier unverändert', (h) => { h.profile.grade = 9; }, (d) => d.homework.pop(), (r) => assert.deepEqual(r.homework.map((x) => x.id), ['a']));
pruef('hier gelöscht, dort geändert: bleibt', (h) => h.homework.shift(), (d) => { d.homework[0].done = true; }, (r) => assert.equal(r.homework.find((x) => x.id === 'a').done, true));
pruef('verschiedene Felder desselben Eintrags', (h) => { h.homework[0].done = true; }, (d) => { d.homework[0].text = 'neu'; }, (r) => assert.deepEqual(r.homework[0], { id: 'a', text: 'neu', done: true }));
pruef('dasselbe Feld: das Gerät in der Hand gilt', (h) => { h.homework[0].text = 'hier'; }, (d) => { d.homework[0].text = 'dort'; }, (r) => assert.equal(r.homework[0].text, 'hier'));
pruef('Lerntage gehen nicht verloren', (h) => h.rewards.days.push('2026-01-02'), (d) => d.rewards.days.push('2026-01-03'), (r) => assert.equal(r.rewards.days.length, 3));
pruef('Karten im selben Stapel', (h) => h.decks[0].cards.push({ id: 'k2', q: 'h' }), (d) => d.decks[0].cards.push({ id: 'k3', q: 'd' }), (r) => assert.equal(r.decks[0].cards.length, 3));
pruef('Stundenplan: Stunde gelöscht und andere ergänzt', (h) => { delete h.timetable['0-0']; }, (d) => { d.timetable['1-1'] = { subject: 'Bio' }; }, (r) => assert.deepEqual(r.timetable, { '1-1': { subject: 'Bio' } }));
pruef('leere Listen', (h) => { h.homework = []; }, (d) => { d.decks = []; }, (r) => { assert.deepEqual(r.homework, []); assert.deepEqual(r.decks, []); });
// Zufallsprobe: ändert nur eine Seite, kommt genau diese Seite heraus. Die Reihenfolge der Felder ist egal
for (let i = 0; i < 3000; i++) { const z = kopie(basis), w = () => Math.floor(Math.random() * 4); for (let n = 0; n < 5; n++) { const t = w(); if (!t) z.homework.push({ id: Math.random().toString(36), text: String(w()) }); else if (t === 1) z.homework.splice(w(), 1); else if (t === 2) z.timetable[`${w()}-${w()}`] = { subject: String(w()) }; else delete z.timetable[Object.keys(z.timetable)[0]]; }
  const sortiert = (x) => agText({ ...x, homework: Object.fromEntries(x.homework.map((h) => [h.id, h])) }), A = agAbdruck(basis);
  assert.equal(sortiert(agZusammen(A, z, kopie(basis))), sortiert(z)); assert.equal(sortiert(agZusammen(A, kopie(basis), z)), sortiert(z)); }
console.log('ok  6000 Zufallsproben');
