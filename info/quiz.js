/* NextClassmate – Startseite: kleines Quiz zum Ausprobieren */
(function () {
  var F = [
    ['Biologie', 'Was brauchen Pflanzen für die Fotosynthese?', ['Licht, Wasser und Kohlenstoffdioxid', 'Sauerstoff und Zucker', 'Nur Wasser und Erde'], 0, 'Aus Wasser und Kohlenstoffdioxid entstehen mit Licht Zucker und Sauerstoff.'],
    ['Mathe', 'Wie viel sind 15 % von 80?', ['8', '12', '15'], 1, '10 % sind 8, 5 % sind 4. Zusammen sind das 12.'],
    ['Geschichte', 'Wann fiel die Berliner Mauer?', ['1961', '1990', '1989'], 2, 'Am 9. November 1989. Gebaut wurde sie 1961, die Wiedervereinigung war 1990.']
  ], karte = document.getElementById('karte'), n = -1, ok = 0;
  function neu(tag, text, cls) { var e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; }
  function knopf(text, fn) { var b = neu('button', text, 'btn'); b.type = 'button'; b.onclick = fn; return b; }
  function weiter() {
    n++; if (n === F.length) return ende();
    var f = F[n], box = neu('div', '', 'wahl'), wort = neu('p', '', 'wort');
    f[2].forEach(function (t, i) {
      var b = neu('button', t); b.type = 'button'; box.append(b);
      b.onclick = function () {
        var gut = i === f[3]; if (gut) ok++;
        [].forEach.call(box.children, function (x, j) { x.disabled = true; if (j === f[3]) x.className = 'gut'; });
        if (!gut) b.className = 'falsch';
        wort.textContent = (gut ? 'Richtig! ' : 'Nicht ganz. ') + f[4];
        karte.append(knopf(n < 2 ? 'Nächste Frage' : 'Fertig', weiter));
      };
    });
    karte.replaceChildren(neu('p', 'Frage ' + (n + 1) + ' von 3, ' + f[0], 'fach'), neu('h3', f[1]), box, wort);
  }
  function ende() {
    var a = neu('a', 'Mehr davon in der App', 'btn'); a.href = '../#ueben';
    karte.replaceChildren(neu('p', 'Geschafft', 'fach'), neu('h3', ok + ' von 3 richtig'), neu('p', ok === 3 ? 'Stark! In der App warten Fragen, die zu deiner Klasse passen.' : 'Dafür ist Üben da. In der App kommt genau das wieder, was noch nicht sitzt.'), a);
  }
  weiter();
})();
