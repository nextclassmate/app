/* NextClassmate – Abgleich zwischen Geräten: Wenn zwei Geräte gleichzeitig etwas ändern, werden beide Änderungen zusammengeführt.
   Dafür merkt sich die App einen „Abdruck“ des letzten gemeinsamen Stands: zu jedem Eintrag nur eine kurze Prüfsumme, nicht den Inhalt.
   Reine Rechenfunktionen ohne Zugriff auf die Seite. Benutzt werden sie in app.js (pushNow, zusammen). Prüfen: node werkzeuge/abgleich-pruefen.cjs */
'use strict';
const ABGLEICH_TIEFE = 4;
// Gleicher Inhalt gibt denselben Text, egal in welcher Reihenfolge die Felder stehen (die Datenbank sortiert sie um)
function agText(v) {
  if (Array.isArray(v)) return `[${v.map((x) => agText(x === undefined ? null : x)).join(',')}]`;
  if (v && typeof v === 'object') return `{${Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${agText(v[k])}`).join(',')}}`;
  return JSON.stringify(v === undefined || Number.isNaN(v) ? null : v);
}
function agSumme(v) {
  const t = agText(v); let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
const agObjekt = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
// Listen, deren Einträge alle eine eigene id haben (Hausaufgaben, Termine, Noten, Karten): Eintrag für Eintrag vergleichen
const agListe = (v) => Array.isArray(v) && v.every((x) => agObjekt(x) && (typeof x.id === 'string' || typeof x.id === 'number')) && new Set(v.map((x) => String(x.id))).size === v.length;
const agPaare = (v) => new Map(Array.isArray(v) ? v.map((x) => [String(x.id), x]) : Object.keys(v).filter((k) => k !== '__proto__' && v[k] !== undefined).map((k) => [k, v[k]]));
function agAbdruck(v, tiefe = 0) {
  if (tiefe < ABGLEICH_TIEFE && (agObjekt(v) || agListe(v))) return Object.fromEntries([...agPaare(v)].map(([k, x]) => [k, agAbdruck(x, tiefe + 1)]));
  return agSumme(v);
}
const agGleich = (v, abdruck, tiefe) => abdruck !== undefined && agText(agAbdruck(v, tiefe)) === agText(abdruck);
// basis = Abdruck des letzten gemeinsamen Stands. Nur auf einer Seite geändert: diese Seite gilt. Auf beiden geändert: hier (das Gerät in der Hand) gilt.
// Gelöscht wird nur, was die andere Seite seitdem nicht angefasst hat.
function agZusammen(basis, hier, dort, tiefe = 0) {
  if (agText(hier) === agText(dort)) return hier;
  const beide = (agObjekt(hier) && agObjekt(dort)) || (agListe(hier) && agListe(dort));
  if (tiefe >= ABGLEICH_TIEFE || !beide) {
    if (agGleich(hier, basis, tiefe)) return dort;
    if (agGleich(dort, basis, tiefe)) return hier;
    const einfach = (l) => Array.isArray(l) && l.every((x) => typeof x === 'string'); // z. B. Lerntage: nichts davon verlieren
    return einfach(hier) && einfach(dort) ? [...new Set([...dort, ...hier])] : hier;
  }
  const h = agPaare(hier), d = agPaare(dort), b = agObjekt(basis) ? basis : {}, raus = new Map();
  for (const k of new Set([...h.keys(), ...d.keys()])) {
    const alt = Object.hasOwn(b, k) ? b[k] : undefined;
    if (h.has(k) && d.has(k)) raus.set(k, agZusammen(alt, h.get(k), d.get(k), tiefe + 1));
    else { const x = h.has(k) ? h.get(k) : d.get(k); if (!agGleich(x, alt, tiefe + 1)) raus.set(k, x); }
  }
  return Array.isArray(hier) ? [...raus.values()] : Object.fromEntries(raus);
}
if (typeof module !== 'undefined') module.exports = { agAbdruck, agZusammen, agText };
