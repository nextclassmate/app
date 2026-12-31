/* NextClassmate – Formelsammlung: Im Lernzettel eine Formel antippen, und sie liegt im Ordner des Fachs.
   Gespeichert wird wie bei den Lesezeichen unter state.wissen (formeln: Thema, Formel als LaTeX, Name), also auch in Sicherung und Abgleich.
   Es sind nur Formeln aus den Lernzetteln der App, nichts Eigenes. Aussehen unten in wissen.css. */
'use strict';

const FO_MAX = 500, FO_FAECHER = ['mathe', 'physik', 'chemie']; // hier steht die Formelsammlung auch leer im Ordner
const foAlle = () => { const w = wData(); return (w.formeln = (Array.isArray(w.formeln) ? w.formeln : []).filter((x) => x && [x.k, x.t, x.n].every((s) => typeof s === 'string'))); };
const foVon = (f) => foAlle().filter((x) => x.k.startsWith(`${f}/`));
const foHat = (k, t) => foAlle().some((x) => x.k === k && x.t === t);
// Merken oder wieder herausnehmen, gibt zurück, ob sie jetzt gemerkt ist
function foTausch(x) {
  const w = wData(), da = foHat(x.k, x.t);
  if (!da && foAlle().length >= FO_MAX) { toast(`Mehr als ${FO_MAX} Formeln passen nicht hinein. Nimm zuerst eine heraus.`); return false; }
  w.formeln = da ? foAlle().filter((y) => y.k !== x.k || y.t !== x.t) : [...foAlle(), { k: x.k, t: x.t, n: x.n }];
  save(); buzz?.(10); return !da;
}

/* ---------- Welche Formeln man merken kann ---------- */
const foOhneText = (t) => t.replace(/\\(?:text|mathrm|operatorname)\s*\{[^{}]*\}/g, ' ').replace(/\\(?:begin|end)\{[^{}]*\}/g, ' ');
// Buchstaben und griechische Zeichen, aber keine Befehle wie \frac oder \cdot
const foZeichen = (t) => foOhneText(t).replace(/\\(alpha|beta|gamma|delta|Delta|lambda|mu|sigma|omega|varphi|phi|rho|theta|epsilon|varepsilon|eta|tau|Phi|Omega|sin|cos|tan|log|ln|lg)\b/g, 'x').replace(/\\[A-Za-z]+/g, ' ').match(/[A-Za-z]/g)?.length || 0;
// Mitten im Satz stehen auch Rechnungen mit Zahlen. Merken kann man nur, was wie eine allgemeine Formel aussieht
function foPasst(t) {
  const i = t.indexOf('='); if (i < 1 || /\{,\}|\\ce|\\dots|\\to/.test(t)) return false;
  if ((t.replace(/_\{?\d+\}?/g, '').match(/\d+/g) || []).some((z) => +z > 4 && !['100', '90', '180', '360'].includes(z))) return false;
  const l = t.slice(0, i), r = t.slice(i + 1); if (!foZeichen(l)) return false;
  return foZeichen(r) > 0 || (foZeichen(l) > 1 && /[+\-]|\\cdot/.test(l));
}
const foText = (n) => { const c = n.cloneNode(true); $$('.katex-mathml', c).forEach((x) => x.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); };
// Name: in Tabellen Zeile und Spalte, in Listen das Wort vor dem Doppelpunkt, sonst die Überschrift darüber
function foName(k, body, a) {
  const td = k.closest('td'), li = k.closest('li');
  if (td) {
    const erste = td.parentElement.cells[0], kopf = td.closest('table').tHead?.rows[0].cells[td.cellIndex];
    if (erste !== td && !$('.katex', erste)) {
      const was = kopf && !$('.katex', kopf) ? foText(kopf) : '', gleich = /^Bleibt gleich$/i.test(foText(td.closest('table').tHead?.rows[0].cells[0] || erste));
      return (gleich ? `${foText(erste)} bleibt gleich` : was && !/^(Formeln?|Gleichung|Gesetz)$/.test(was) ? `${foText(erste)}, ${was}` : foText(erste)).slice(0, 80);
    }
  }
  if (li) { const m = foText(li).match(/^([^:=]{3,50}):/); if (m && !$('.katex', li)?.previousElementSibling?.matches?.('.katex')) return m[1]; }
  let h = null; for (const x of $$('h2', body)) if (x.compareDocumentPosition(k) & Node.DOCUMENT_POSITION_FOLLOWING) h = x;
  return h && !$('.katex', h) ? foText(h).slice(0, 80) : a.titel;
}
function foKnopf(x, melden) {
  const b = el('button', { type: 'button', class: 'nc-icon fo-merk', onclick: () => { const an = foTausch(x); zeig(an); melden?.(an); } }, uiIcon('bookmark'));
  const zeig = (an) => { b.setAttribute('aria-pressed', String(an)); b.setAttribute('aria-label', `${x.n}: Formel merken`); b.title = an ? 'Gemerkt' : 'Formel merken'; };
  zeig(foHat(x.k, x.t)); return b;
}

