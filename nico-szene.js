/* NextClassmate – Nico in Szenen je Tageszeit. NS_LAGE: Rahmen, Lage der Teile in Prozent und ihre Drehpunkte (gebaut mit szenen.py, packen.py und dreh.py aus dem Nico-Modell).
   Der Pullover liegt für andere Farben als -p.webp über seinem Teil. */
'use strict';
const NS_LAGE = {
  morgens: {w: 622, h: 896, teile: {arml: [0.0, 27.23, 26.37, 31.36], koerper: [10.29, 28.46, 89.71, 71.54], kopf: [20.1, 0.0, 77.01, 45.87], zu: [20.1, 0.0, 77.01, 45.87]}, dreh: {arml: [69.2, 82.1], kopf: [48.9, 88.2]}},
  ferien: {w: 1041, h: 608, teile: {decke: [34.87, 26.81, 61.38, 55.76], koerper: [-0.1, 2.63, 100.1, 97.53], kopf: [9.51, -0.16, 30.07, 50.16], pfote: [33.24, 31.74, 11.72, 17.93]}},
  unterricht: {w: 763, h: 897, teile: {armr: [60.16, 45.93, 39.84, 14.49], koerper: [0.0, 38.69, 73.0, 61.31], kopf: [6.03, 0.0, 60.94, 44.7], zu: [6.03, 0.0, 60.94, 44.7]}, dreh: {armr: [16.2, 61.4], kopf: [48.8, 90.9]}},
  schulaus: {w: 733, h: 890, teile: {arml: [0.0, 18.65, 21.96, 33.03], armr: [77.63, 18.54, 22.37, 32.58], koerper: [8.32, 38.2, 82.81, 61.8], kopf: [17.73, 0.0, 65.21, 44.05], zu: [17.73, 0.0, 65.21, 44.05]}, dreh: {arml: [68.6, 82.9], armr: [30.3, 82.9], kopf: [49.4, 91.2]}},
  wochenende: {w: 794, h: 895, teile: {koerper: [0.0, 27.93, 87.66, 72.07], kopf: [11.34, 0.0, 59.95, 44.92], ball: [72.04, 6.26, 27.96, 24.47]}, dreh: {kopf: [48.7, 90.4]}},
};
const NS_PULLI = ['koerper', 'arml', 'armr', 'pfote'];
const NS_FOLGE = ['koerper', 'arml', 'armr', 'kopf', 'zu', 'decke', 'pfote', 'ball'];
function nicoSzene(name) {
  const farbe = nicoPulli(), l = NS_LAGE[name], teil = (k, p) => {
    const [x, y, w, h] = l.teile[k], d = l.dreh?.[k === 'zu' ? 'kopf' : k], lage = `left:${x}%;top:${y}%;width:${w}%;height:${h}%;${d ? `transform-origin:${d[0]}% ${d[1]}%;` : ''}`, src = `img/nico/szene/${name}/${k}${p ? '-p' : ''}.webp`;
    return k === 'ball' ? el('i', { class: k, style: `${lage}background-image:url(${src})` }) : el('img', { class: k, src, alt: '', style: lage + (p ? `filter:${farbe.f}` : ''), decoding: 'async', draggable: 'false' });
  };
  const box = el('span', { class: `ns ns-ganz ns-${name}`, style: `aspect-ratio:${l.w}/${l.h}`, 'aria-hidden': 'true' }, NS_FOLGE.filter((k) => l.teile[k]).flatMap((k) => [teil(k), farbe.id !== 'p-blau' && NS_PULLI.includes(k) && !(name === 'ferien' && k === 'koerper') && teil(k, true)]));
  if (name === 'ferien') for (let i = 0; i < 3; i++) box.append(el('b', { class: 'z', style: `--v:${-1.6 * i}s` }, 'z'));
  return box;
}
function nicoKonfetti() { return Array.from({ length: 26 }, (_, i) => el('i', { class: 'kon', style: `position:absolute;--x:${(i * 37) % 100}%;--f:${['#ffd23f', '#fff', '#4a67d8', '#ffd23f'][i % 4]};--t:${2.6 + (i * 7 % 10) / 6}s;--v:${-(i * 13 % 30) / 8}s;--w:${(i * 29 % 60) - 30}px`, 'aria-hidden': 'true' })); }
