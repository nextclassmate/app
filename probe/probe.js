/* NextClassmate – Probe-Account: legt erfundene Beispieldaten an und öffnet damit die App.
   Alles steht im sessionStorage dieses Tabs (Namen mit „nc-probe:“) und in einer eigenen Datenbank „probe-nextclassmate-dateien“.
   Dass die App dann diese Speicher nimmt und nicht die echten, regelt boot.js.
   Alle Daten hängen am heutigen Tag, damit der Probe-Account nie veraltet. Die Blätter in blatt/ und schrift.json sind selbst gemacht. */
'use strict';
if (window.top !== window.self) { document.documentElement.hidden = true; throw new Error('NextClassmate läuft nicht in einem fremden Rahmen'); }
(() => {
  const DB = 'probe-nextclassmate-dateien', $ = (id) => document.getElementById(id);
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const tag = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
  // Der n-te Schultag ab heute (Montag bis Freitag), rückwärts mit minus
  const schultag = (n) => { let i = 0; for (let k = Math.abs(n); k > 0;) { i += Math.sign(n); if (tag(i).getDay() % 6) k--; } return iso(tag(i)); };

  /* ---------- Wer nicht mehr will ---------- */
  function aufraeumen() {
    Object.keys(sessionStorage).filter((k) => k.startsWith('nc-probe')).forEach((k) => sessionStorage.removeItem(k));
    ['schulplaner.schrifttext', 'schulplaner.spick'].forEach((k) => sessionStorage.removeItem(k));
  }

  /* ---------- Die Daten ---------- */
  const FAECHER = { // Farbe, Raum, Lehrkraft (erfunden)
    Mathe: ['#2563eb', '104', 'Fr. Klein'], Deutsch: ['#dc2626', '011', 'Hr. Bauer'], Englisch: ['#15803d', '102', 'Fr. Schmidt'], Bio: ['#ea580c', 'NW2', 'Hr. Weber'],
    Kunst: ['#7c3aed', 'K1', 'Fr. Roth'], Chemie: ['#0d9488', 'NW1', 'Hr. Wolf'], Musik: ['#db2777', 'M1', 'Fr. Lang'], Geschichte: ['#92400e', '203', 'Hr. Vogel'],
    Sport: ['#475569', 'Halle', 'Hr. Braun'], Physik: ['#4d7c0f', 'NW3', 'Fr. Neumann'], Erdkunde: ['#a16207', '201', 'Hr. Fuchs'],
  };
  const PLAN = [
    ['Mathe', 'Mathe', 'Deutsch', 'Englisch', 'Bio', 'Sport'],
    ['Deutsch', 'Englisch', 'Mathe', 'Kunst', 'Kunst', 'Geschichte'],
    ['Physik', 'Chemie', 'Englisch', 'Mathe', 'Musik', 'Erdkunde'],
    ['Englisch', 'Deutsch', 'Bio', 'Physik', 'Mathe', 'Sport'],
    ['Geschichte', 'Mathe', 'Deutsch', 'Chemie', 'Englisch'],
  ];
  // Fach, Note, schriftlich oder mündlich, wofür, vor wie vielen Schultagen
  const NOTEN = [
    ['Mathe', '3', 's', 'Klassenarbeit 1', 62], ['Mathe', '2-', 'm', 'Mitarbeit', 41], ['Mathe', '2', 's', 'Klassenarbeit 2', 22], ['Mathe', '1-', 'm', 'Tafelaufgabe', 9],
    ['Deutsch', '3+', 's', 'Aufsatz', 57], ['Deutsch', '2', 'm', 'Mitarbeit', 33], ['Deutsch', '2-', 's', 'Inhaltsangabe', 15],
    ['Englisch', '2', 's', 'Klassenarbeit 1', 54], ['Englisch', '1', 'm', 'Vokabeltest', 30], ['Englisch', '1-', 's', 'Klassenarbeit 2', 12],
    ['Bio', '2+', 'm', 'Referat', 44], ['Bio', '1-', 's', 'Test Zelle', 18], ['Physik', '3', 's', 'Test Bewegung', 38], ['Physik', '2', 'm', 'Versuch', 14],
    ['Chemie', '2-', 's', 'Test Stoffe', 27], ['Chemie', '2', 'm', 'Protokoll', 11], ['Geschichte', '3', 's', 'Test Mittelalter', 47], ['Geschichte', '2', 'm', 'Mitarbeit', 20],
    ['Kunst', '1', 'm', 'Mappe', 25], ['Musik', '2+', 'm', 'Rhythmus', 29], ['Sport', '2', 'm', 'Ausdauer', 35], ['Erdkunde', '2-', 'm', 'Kartenarbeit', 23],
  ];
  const STAPEL = [
    ['Vokabeln: Reisen', 'Englisch', 'Englisch', 'Deutsch', [['journey', 'die Reise'], ['to explore', 'erkunden'], ['luggage', 'das Gepäck'], ['to arrive', 'ankommen'], ['abroad', 'im Ausland'], ['ticket office', 'der Schalter'], ['delay', 'die Verspätung'], ['to miss the train', 'den Zug verpassen'], ['sight', 'die Sehenswürdigkeit'], ['to recommend', 'empfehlen']]],
    ['Binomische Formeln', 'Mathe', 'Frage', 'Antwort', [['(a + b)²', 'a² + 2ab + b²'], ['(a − b)²', 'a² − 2ab + b²'], ['(a + b)(a − b)', 'a² − b²'], ['(x + 3)²', 'x² + 6x + 9'], ['(2x − 1)²', '4x² − 4x + 1']]],
    ['Die Zelle', 'Bio', 'Begriff', 'Erklärung', [['Zellkern', 'enthält die Erbinformation'], ['Mitochondrien', 'stellen Energie für die Zelle bereit'], ['Chloroplasten', 'hier läuft die Fotosynthese ab'], ['Vakuole', 'Speicher für Zellsaft'], ['Zellwand', 'gibt der Pflanzenzelle Halt'], ['Ribosomen', 'bauen Eiweiße']]],
  ];

  function stand(glyphs) {
    const heute = iso(tag(0)), hw = (id, subject, text, due, done = false) => ({ id, subject, text, due, done, created: schultag(-1) });
    const timetable = {}; PLAN.forEach((t, d) => t.forEach((f, i) => { timetable[`${d}-${i}`] = { subject: f, room: FAECHER[f][1], teacher: FAECHER[f][2] }; }));
    const plan = iso(tag(-4)), tage = Array.from({ length: 16 }, (_, i) => iso(tag(i - 15)));
    return {
      version: 1, settings: { theme: 'dark', days: 5, colorsV: 3, designV: 6, accent: 'tinte', font: { paper: 'grid', color: '#2747c9', size: 10, slant: 0, gap: 6, weight: 1, vary: 1, scale: 0.9, word: 1, pen: 'fueller', beauty: 1 },
        lernplan: { min: [45, 45, 45, 45, 30, 0, 45], tage: { 'p-t1|Lineare Funktionen|l': heute, 'p-t1|Terme umformen und binomische Formeln|u': heute }, fest: { 'p-t1|Lineare Funktionen|l': 1, 'p-t1|Terme umformen und binomische Formeln|u': 1 }, fertig: { 'p-t1|Gleichungen lösen|l': iso(tag(-3)), 'p-t1|Terme umformen und binomische Formeln|l': iso(tag(-2)), 'p-t1|Gleichungen lösen|u': iso(tag(-1)) } } },
      subjects: Object.fromEntries(Object.entries(FAECHER).map(([f, [color]]) => [f, { color }])), timetable,
      homework: [hw('p-h1', 'Mathe', 'Arbeitsblatt Gleichungen, Nr. 3 und 4', schultag(1)), hw('p-h2', 'Englisch', 'Vokabeln „Reisen“ lernen', schultag(1)), hw('p-h3', 'Deutsch', 'Inhaltsangabe überarbeiten', schultag(2)), hw('p-h4', 'Bio', 'Zelle fertig beschriften', schultag(4)), hw('p-h5', 'Chemie', 'Protokoll zum Versuch', heute, true), hw('p-h6', 'Geschichte', 'Drei Fragen zur Stadt im Mittelalter', heute, true)],
      events: [
        { id: 'p-t1', type: 'klassenarbeit', title: '', subject: 'Mathe', date: schultag(6), note: 'Gleichungen lösen\nTerme umformen und binomische Formeln\nLineare Funktionen', plan, min: 30, runden: 2, stand: { 'Gleichungen lösen': 2, 'Terme umformen und binomische Formeln': 1, 'Lineare Funktionen': 0 } },
        { id: 'p-t2', type: 'test', title: '', subject: 'Englisch', date: schultag(9), note: 'Simple Past und Present Perfect\nVokabeln Reisen' },
        { id: 'p-t3', type: 'test', title: '', subject: 'Physik', date: schultag(13), note: 'Stromkreise: Spannung, Strom und Widerstand' },
        { id: 'p-t4', type: 'referat', title: 'Referat', subject: 'Bio', date: schultag(16), note: 'Fotosynthese' },
      ],
      profile: { name: 'Mia', school: 'Gymnasium', grade: 8, land: '' }, // ohne Bundesland, sonst stünde in den Ferien überall „Ferien“
      grades: NOTEN.map(([subject, value, k, label, vor], i) => ({ id: `p-n${i}`, subject, value, kind: k === 's' ? 'schriftlich' : 'muendlich', label, date: schultag(-vor) })),
      gradeSettings: { scale: 'noten', weight: 50, perSubject: {}, ziele: { noten: { '': 1.9 } } },
      rewards: { days: tage, focusMinutes: 415 }, font: { glyphs },
      decks: STAPEL.map(([name, subject, front, back, karten], d) => ({ id: `p-d${d}`, name, subject, front, back, dir: 'ab', created: iso(tag(-20)), cards: karten.map(([q, a], i) => ({ id: `p-d${d}k${i}`, q, a, box: [1, 4, 2, 5, 3][i % 5], due: i % 3 ? iso(tag(1 + i % 4)) : heute })) })),
      stats: Object.fromEntries(tage.slice(0, -1).map((t, i) => [t, { hw: i % 3, cards: 6 + (i * 7) % 13, quiz: i % 2, focusMin: [25, 0, 50, 25][i % 4] }])),
      wissen: { gelesen: { 'mathe/gleichungen-loesen': { r: 2, d: iso(tag(6)) }, 'mathe/terme-und-binomische-formeln': { r: 1, d: iso(tag(1)) }, 'bio/zelle': { r: 2, d: iso(tag(9)) }, 'englisch/simple-past-present-perfect': { r: 1, d: iso(tag(2)) }, 'geschichte/stadt-im-mittelalter': { r: 2, d: iso(tag(11)) } }, merk: ['mathe/lineare-funktionen', 'bio/zelle'], zuletzt: ['mathe/terme-und-binomische-formeln', 'bio/zelle', 'englisch/simple-past-present-perfect'] },
    };
  }

  // Bilder: Name im Ordner blatt/, Titel, Ordner, vor wie vielen Tagen
  const ORDNER = [['p-o1', 'f:Mathe', 'Gleichungen'], ['p-o2', 'f:Mathe', 'Funktionen'], ['p-o3', '', 'Referate']];
  const SCANS = [['gleichungen', 'Arbeitsblatt Gleichungen', 'p-o1', 2], ['klassenarbeit', 'Klassenarbeit 2, Note 2', 'f:Mathe', 21], ['binomisch', 'Binomische Formeln', 'p-o1', 5], ['funktionen', 'Lineare Funktionen', 'p-o2', 1],
    ['stromkreis', 'Ohmsches Gesetz', 'f:Physik', 6], ['zelle', 'Die Pflanzenzelle', 'f:Bio', 8], ['englisch', 'Simple Past oder Present Perfect', 'f:Englisch', 4], ['reaktionen', 'Reaktionsgleichungen', 'f:Chemie', 7]];
  const NOTIZEN = [
    ['Tipps für die Klassenarbeit', 'f:Mathe', 1, 'Tipps für die Klassenarbeit\n\n• Immer die Probe machen: x einsetzen, beide Seiten müssen gleich sein.\n• Minus vor der Klammer dreht alle Vorzeichen um.\n• Bei Textaufgaben zuerst aufschreiben, was x ist.\n• 5 Minuten zum Kontrollieren lassen.'],
    ['Inhaltsangabe: Aufbau', 'f:Deutsch', 10, 'Inhaltsangabe: Aufbau\n\n1. Einleitung: Titel, Autor, Textart, Thema\n2. Hauptteil: die wichtigsten Ereignisse in der richtigen Reihenfolge\n3. Schluss: Wirkung oder Aussage\n\nPräsens, keine wörtliche Rede, keine eigene Meinung im Hauptteil.'],
    ['Stadt im Mittelalter', 'f:Geschichte', 9, 'Stadt im Mittelalter\n\nMarkt, Mauer, Rathaus und Kirche.\n„Stadtluft macht frei“: Wer ein Jahr und einen Tag in der Stadt lebte, konnte frei werden.\nHandwerker waren in Zünften organisiert.'],
    ['Referat Fotosynthese: Gliederung', 'p-o3', 3, 'Referat Fotosynthese: Gliederung\n\n1. Was braucht die Pflanze? Licht, Wasser, Kohlenstoffdioxid\n2. Was passiert im Blatt? Chloroplasten\n3. Was entsteht? Traubenzucker und Sauerstoff\n4. Warum ist das für uns wichtig?\n\nDauer: 8 Minuten'],
  ];
  const THEMEN = [['Gleichungen lösen', 'mathe/gleichungen-loesen', 'p-o1'], ['Lineare Funktionen', 'mathe/lineare-funktionen', 'p-o2'], ['Die Zelle: Bau und Organellen', 'bio/zelle', 'f:Bio'], ['Fotosynthese', 'bio/fotosynthese', 'p-o3']];

  async function hole(url) { const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); return r; }
  async function blatt([datei, name, ort, vor], i) {
    const teil = await (await hole(`blatt/${datei}.jpg?v=1`)).arrayBuffer(), bild = await new Promise((ok, fehler) => { const b = new Image(); b.onload = () => ok(b); b.onerror = fehler; b.src = URL.createObjectURL(new Blob([teil], { type: 'image/jpeg' })); });
    const c = document.createElement('canvas'), w = bild.naturalWidth, h = bild.naturalHeight; c.height = 220; c.width = Math.round(220 * w / h);
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(bild, 0, 0, c.width, c.height); URL.revokeObjectURL(bild.src);
    return { d: { id: `p-s${i}`, name, ort, art: 'scan', mime: 'application/pdf', seiten: 1, masse: [[w, h]], mini: c.toDataURL('image/jpeg', 0.75), wer: 'geraet', am: +tag(-vor), groesse: teil.byteLength }, teile: [teil] };
  }
  function schreibeDateien(dateien) {
    return new Promise((ok, fehler) => {
      const r = indexedDB.open(DB, 2); // Aufbau wie in dateien.js
      r.onupgradeneeded = () => { for (const s of ['liste', 'inhalt', 'ordner']) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, { keyPath: 'id' }); };
      r.onerror = () => fehler(r.error);
      r.onsuccess = () => {
        const t = r.result.transaction(['liste', 'inhalt', 'ordner'], 'readwrite'), [l, n, o] = ['liste', 'inhalt', 'ordner'].map((s) => t.objectStore(s));
        [l, n, o].forEach((s) => s.clear());
        dateien.forEach(({ d, teile }) => { l.put(d); n.put({ id: d.id, teile }); });
        ORDNER.forEach(([id, eltern, name]) => o.put({ id, wer: 'geraet', eltern, name }));
        t.oncomplete = () => { r.result.close(); ok(); }; t.onabort = t.onerror = () => { r.result.close(); fehler(t.error); };
      };
    });
  }

  // Läuft auf dem Gerät noch eine ältere Fassung der App, kennt sie den Probe-Account nicht und würde die echten Daten zeigen. Deshalb erst die neue holen
  async function appErneuern() {
    const reg = await navigator.serviceWorker?.getRegistration(new URL('../', location.href).href); if (!reg) return;
    await reg.update().catch(() => {});
    const neu = reg.installing || reg.waiting; if (!neu) return;
    await new Promise((ok) => { setTimeout(ok, 30000); const da = () => ['activated', 'redundant'].includes(neu.state) && ok(); neu.addEventListener('statechange', da); da(); });
  }
  async function appKannProbe() {
    const seite = await (await hole('../index.html')).text(), boot = seite.match(/boot\.js\?v=[\d.]+/);
    return !!boot && (await (await hole(`../${boot[0]}`)).text()).includes('nc-probe');
  }

  async function los() {
    $('los').disabled = true; $('status').textContent = 'Wird vorbereitet …';
    try {
      aufraeumen();
      const [glyphs, ...scans] = await Promise.all([hole('schrift.json?v=1').then((r) => r.json()), ...SCANS.map(blatt)]), utf = new TextEncoder();
      const notizen = NOTIZEN.map(([name, ort, vor, text], i) => { const b = utf.encode(text).buffer; return { d: { id: `p-z${i}`, name, ort, art: 'notiz', endung: '.txt', mime: 'text/plain', kurz: text.split('\n')[0], wer: 'geraet', am: +tag(-vor), groesse: b.byteLength }, teile: [b] }; });
      const themen = THEMEN.map(([name, ziel, ort], i) => ({ d: { id: `p-w${i}`, name, ort, art: 'thema', ziel, wer: 'geraet', am: +tag(-12), groesse: 0 }, teile: [] }));
      await schreibeDateien([...scans, ...notizen, ...themen]);
      const einmal = { never: true, done: true }, paare = {
        v1: JSON.stringify(stand(glyphs)), auth: JSON.stringify({ mode: 'local' }), age: 'ok', tutorial: '1', beta: '1', installguide: '1', noStats: '1', firstOpen: iso(tag(-60)), lastOpen: iso(tag(0)),
        lerntypGefragt: '1', notifyAsk: JSON.stringify(einmal), installAsk: JSON.stringify(einmal), scanHinweis: '1', tipp: JSON.stringify({ d: iso(tag(0)), weg: true }),
      };
      Object.entries(paare).forEach(([k, v]) => sessionStorage.setItem(`nc-probe:schulplaner.${k}`, v));
      sessionStorage.setItem('schulplaner.schrifttext', '# Gleichungen lösen\n3x + 5 = 20\n3x = 15\nx = 5\n\nProbe: 3 · 5 + 5 = 20\n\n# Merke\nWas ich links mache, mache ich auch rechts.\n(a + b)² = a² + 2ab + b²');
      await appErneuern();
      if (!(await appKannProbe())) { aufraeumen(); $('los').disabled = false; $('status').textContent = 'Die App holt gerade noch ihre neue Fassung. Versuch es in einer Minute nochmal.'; return; }
      sessionStorage.setItem('nc-probe', '1');
      location.href = '../#today';
    } catch (e) {
      aufraeumen(); console.warn(e); $('los').disabled = false;
      $('status').textContent = 'Das hat nicht geklappt. Prüf dein Internet. Im privaten Modus geht es in manchen Browsern nicht.';
    }
  }

  aufraeumen();
  if (/fehler/.test(location.search)) $('status').textContent = 'Dieser Browser kann den Probe-Account nicht getrennt von deinen Daten öffnen. Nimm bitte einen neueren.';
  else if (/ende/.test(location.search)) { $('titel').textContent = 'Probe-Account beendet'; if (window.indexedDB) indexedDB.deleteDatabase(DB); }
  $('los').addEventListener('click', los);
  addEventListener('pageshow', (e) => { if (e.persisted) { aufraeumen(); $('los').disabled = false; $('status').textContent = ''; } });
})();