/* ---------- Im Lernzettel (wissen.js ruft foAn auf) ---------- */
function foAn(body, a) {
  const k = `${a.fach}/${a.id}`, orte = []; let tipp = null;
  const melden = (an) => { tipp?.remove(); toast(an ? 'In deiner Formelsammlung' : 'Nicht mehr gemerkt'); };
  for (const n of $$('.katex', body)) {
    if (n.closest('.w-box.beispiel, .w-box.fehler, h2, h3, a, th')) continue;
    const t = $('annotation', n)?.textContent.trim(); if (!t || t.length > 600) continue;
    const gross = n.closest('.w-math');
    if (gross) {
      if (/\\begin\{aligned\}/.test(t) || !(/\\ce/.test(t) || foZeichen(t))) continue; // Rechnung mit Zahlen
      const x = { k, t, n: foName(gross, body, a) }, zeile = el('div', { class: 'fo-zeile' }); gross.replaceWith(zeile); zeile.append(gross, foKnopf(x, melden)); orte.push(x);
    } else if (foPasst(t)) {
      const x = { k, t, n: foName(n, body, a) }, zeig = (an) => n.setAttribute('aria-pressed', String(an));
      const tun = () => { const an = foTausch(x); zeig(an); melden(an); };
      n.classList.add('fo-klein'); n.tabIndex = 0; n.setAttribute('role', 'button'); n.setAttribute('aria-label', `${wPlain(`$${t}$`)}: Formel merken`); zeig(foHat(k, t));
      n.addEventListener('click', tun); n.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tun(); } }); orte.push(x);
    }
  }
  // Der Hinweis steht nur da, bis die erste Formel gemerkt ist
  if (orte.length && !foAlle().length) body.prepend(tipp = el('p', { class: 'fo-tipp' }, uiIcon('bookmark'), 'Tippe auf eine Formel, dann liegt sie in deiner Formelsammlung.'));
}

/* ---------- Die Sammlung eines Fachs ---------- */
async function foAuf(f) {
  const titel = `Formelsammlung ${wName(f)}`, blatt = el('div', { class: 'da-blatt fo-blatt' }, wSkeleton()), dlg = el('dialog', { class: 'da-voll', tabindex: '-1', 'aria-label': titel });
  const weg = (tun) => () => { dlg.close(); tun(); };
  dlg.append(el('header', { class: 'sc-top' }, el('button', { type: 'button', class: 'sc-x', 'aria-label': 'Schließen', onclick: () => dlg.close() }, uiIcon('x')), el('b', {}, titel)), blatt);
  dlg.addEventListener('close', () => { dlg.remove(); if (['dateien', 'wissen'].includes(currentView) && !wk.id) render(); });
  document.body.append(dlg); dlg.showModal(); dlg.focus();
  const l = foVon(f), themen = [...new Set(l.map((x) => x.k))], zu = el('button', { type: 'button', class: 'btn', onclick: weg(() => wissenOpen(f)) }, `Themen in ${wName(f)}`);
  if (!l.length) { blatt.replaceChildren(leerStand('sigma', 'Noch keine Formeln', 'Öffne ein Thema und tippe auf eine Formel. Dann steht sie hier.', zu)); return; }
  await Promise.all([wKatex(), wIndex()].map((p) => p.catch(() => {}))); // ohne Netz: Formeln als Text
  blatt.replaceChildren(...themen.map((k) => {
    const [, i] = k.split('/'), a = wFind(k);
    return el('section', { class: 'fo-thema' }, el('h2', {}, a ? el('button', { type: 'button', class: 'nc-link', onclick: weg(() => wissenOpen(f, i)) }, a.t, uiIcon('chevron-right', 'ui-chev')) : 'Weitere'),
      l.filter((x) => x.k === k).map((x) => { const m = el('div', { class: 'w-math' }); m.innerHTML = wOpt.tex(x.t, true); return el('div', { class: 'fo-karte' }, el('div', {}, el('small', {}, x.n), m), foKnopf(x)); }));
  }), zu);
}
const foZeile = (f, n) => lnZeile('sigma', 'Formelsammlung', n ? wPl(n, 'Formel', 'Formeln') : 'Noch leer', () => foAuf(f));

// Im Ordner des Fachs, über Karteikarten und Lernzetteln
{ const o = daZumFach; daZumFach = function (ort, drin) { const f = fachOf(ort.name), n = f ? foVon(f).length : 0; return [...(n || FO_FAECHER.includes(f) ? lnGruppe('', [foZeile(f, n)]).filter(Boolean) : []), ...o(ort, drin)]; }; }
// Und auf der Seite des Fachs bei „Themen“, sobald etwas drin ist: So findet man sie auch ohne Stundenplan
{ const o = wFachseite; wFachseite = function (f) { const l = o(f), n = foVon(f).length, i = l.findIndex((x) => x.classList?.contains('w-los')); if (n && i >= 0) l.splice(i + 1, 0, el('div', { class: 'ui-group' }, foZeile(f, n))); return l; }; }
