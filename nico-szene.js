/* NextClassmate – Nico in Szenen je Tageszeit. NS_LAGE: Rahmen, Lage der Teile in Prozent und ihre Drehpunkte (gebaut mit szenen.py, packen.py und dreh.py aus dem Nico-Modell).
   Der Pullover liegt für andere Farben als -p.webp über seinem Teil. */
'use strict';
const NS_LAGE = {
  morgens: {w: 622, h: 900, teile: {arml: [0.0, 27.444, 26.367, 31.222], koerper: [10.129, 28.667, 89.871, 71.333], kopf: [20.257, -0.111, 77.17, 46.222], zu: [20.257, -0.111, 77.17, 46.222]}, dreh: {arml: [69.2, 82.1], kopf: [48.5, 88.1]}},
  ferien: {w: 1151, h: 639, teile: {decke: [33.275, 22.848, 54.909, 50.861], koerper: [0.0, 0.0, 100.087, 100.0], kopf: [13.814, 0.626, 23.719, 41.471], pfote: [36.316, 31.299, 5.647, 12.833]}},
  unterricht: {w: 762, h: 901, teile: {armr: [59.974, 46.171, 40.026, 14.428], koerper: [-0.131, 38.957, 73.097, 61.043], kopf: [5.906, -0.111, 61.024, 45.061], zu: [5.906, -0.111, 61.024, 45.061]}, dreh: {armr: [16.4, 61.4], kopf: [48.8, 91.0]}},
  schulaus: {w: 732, h: 889, teile: {arml: [0.0, 18.448, 21.995, 33.183], armr: [77.732, 18.448, 22.404, 32.621], koerper: [8.333, 38.133, 82.787, 61.867], kopf: [17.486, -0.112, 65.71, 44.319], zu: [17.486, -0.112, 65.71, 44.319]}, dreh: {arml: [68.6, 83.0], armr: [30.3, 82.9], kopf: [49.5, 90.7]}},
  wochenende: {w: 794, h: 897, teile: {koerper: [0.0, 28.094, 87.657, 71.906], kopf: [10.076, 0.0, 61.083, 45.373], ball: [72.04, 6.577, 27.96, 24.303]}, dreh: {kopf: [49.9, 89.8]}},
};
const NS_PULLI = ['koerper', 'arml', 'armr'];
const NS_FOLGE = ['koerper', 'arml', 'armr', 'kopf', 'zu', 'decke', 'pfote', 'ball'];
function nicoSzene(name) {
  const farbe = tbPulli(), l = NS_LAGE[name], teil = (k, p) => {
    const [x, y, w, h] = l.teile[k], d = l.dreh?.[k === 'zu' ? 'kopf' : k], lage = `left:${x}%;top:${y}%;width:${w}%;height:${h}%;${d ? `transform-origin:${d[0]}% ${d[1]}%;` : ''}`, src = `img/nico-2/szene/${name}/${k}${p ? '-p' : ''}.webp`;
    return k === 'ball' ? el('i', { class: k, style: `${lage}background-image:url(${src})` }) : el('img', { class: k, src, alt: '', style: lage + (p ? `filter:${farbe.f}` : ''), decoding: 'async', draggable: 'false' });
  };
  const box = el('span', { class: `nz ns-ganz ns-${name}`, style: `aspect-ratio:${l.w}/${l.h}`, 'aria-hidden': 'true' }, NS_FOLGE.filter((k) => l.teile[k]).flatMap((k) => [teil(k), name !== 'ferien' && NS_PULLI.includes(k) && teil(k, true)]));
  if (name === 'ferien') for (let i = 0; i < 3; i++) box.append(el('b', { class: 'z', style: `--v:${-1.6 * i}s` }, 'z'));
  return box;
}
function nicoKonfetti() { return Array.from({ length: 26 }, (_, i) => el('i', { class: 'kon', style: `position:absolute;--x:${(i * 37) % 100}%;--f:${['var(--licht)', '#fff', 'var(--mittel)', '#cfe0ff'][i % 4]};--t:${2.6 + (i * 7 % 10) / 6}s;--v:${-(i * 13 % 30) / 8}s;--w:${(i * 29 % 60) - 30}px`, 'aria-hidden': 'true' })); }
