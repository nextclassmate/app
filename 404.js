/* NextClassmate – Seite nicht gefunden */
// Vertippte Adressen (große Buchstaben, fehlender Bindestrich) auf die richtige Seite leiten
(function () {
  var w = location.pathname.toLowerCase().replace(/[^a-z]/g, ''), ziel = '';
  if (/^\/info/i.test(location.pathname)) ziel = '/info/';
  if (ziel && location.pathname !== ziel) location.replace(ziel);
})();
