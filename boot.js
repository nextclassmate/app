/* NextClassmate – Boot: läuft ganz früh im <head>, noch vor dem ersten Zeichnen.
   Dieser Code stand früher direkt als <script> in der index.html. Er ist hierher
   ausgelagert, damit die Content-Security-Policy ohne 'unsafe-inline' für Skripte
   auskommt – so kann eingeschleuster Code im Ernstfall nicht ausgeführt werden. */

/* Schneller Start: Ein Teil der Dateien lädt erst nach dem ersten Bild (laden.js).
   ncDanach(f) führt f aus, sobald alle da sind, oder sofort, wenn sie es schon sind. */
window.ncDa = false;
var ncWarten = [];
function ncDanach(f) { if (window.ncDa) f(); else ncWarten.push(f); }
function ncAllesDa() {
  if (window.ncDa) return;
  window.ncDa = true;
  ncWarten.splice(0).forEach(function (f) { try { f(); } catch (e) { setTimeout(function () { throw e; }); } });
}

/* Schutz vor Einbettung in fremde Seiten (Clickjacking): In einem Rahmen startet die App nicht und bleibt leer.
   Der passende Header (frame-ancestors) lässt sich bei GitHub Pages nicht setzen, im <meta> ignorieren ihn die Browser. */
if (window.top !== window.self) {
  document.documentElement.hidden = true;
  window.stop();
  throw new Error('NextClassmate läuft nicht in einem fremden Rahmen');
}

/* Alte Browser (vor Herbst 2020, etwa Chrome 85 oder Safari 13) kennen Befehle nicht, ohne die die App nicht startet.
   Statt einer leeren Seite steht dort dann, was zu tun ist. Darum hier nur alte Schreibweisen benutzen. */
if (!Element.prototype.replaceChildren) {
  document.addEventListener('DOMContentLoaded', function () {
    var d = document.createElement('div');
    d.id = 'nc-alt'; d.setAttribute('role', 'alert');
    d.style.cssText = 'position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147483647;overflow:auto;padding:20vh 24px 24px;background:#0b1430;color:#fff;font:18px/1.5 system-ui,sans-serif;text-align:center';
    var h = document.createElement('h1'), p = document.createElement('p');
    h.style.cssText = 'font-size:26px;margin:0 0 12px'; p.style.cssText = 'max-width:32em;margin:0 auto';
    h.textContent = 'Dein Browser ist zu alt';
    p.textContent = 'NextClassmate startet hier leider nicht. Aktualisiere deinen Browser oder dein Gerät, oder öffne nextclassmate.de auf einem anderen Gerät. Was du hier gespeichert hast, bleibt erhalten.';
    d.appendChild(h); d.appendChild(p); document.body.appendChild(d);
  });
}

/* iPhone und iPad vergrößern beim Antippen eines Feldes die ganze Seite und merken sich das. Dann lässt sich alles hin- und herschieben.
   maximum-scale=1 verhindert das und setzt eine alte Vergrößerung zurück. In Safari geht Zoomen mit zwei Fingern weiterhin. */
(function () {
  var ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!ios) return;
  var app = navigator.standalone === true, meta = document.querySelector('meta[name="viewport"]');
  var fest = 'width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=1, viewport-fit=cover' + (app ? ', user-scalable=no' : '');
  meta.content = fest;
  if (!app) return;
  document.documentElement.classList.add('ios-app');
  ['gesturestart', 'gesturechange'].forEach(function (n) { document.addEventListener(n, function (e) { e.preventDefault(); }, { passive: false }); });
  // Sollte doch einmal eine Vergrößerung hängen bleiben: Vorgabe neu setzen, dann springt die Ansicht auf 100 % zurück
  function zurueck() {
    if (!window.visualViewport || visualViewport.scale < 1.01) return;
    meta.content = fest.replace('maximum-scale=1', 'maximum-scale=1.001');
    setTimeout(function () { meta.content = fest; }, 60);
  }
  addEventListener('load', function () { setTimeout(zurueck, 300); });
  addEventListener('focusout', function () { setTimeout(zurueck, 300); });
  if (window.visualViewport) visualViewport.addEventListener('resize', function () { setTimeout(zurueck, 300); });
})();

/* Farbe sofort setzen, damit beim Laden nichts hell aufblitzt */
try {
  var s = (JSON.parse(localStorage.getItem('schulplaner.v1')) || {}).settings || {}, t = s.designV >= 6 ? s.theme : 'dark'; // Navy ist der Standard, auch bevor app.js alte Einstellungen umstellt
  const navy = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = navy ? 'dark' : 'light'; document.documentElement.dataset.grund = navy ? 'navy' : '';
  document.documentElement.dataset.accent = s.designV >= 4 && ['schwarz', 'gruen', 'rot', 'lila'].includes(s.accent) ? s.accent : 'tinte' /* dieselben fünf wie APP_FARBEN in app.js */;
  if (localStorage.getItem('schulplaner.luft')) document.documentElement.classList.add('luft'); // „Mehr Abstand“, siehe hilfe.js
} catch (e) {}

/* Ladebildschirm: Nico guckt erst hoch, wenn sein Bild da ist, sonst wäre die Bewegung beim ersten Besuch schon vorbei */
document.addEventListener('load', function (e) { if (e.target.id === 'nc-boot-nico') e.target.parentNode.classList.add('da'); }, true);
