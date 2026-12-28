/* NextClassmate – Lernplan und Ordner: Zu jedem Test zeigt der Lernplan die Blätter, Fotos und Notizen aus dem Ordner des Fachs, auch in der
   Lernrunde bei „Heft und Buch“. Und wer einen Test einträgt, wird gefragt, ob daraus gleich ein Lernplan werden soll.
   Gelesen wird nur aus dateien.js, alles bleibt auf dem Gerät. Aussehen in lernplan.css. */
'use strict';

/* ---------- Blätter aus dem Ordner ---------- */
const lpoWorte = (t) => String(t).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 3);
// Alles aus dem Fachordner und seinen Unterordnern, außer Themen, die stehen schon im Plan. Was im Namen, in der ersten Zeile oder im Ordner
// zum Thema passt, kommt zuerst, danach das Neueste
function lpoAus(S, e, themen = topicsOf(e)) {
  const f = fachOf(e.subject), o = e.subject && (S.oben.find((x) => sameSubject(x.name, e.subject)) || S.oben.find((x) => f && fachOf(x.name) === f)); if (!o) return null;
  const worte = [...new Set(themen.flatMap(lpoWorte))], passt = (d) => { const t = `${d.name} ${d.kurz || ''} ${S.orte.get(daOrtVon(d))?.name || ''}`.toLowerCase(); return worte.some((w) => t.includes(w)) ? 1 : 0; };
  return { key: o.key, name: o.name, l: S.alles(o).filter((d) => d.art !== 'thema').map((d) => [d, passt(d)]).sort((x, y) => y[1] - x[1] || y[0].am - x[0].am).map(([d]) => d) };
}
const lpoBlatt = (d) => el('button', { type: 'button', class: 'lpo-blatt', onclick: () => daZeigen(d) }, el('span', { 'aria-hidden': 'true' }, d.mini ? el('img', { src: d.mini, alt: '' }) : d.art === 'notiz' && d.kurz ? el('i', {}, d.kurz) : uiIcon(d.art === 'notiz' ? 'sticky-note' : 'file-text')), el('b', { class: 'keep-emo' }, d.name));
let lpoStand = null; // der zuletzt gelesene Stand, damit beim Neuzeichnen nichts springt
// Auf „Heute“: je Test eine Reihe. Ist noch nichts da, steht dort, wie man etwas hineinlegt
function lpoBlaetter(p) {
  const box = el('section', { class: 'lpo papier', hidden: true }); if (!window.indexedDB) return box;
  const zeig = () => {
    const je = []; for (const e of p.tests) { const x = lpoAus(lpoStand, e); if (x && !je.some((y) => y.key === x.key)) je.push(x); }
    const voll = je.filter((x) => x.l.length), zeilen = (voll.length ? voll : je.slice(0, 1)).slice(0, 3); box.hidden = !zeilen.length;
    box.replaceChildren(...zeilen.map((x) => el('div', {}, el('header', {}, el('h2', {}, `Blätter für ${x.name}`), x.l.length > 0 && el('button', { type: 'button', class: 'lp-link', onclick: () => daAuf(x.key) }, 'Zum Ordner')),
      x.l.length ? el('div', { class: 'lpo-reihe' }, x.l.slice(0, 8).map(lpoBlatt)) : el('div', { class: 'lpo-leer' }, el('p', {}, 'Leg Arbeitsblätter, Fotos vom Heft oder Notizen in den Ordner. Dann hast du sie hier beim Lernen gleich zur Hand.'), el('button', { type: 'button', class: 'btn', onclick: () => daAuf(x.key) }, 'Ordner öffnen')))));
  };
  if (lpoStand) zeig(); daStand().then((S) => { lpoStand = S; if (box.isConnected || box.hidden) zeig(); }).catch(() => {}); // im privaten Modus gibt es keine Ordner
  return box;
}
// In der Lernrunde bei „Heft und Buch“: dieselben Blätter, passend zum Thema
function lpoRunde(b) {
  const box = el('div', { class: 'lpo-runde', hidden: true }); if (!window.indexedDB) return box;
  daStand().then((S) => { const x = lpoAus(S, b.e, b.art === 'wdh' ? topicsOf(b.e) : [b.t]); if (!x?.l.length) return; box.hidden = false; box.replaceChildren(el('h2', {}, `Aus deinem Ordner ${x.name}`), el('div', { class: 'lpo-reihe' }, x.l.slice(0, 6).map(lpoBlatt))); }).catch(() => {});
  return box;
}

/* ---------- Vom Heft zum Lernplan ---------- */
const lpoKann = (e) => DR_TESTS.includes(e?.type) && e.subject && e.date > todayIso();
function lpoFrage(e) {
  if (!lpoKann(e) || e.lerntage?.length) return;
  const dlg = npDialog('Gleich einen Lernplan machen?', 'np-lernplan', el('div', { class: 'np-in lpo-frage' }, el('p', {}, el('b', {}, [lpWas(e), e.subject].join(' ')), ` ist ${drWann(e.date)}. Der Plan verteilt die Themen auf deine Lerntage.`),
    el('button', { type: 'button', class: 'btn primary', onclick: () => { dlg.close(); lpNeuAuf(e); } }, 'Ja, Lernplan machen'), el('button', { type: 'button', class: 'btn', onclick: () => dlg.close() }, 'Später')));
}
// Im Fenster eines Tests: zum Plan oder einen machen
$('#tv-plan').addEventListener('click', () => { const e = viewingTest; dlgTestView.close(); if (!e) return; if (e.lerntage?.length) { lpWahl = e.id; showView('lernplan'); } else lpNeuAuf(e); });
{ const o = viewTest; viewTest = function (e) { const k = $('#tv-plan'); k.hidden = !lpoKann(e); k.replaceChildren(uiIcon('calendar-check'), e.lerntage?.length ? 'Zum Lernplan' : 'Lernplan machen'); return o(e); }; }
