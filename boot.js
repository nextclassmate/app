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

/* Probe-Account (probe/): In diesem Tab läuft die App mit erfundenen Beispieldaten. Speicher und Dateien sind eigene, die echten Daten
   auf dem Gerät werden weder gelesen noch geändert, und zum Server geht nichts. Lässt sich das nicht einrichten, startet die App gar nicht erst. */
(function () {
  var PRAEFIX = 'nc-probe:', an = null, ende = null;
  try { an = sessionStorage.getItem('nc-probe'); ende = sessionStorage.getItem('nc-probe-ende'); } catch (e) { return; }
  if (ende) { document.documentElement.hidden = true; /* stop() hält die übrigen Skripte an und bräche einen Wechsel davor ab */ window.stop(); setTimeout(function () { location.replace('probe/'); }, 0); throw new Error('Probe-Account wurde geleert'); } // nach „Alle Daten löschen“ nie still in die echten Daten wechseln
  if (!an) return;
  try {
    var ss = sessionStorage, namen = function () { return Object.keys(ss).filter(function (k) { return k.indexOf(PRAEFIX) === 0; }).map(function (k) { return k.slice(PRAEFIX.length); }); };
    var lager = {
      getItem: function (k) { return ss.getItem(PRAEFIX + k); }, setItem: function (k, v) { ss.setItem(PRAEFIX + k, v); }, removeItem: function (k) { ss.removeItem(PRAEFIX + k); },
      clear: function () { namen().forEach(function (k) { ss.removeItem(PRAEFIX + k); }); }, key: function (i) { var k = namen()[i]; return k === undefined ? null : k; }
    };
    // Object.keys(localStorage) soll wie beim echten Speicher die Namen liefern
    var probe = new Proxy(lager, {
      get: function (o, k) { return k === 'length' ? namen().length : o[k]; }, ownKeys: function () { return namen(); },
      getOwnPropertyDescriptor: function (o, k) { var v = lager.getItem(k); return v === null ? undefined : { value: v, enumerable: true, configurable: true, writable: true }; }
    });
    Object.defineProperty(window, 'localStorage', { value: probe, configurable: true });
    if (window.localStorage !== probe) throw new Error('Speicher');
    if (window.indexedDB) {
      var auf = IDBFactory.prototype.open; IDBFactory.prototype.open = function (name, v) { return auf.call(this, 'probe-' + name, v); };
      if (indexedDB.open === auf) throw new Error('Dateien');
    }
    var leeren = Storage.prototype.clear; Storage.prototype.clear = function () { leeren.call(this); if (this === ss) ss.setItem('nc-probe-ende', '1'); };
    // Nur eigene Dateien laden. Konto, Statistik und Wetter bekommen keine Verbindung
    var holen = window.fetch; window.fetch = function (was, o) {
      var ziel = new URL(typeof was === 'string' ? was : was.url || String(was), location.href);
      return ziel.origin === location.origin || ziel.protocol === 'blob:' || ziel.protocol === 'data:' ? holen.call(window, was, o) : Promise.reject(new TypeError('Im Probe-Account aus'));
    };
    // Keine Mitteilungen und keine Zahl am App-Symbol wegen erfundener Hausaufgaben
    delete window.Notification; delete Navigator.prototype.setAppBadge; delete Navigator.prototype.clearAppBadge;
  } catch (e) {
    document.documentElement.hidden = true; window.stop(); setTimeout(function () { location.replace('probe/?fehler'); }, 0); throw e;
  }
  document.addEventListener('DOMContentLoaded', function () {
    var wrap = document.querySelector('#view-settings .set-wrap'); if (!wrap) return;
    var a = document.createElement('a'); a.href = 'probe/?ende'; a.className = 'btn'; a.id = 'probe-ende'; a.style.cssText = 'margin-bottom:16px;text-decoration:none'; a.textContent = 'Probe-Account beenden';
    wrap.before(a); document.getElementById('account-card').style.display = 'none'; // anmelden geht hier nicht
  });
})();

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
} catch (e) {}

/* Ladebildschirm: Nico guckt erst hoch, wenn sein Bild da ist, sonst wäre die Bewegung beim ersten Besuch schon vorbei */
document.addEventListener('load', function (e) { if (e.target.id === 'nc-boot-nico') e.target.parentNode.classList.add('da'); }, true);
