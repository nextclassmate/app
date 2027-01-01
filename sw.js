// Service Worker: Offline-Nutzung und Benachrichtigungen
// Nummer und Dateiliste schreibt werkzeuge/version.cjs. Eine neue Nummer legt einen neuen Speicher an.
const VERSION = 'v12.75';
const CACHE = `schulplaner-${VERSION}`;
const SHELL = [
  ['./', 'a41ba9721e'],
  ['./index.html', 'a41ba9721e'],
  ['./boot.js?v=12.75', 'f044a67b83'],
  ['./styles.css?v=12.75', 'e43637cd95'],
  ['./schrift.css?v=12.75', 'bfc6011336'],
  ['./look.css?v=12.75', '4b35b1c498'],
  ['./sprachen.css?v=12.75', '24aa5818a9'],
  ['./plan.css?v=12.75', '95bdc3720a'],
  ['./faecher8.css?v=12.75', '9a91f9e047'],
  ['./labor.css?v=12.75', 'edec1edbb2'],
  ['./lernen.css?v=12.75', 'b7a67b95ca'],
  ['./spiele.css?v=12.75', '7a5fe00f94'],
  ['./heute.css?v=12.75', '98da1fe029'],
  ['./rechner.css?v=12.75', '93be1fbee9'],
  ['./neu.css?v=12.75', 'a759f47c11'],
  ['./wissen.css?v=12.75', '491ba1545c'],
  ['./ansicht.css?v=12.75', '55c18ed92b'],
  ['./chat.css?v=12.75', 'a9a58914a8'],
  ['./system.css?v=12.75', '47f71488d2'],
  ['./tag.css?v=12.75', '2dff15e7aa'],
  ['./heute-bilder.css?v=12.75', 'aa53fd95c0'],
  ['./nico-szene.css?v=12.75', 'fe812ed101'],
  ['./ki.css?v=12.75', '417f77a57e'],
  ['./extras.css?v=12.75', '40334bdd5a'],
  ['./noten-plus.css?v=12.75', 'ff41b699e4'],
  ['./landschaft.css?v=12.75', '4ed9ddef36'],
  ['./lerntyp.css?v=12.75', '889b43bc60'],
  ['./schnell.css?v=12.75', '371f7eb0b0'],
  ['./abend.css?v=12.75', 'f6ee0d55e4'],
  ['./rekorde.css?v=12.75', '7a0366fe95'],
  ['./lernplan.css?v=12.75', 'b6f1708f64'],
  ['./netz.css?v=12.75', '5f2fb436f6'],
  ['./nico-sagt.css?v=12.75', '365334cc1c'],
  ['./lernweg.css?v=12.75', '7469d241c0'],
  ['./pruefung.css?v=12.75', '28dae78823'],
  ['./tablet.css?v=12.75', 'a30919366c'],
  ['./plan-heft.css?v=12.75', '7fef808979'],
  ['./anmeldung.css?v=12.75', 'cb5ddf3017'],
  ['./einfuehrung.css?v=12.75', 'dc55b25038'],
  ['./dateien.css?v=12.75', '799ffa3feb'],
  ['./ziel.css?v=12.75', 'b44a591f05'],
  ['./design.css?v=12.75', '130b11f2ea'],
  ['./lesen.css?v=12.75', '46dfe17d76'],
  ['./config.js?v=12.75', '20e3e75698'],
  ['./icons.js?v=12.75', '40b74356e8'],
  ['./namen.js?v=12.75', '3736de325c'],
  ['./nico.js?v=12.75', '9c3303ff66'],
  ['./nico-sagt.js?v=12.75', 'bf26a22a73'],
  ['./netz.js?v=12.75', '55867a9c33'],
  ['./ferien-data.js?v=12.75', 'f12c2c3ba3'],
  ['./heute.js?v=12.75', '955446a0cc'],
  ['./tag.js?v=12.75', 'e56aaa6757'],
  ['./heft.js?v=12.75', 'e7e950bf1b'],
  ['./bilder.js?v=12.75', '249bc42ea2'],
  ['./nico-szene.js?v=12.75', 'ca35922c44'],
  ['./heute-bilder.js?v=12.75', '834221b0f7'],
  ['./system.js?v=12.75', '3a5750a481'],
  ['./woche.js?v=12.75', 'cdbea80f12'],
  ['./fokus-optik.js?v=12.75', 'dccbc48611'],
  ['./fokus.js?v=12.75', '134b9f9ee6'],
  ['./chat.js?v=12.75', '058017e95e'],
  ['./abgleich.js?v=12.75', '6099937459'],
  ['./app.js?v=12.75', '13570a307f'],
  ['./wissen-lesen.js?v=12.75', '115f5ccea7'],
  ['./wissen.js?v=12.75', '89d647d633'],
  ['./dateien.js?v=12.75', '188b5e3c68'],
  ['./plan.js?v=12.75', '8c278143d8'],
  ['./mascot.js?v=12.75', '724d59a044'],
  ['./anmeldung-karte.js?v=12.75', 'fafc34cdc3'],
  ['./anmeldung.js?v=12.75', '5faa4f37ec'],
  ['./einfuehrung.js?v=12.75', 'deff57bb13'],
  ['./retention.js?v=12.75', '429aeaec2b'],
  ['./themen.js?v=12.75', '6f4bf24bd3'],
  ['./dran.js?v=12.75', '2096e391d7'],
  ['./hilfe.js?v=12.75', 'eb48ced7e0'],
  ['./kacheln.js?v=12.75', '9333a6a28d'],
  ['./profil.js?v=12.75', 'd02c552952'],
  ['./lerntyp.js?v=12.75', '517a619ad5'],
  ['./schnell.js?v=12.75', '497cc4e946'],
  ['./abend.js?v=12.75', 'ef0296b38e'],
  ['./lernplan.js?v=12.75', '4ea4b98fb2'],
  ['./lernplan-seite.js?v=12.75', 'baa88acc80'],
  ['./lernplan-push.js?v=12.75', '8a0ef9c139'],
  ['./lernplan-ordner.js?v=12.75', 'dbd361c501'],
  ['./landschaft.js?v=12.75', '7d77386ff2'],
  ['./nachhilfe.js?v=12.75', 'f4eea38604'],
  ['./noten-plus.js?v=12.75', '02bd009db9'],
  ['./ziel.js?v=12.75', '3dd16ec676'],
  ['./laden.js?v=12.75', 'f3352ee203'],
  ['./scan.js?v=12.75', '61edcc5e49'],
  ['./blatt.js?v=12.75', 'a860902ad7'],
  ['./ablage.js?v=12.75', '621312ada6'],
  ['./referat.js?v=12.75', '6773ba2a5a'],
  ['./aufsblatt.js?v=12.75', 'f2abc8c3e7'],
  ['./lernblatt.js?v=12.75', '5b4e3a3a8d'],
  ['./plan-teilen.js?v=12.75', '92498ee06b'],
  ['./schrift.js?v=12.75', '2a7e5c77af'],
  ['./schrift-goodnotes.js?v=12.75', '7e08590fbe'],
  ['./rechner.js?v=12.75', '71c568208c'],
  ['./calc.js?v=12.75', 'c609ed3320'],
  ['./calc2.js?v=12.75', '7c22de872b'],
  ['./rechner2.js?v=12.75', '59b24daedc'],
  ['./rechner3.js?v=12.75', 'f867dd5266'],
  ['./music.js?v=12.75', 'c54e9e43d4'],
  ['./music2.js?v=12.75', 'f5681eff1c'],
  ['./music3.js?v=12.75', 'f897f57c1b'],
  ['./mathsprint.js?v=12.75', '9fb68b4419'],
  ['./geo-data.js?v=12.75', '84c20f4a06'],
  ['./quizarten.js?v=12.75', '6c6ddee607'],
  ['./faecher.js?v=12.75', 'a47236dc05'],
  ['./lernspiele.js?v=12.75', 'edbb3c4f87'],
  ['./faecher2.js?v=12.75', 'afda9c7119'],
  ['./englisch2.js?v=12.75', '279a7ea57d'],
  ['./chemie.js?v=12.75', 'e1b75932ac'],
  ['./chemie2.js?v=12.75', 'f9967b3ef1'],
  ['./bio2.js?v=12.75', 'dac50f50da'],
  ['./bio3.js?v=12.75', '0a7e493c01'],
  ['./mathe3.js?v=12.75', '61554678fd'],
  ['./mathe4.js?v=12.75', '01644b6aed'],
  ['./deutsch3.js?v=12.75', '62b68b2438'],
  ['./faecher3.js?v=12.75', '64512afc2c'],
  ['./physik.js?v=12.75', '729739cdd4'],
  ['./faecher4.js?v=12.75', 'aa1b331637'],
  ['./faecher5.js?v=12.75', '405dcdfa9a'],
  ['./faecher6.js?v=12.75', 'd41e1e92a2'],
  ['./faecher7.js?v=12.75', 'f6462ae818'],
  ['./sprachen.js?v=12.75', '3333b9a02e'],
  ['./latein2.js?v=12.75', 'cec723b6d7'],
  ['./englisch3.js?v=12.75', '914cdff2e9'],
  ['./deutsch4.js?v=12.75', '8cbae270eb'],
  ['./franzoesisch2.js?v=12.75', '4d988e9c85'],
  ['./spanisch2.js?v=12.75', '69f4b1a2e1'],
  ['./insta.js?v=12.75', 'b8678310a2'],
  ['./werkzeug.js?v=12.75', '5837706951'],
  ['./mathe5.js?v=12.75', 'e21fceddb4'],
  ['./mathe6.js?v=12.75', '541f7660e0'],
  ['./physik2.js?v=12.75', '45827e0094'],
  ['./info2.js?v=12.75', '2e0b2519d7'],
  ['./chemie3.js?v=12.75', '6790693a0e'],
  ['./bio4.js?v=12.75', '3df4417ca6'],
  ['./spiele.js?v=12.75', 'a4bb4a7532'],
  ['./arcade.js?v=12.75', 'ec0e546b81'],
  ['./schlange.js?v=12.75', 'd19b30d221'],
  ['./brett.js?v=12.75', 'b630cbc45a'],
  ['./cooldown.js?v=12.75', '429f7c3e04'],
  ['./vorschau.js?v=12.75', 'cab34b8ebd'],
  ['./geo-world.js?v=12.75', '3afd245a81'],
  ['./geo.js?v=12.75', 'ab3b2e28fd'],
  ['./geo2.js?v=12.75', '71234a92e9'],
  ['./bausteine8.js?v=12.75', 'd001ec7f47'],
  ['./geo3.js?v=12.75', '736af0c401'],
  ['./geschichte8.js?v=12.75', '3673357e22'],
  ['./religion8.js?v=12.75', '51eeff0867'],
  ['./politik8.js?v=12.75', 'f6219c09e4'],
  ['./kunst8.js?v=12.75', 'dbc09bfae2'],
  ['./musik8.js?v=12.75', '06f72e35c3'],
  ['./fragen2.js?v=12.75', '7a0ab07953'],
  ['./karten.js?v=12.75', '15cd8152ee'],
  ['./entdecken.js?v=12.75', 'a675fcee1a'],
  ['./quiz-antworten.js?v=12.75', '733673090c'],
  ['./lernplan-neu.js?v=12.75', 'a8a1e3f536'],
  ['./lernplan-runde.js?v=12.75', '2a23fe13f6'],
  ['./lernplan-check.js?v=12.75', 'bad2717147'],
  ['./lernplan-fehler.js?v=12.75', '2c99604b67'],
  ['./lernweg.js?v=12.75', 'db559f355a'],
  ['./lernweg-spiele.js?v=12.75', 'b493d97065'],
  ['./lernweg-spiele2.js?v=12.75', 'ad341e6d28'],
  ['./lernweg-mathe.js?v=12.75', 'e8cae926b3'],
  ['./lernweg-deutsch.js?v=12.75', '728be33203'],
  ['./lernweg-englisch.js?v=12.75', 'ba04518d7a'],
  ['./lernweg-bio.js?v=12.75', '2bfa06e988'],
  ['./lernweg-latein.js?v=12.75', 'e14a5a1e0b'],
  ['./lernweg-physik.js?v=12.75', '744ba13580'],
  ['./lernweg-geschichte.js?v=12.75', 'ff13489804'],
  ['./lernweg-geo.js?v=12.75', 'ce431a3f22'],
  ['./lernweg-bio2.js?v=12.75', '4240aaf823'],
  ['./lernweg-mathe2.js?v=12.75', '86e45d57ac'],
  ['./lernweg-deutsch2.js?v=12.75', '0b6d8483db'],
  ['./lernweg-englisch2.js?v=12.75', 'cbef36832e'],
  ['./pruefung.js?v=12.75', 'f304e0a9a0'],
  ['./pruefung-mathe.js?v=12.75', '58a41da01b'],
  ['./pruefung-abi.js?v=12.75', '1429e50c92'],
  ['./pruefung-bio.js?v=12.75', '89b228aa56'],
  ['./pruefung-deutsch.js?v=12.75', 'a5f3a9a579'],
  ['./pruefung-englisch.js?v=12.75', 'fe1f5ed2a2'],
  ['./rekorde.js?v=12.75', '9684010546'],
  ['./spick.js?v=12.75', 'b04e3ad735'],
  ['./formeln.js?v=12.75', 'f12b14139b'],
  ['./ki.js?v=12.75', '1211ffd6c2'],
  ['./landschaft-welten.js?v=12.75', '58f2db2c1b'],
  ['./noten-bericht.js?v=12.75', '3e735410d7'],
  ['./tipp.js?v=12.75', '9c03307650'],
  ['./podcast.js?v=12.75', '7ad054e5d6'],
  ['./wissen/index.json?v=12.75', '56dd7cbbfd'],
  ['./wissen/astronomie.md?v=12.75', '694ac9db44'],
  ['./wissen/bio.md?v=12.75', 'f875458abc'],
  ['./wissen/chemie.md?v=12.75', 'd4c494bcd7'],
  ['./wissen/deutsch.md?v=12.75', '2966055bfd'],
  ['./wissen/englisch.md?v=12.75', 'b7744acc1a'],
  ['./wissen/ernaehrung.md?v=12.75', '9ce51d6d3d'],
  ['./wissen/franzoesisch.md?v=12.75', 'fb78f31905'],
  ['./wissen/geo.md?v=12.75', '24b9d1c653'],
  ['./wissen/geschichte.md?v=12.75', '4bb1ffd998'],
  ['./wissen/informatik.md?v=12.75', '0b3c2a5ccc'],
  ['./wissen/italienisch.md?v=12.75', 'fd9ef7bd96'],
  ['./wissen/kunst.md?v=12.75', 'a67b2b23ef'],
  ['./wissen/latein.md?v=12.75', '075892c4dd'],
  ['./wissen/lernen.md?v=12.75', 'd368395fb1'],
  ['./wissen/mathe.md?v=12.75', 'a8a95407f6'],
  ['./wissen/music.md?v=12.75', '4b21f68748'],
  ['./wissen/paedagogik.md?v=12.75', 'db98200b66'],
  ['./wissen/philosophie.md?v=12.75', 'cc30c05f34'],
  ['./wissen/physik.md?v=12.75', '11e342454f'],
  ['./wissen/politik.md?v=12.75', '2d3c212183'],
  ['./wissen/psychologie.md?v=12.75', '55969178b0'],
  ['./wissen/religion.md?v=12.75', '383ee51d67'],
  ['./wissen/russisch.md?v=12.75', 'd8d8127a39'],
  ['./wissen/spanisch.md?v=12.75', '859c091a3f'],
  ['./wissen/sport.md?v=12.75', '0ea0774710'],
  ['./wissen/technik.md?v=12.75', 'b28e38bcb9'],
  ['./wissen/theater.md?v=12.75', '4de6ef513b'],
  ['./wissen/wirtschaft.md?v=12.75', 'a3e4c770e2'],
  ['./img/fach/bio.webp', '8fd986e4b6'],
  ['./img/fach/chemie.webp', 'cf49f32417'],
  ['./img/fach/deutsch.webp', '1290979ea8'],
  ['./img/fach/englisch.webp', '6b2c4da9f8'],
  ['./img/fach/franzoesisch.webp', '198aee88f5'],
  ['./img/fach/geo.webp', '82d37b1a1d'],
  ['./img/fach/geschichte.webp', '53a831c0aa'],
  ['./img/fach/informatik.webp', '11eb23d13d'],
  ['./img/fach/kunst.webp', '25b5e6724a'],
  ['./img/fach/latein.webp', '1667fc732f'],
  ['./img/fach/lernen.webp', 'a73cbdba29'],
  ['./img/fach/mathe.webp', '6b27c1faf9'],
  ['./img/fach/music.webp', '3042c67533'],
  ['./img/fach/philosophie.webp', '6d60900df2'],
  ['./img/fach/physik.webp', '1a5b12db08'],
  ['./img/fach/politik.webp', '2bccacb060'],
  ['./img/fach/psychologie.webp', '0eab3521a9'],
  ['./img/fach/religion.webp', '564eec1ad2'],
  ['./img/fach/spanisch.webp', '16c9181b55'],
  ['./img/fach/sport.webp', '66408c8f42'],
  ['./img/fach/titel.webp', '0c608a9107'],
  ['./img/fach/wirtschaft.webp', 'd4d828341e'],
  ['./img/nico-2/daumen-p.webp', '3ffc28ba57'],
  ['./img/nico-2/daumen.webp', 'c401f01c05'],
  ['./img/nico-2/denkt-p.webp', 'bf0d4c5a0b'],
  ['./img/nico-2/denkt.webp', 'b53ae69b15'],
  ['./img/nico-2/fokus-p.webp', 'e9f4ba1bd7'],
  ['./img/nico-2/fokus.webp', '337ea53c85'],
  ['./img/nico-2/guckt.webp', '7b9e3033f9'],
  ['./img/nico-2/hallo-p.webp', '50b5149d83'],
  ['./img/nico-2/hallo.webp', '61d52cf67f'],
  ['./img/nico-2/jubelt-p.webp', '63c89b185d'],
  ['./img/nico-2/jubelt.webp', '6bf334011d'],
  ['./img/nico-2/kopf.webp', 'a7b8eeac8e'],
  ['./img/nico-2/liest-p.webp', 'a62db63314'],
  ['./img/nico-2/liest.webp', '20807d7411'],
  ['./img/nico-2/schlaeft-p.webp', '6e1dd9d46c'],
  ['./img/nico-2/schlaeft.webp', '3366f35393'],
  ['./img/nico-2/zeigt-p.webp', '8551abaaf2'],
  ['./img/nico-2/zeigt.webp', 'f2b0a639e3'],
  ['./img/nico-2/gross/daumen-p.webp', '84da2f3be4'],
  ['./img/nico-2/gross/daumen.webp', '0db9741abd'],
  ['./img/nico-2/gross/denkt-p.webp', 'deafec5ad2'],
  ['./img/nico-2/gross/denkt.webp', '8b5c78a96a'],
  ['./img/nico-2/gross/fokus-p.webp', 'ca692fba64'],
  ['./img/nico-2/gross/fokus.webp', 'a4d21d43cc'],
  ['./img/nico-2/gross/hallo-p.webp', '66f98c3378'],
  ['./img/nico-2/gross/hallo.webp', '76efef3006'],
  ['./img/nico-2/gross/jubelt-p.webp', '5f5204c13d'],
  ['./img/nico-2/gross/jubelt.webp', '3f6b5c3883'],
  ['./img/nico-2/gross/liest-p.webp', '5cfe30eb03'],
  ['./img/nico-2/gross/liest.webp', '61cbedbe3a'],
  ['./img/nico-2/gross/schlaeft-p.webp', '725f1978e9'],
  ['./img/nico-2/gross/schlaeft.webp', '8fc92c10b4'],
  ['./img/nico-2/gross/zeigt-p.webp', 'fd9669306d'],
  ['./img/nico-2/gross/zeigt.webp', '11bbeddcfa'],
  ['./img/nico-2/szene/morgens/arml-p.webp', 'f24ac33cd0'],
  ['./img/nico-2/szene/morgens/arml.webp', 'c65ad83df0'],
  ['./img/nico-2/szene/morgens/koerper-p.webp', 'a1044ee9f5'],
  ['./img/nico-2/szene/morgens/koerper.webp', '54fffa5653'],
  ['./img/nico-2/szene/morgens/kopf.webp', '921458fab7'],
  ['./img/nico-2/szene/morgens/zu.webp', '09044cdcbe'],
  ['./img/nico-2/szene/unterricht/armr-p.webp', '71dc246f1d'],
  ['./img/nico-2/szene/unterricht/armr.webp', '15b77731c1'],
  ['./img/nico-2/szene/unterricht/koerper-p.webp', '7e3a56943e'],
  ['./img/nico-2/szene/unterricht/koerper.webp', '25cb0e552f'],
  ['./img/nico-2/szene/unterricht/kopf.webp', '2a7f13ceb1'],
  ['./img/nico-2/szene/unterricht/zu.webp', '807b83cc41'],
  ['./img/nico-2/szene/schulaus/arml-p.webp', 'f254b68007'],
  ['./img/nico-2/szene/schulaus/arml.webp', '320cc268f9'],
  ['./img/nico-2/szene/schulaus/armr-p.webp', '32dfd45305'],
  ['./img/nico-2/szene/schulaus/armr.webp', 'ea78933901'],
  ['./img/nico-2/szene/schulaus/koerper-p.webp', '682b570a5b'],
  ['./img/nico-2/szene/schulaus/koerper.webp', '9bd8225f55'],
  ['./img/nico-2/szene/schulaus/kopf.webp', 'd4cd9fcb65'],
  ['./img/nico-2/szene/schulaus/zu.webp', '72627081d9'],
  ['./img/nico-2/szene/wochenende/ball.webp', 'c19d17589e'],
  ['./img/nico-2/szene/wochenende/koerper-p.webp', 'd5c58fca3b'],
  ['./img/nico-2/szene/wochenende/koerper.webp', '41eef97a12'],
  ['./img/nico-2/szene/wochenende/kopf.webp', '3c9772a30d'],
  ['./img/nico-2/szene/ferien/decke.webp', '58265dbf8d'],
  ['./img/nico-2/szene/ferien/koerper.webp', '59d59fcbe0'],
  ['./img/nico-2/szene/ferien/kopf.webp', '696e4cd2a8'],
  ['./img/nico-2/szene/ferien/pfote.webp', '4bcd9abc38'],
  ['./img/marke/landschaft.webp', '449b55c7f9'],
  ['./img/marke/moldoc-bericht.webp', '1ced048854'],
  ['./img/marke/moldoc-dunkel.webp', '1de8ec2757'],
  ['./img/marke/moldoc-hell.webp', '8c57f50789'],
  ['./img/fokus/berge-breit-tiefe.webp', 'a64ca77f3d'],
  ['./img/fokus/berge-breit.webp', 'bb90992b66'],
  ['./img/fokus/berge-klein.webp', '57c826f1be'],
  ['./img/fokus/berge-tiefe.webp', 'e9bc342990'],
  ['./img/fokus/berge.webp', 'e6a2ed4d3f'],
  ['./img/fokus/finster-klein.webp', 'b827ad2a82'],
  ['./img/fokus/meer-breit.webp', 'f8e2d79395'],
  ['./img/fokus/meer-klein.webp', '87a0fe43f4'],
  ['./img/fokus/meer.webp', 'd5d7ec69b7'],
  ['./img/fokus/regen-breit.webp', '455b40bfa1'],
  ['./img/fokus/regen-klein.webp', '4f45bf77c6'],
  ['./img/fokus/regen.webp', 'f2403b0d3f'],
  ['./vendor/fonts/bericht-400.ttf', '02a7ff4a4b'],
  ['./vendor/fonts/bericht-700.ttf', '141ed3056d'],
  ['./vendor/fonts/bodoni-moda.woff2', 'e2863d3bbe'],
  ['./vendor/fonts/bodoni-tag-ext.woff2', 'b93fe98345'],
  ['./vendor/fonts/bodoni-tag.woff2', '3bc8f96421'],
  ['./vendor/fonts/inter-ext.woff2', '8bfb02595f'],
  ['./vendor/fonts/inter.woff2', '7607354f1c'],
  ['./vendor/fonts/schibsted-grotesk-ext.woff2', 'ee9eeb232c'],
  ['./vendor/fonts/schibsted-grotesk.woff2', '4c8b93f431'],
  ['./vendor/fonts/source-serif-ext.woff2', 'd10ccbbd0d'],
  ['./vendor/fonts/source-serif-italic.woff2', 'b4f56ddc98'],
  ['./vendor/fonts/source-serif-normal.woff2', '382475f382'],
  ['./vendor/katex/katex.min.css', '1a18155222'],
  ['./vendor/katex/katex.min.js', 'fa140498b8'],
  ['./vendor/katex/mhchem.min.js', 'aaf20145c0'],
  ['./vendor/katex/fonts/KaTeX_AMS-Regular.woff2', '0cdd387c95'],
  ['./vendor/katex/fonts/KaTeX_Main-Bold.woff2', '0f60d1b897'],
  ['./vendor/katex/fonts/KaTeX_Main-BoldItalic.woff2', '99cd42a3c0'],
  ['./vendor/katex/fonts/KaTeX_Main-Italic.woff2', '97479ca6cc'],
  ['./vendor/katex/fonts/KaTeX_Main-Regular.woff2', 'c2342cd8b8'],
  ['./vendor/katex/fonts/KaTeX_Math-BoldItalic.woff2', 'dc47344dbb'],
  ['./vendor/katex/fonts/KaTeX_Math-Italic.woff2', '7af58c5ec8'],
  ['./vendor/katex/fonts/KaTeX_Size1-Regular.woff2', '6b47c40166'],
  ['./vendor/katex/fonts/KaTeX_Size2-Regular.woff2', 'd04c54219f'],
  ['./vendor/katex/fonts/KaTeX_Size3-Regular.woff2', '73d591271b'],
  ['./vendor/katex/fonts/KaTeX_Size4-Regular.woff2', 'a4af7d4144'],
  ['./vendor/patrick-hand/patrick-hand-latin-400-normal.woff2', 'ac5bc9033b'],
  ['./vendor/mathjs/math.min.js?v=15.3.0', '877f0a6a20'],
  ['./vendor/qr/qrcode.min.js?v=2.0.4', '05970baa0f'],
  ['./vendor/qr/jsqr.min.js?v=1.4.0', 'ddc31f770b'],
  ['./vendor/flags/TwemojiCountryFlags.woff2', '9f04f14429'],
  ['./rechtliches.html', '9f13d6f32b'],
  ['./umzug.html', 'fa9c83017d'],
  ['./umzug.js?v=1', '599e6b42ba'],
  ['./manifest.webmanifest', 'c6991ebf84'],
  ['./icons/blau-192.png', '4169645818'],
  ['./icons/blau-512.png', '622c615786'],
  ['./icons/blau-apple-180.png', 'b63b351fb3'],
  ['./icons/blau-klein-96.png', 'fdc568ca48'],
  ['./icons/blau-favicon-48.png', 'c2ffa9b6af'],
  ['./icons/nc-badge-96.png', 'bd3a3028ea'],
];

// Eine neue Version holt nur, was sich geändert hat: Hinter jeder Datei steht in SHELL die Prüfsumme ihres Inhalts (werkzeuge/version.cjs).
// Welche Prüfsummen im Speicher liegen, steht in LISTE. Gleiche Dateien werden aus dem Speicher der letzten Version übernommen.
const LISTE = './offline-liste.json';
const ohneNr = (url) => url.replace(/\?.*/, '');
const lager = async () => (await caches.keys()).filter((k) => k.startsWith('schulplaner-'));
async function pruefsumme(res) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', await res.arrayBuffer()));
  return [...h.slice(0, 5)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
async function einrichten() {
  const neu = await caches.open(CACHE), da = {}, vorher = {};
  for (const k of await lager()) {
    if (k === CACHE) continue;
    const c = await caches.open(k), l = await c.match(LISTE);
    if (l) for (const [datei, [url, summe]] of Object.entries(await l.json())) vorher[datei] = { c, url, summe };
  }
  const holen = async ([url, summe]) => {
    const datei = ohneNr(url), alt = vorher[datei];
    if (alt && alt.summe === summe) {
      const res = await alt.c.match(alt.url);
      if (res) { await neu.put(url, res); da[datei] = [url, summe]; return; }
    }
    let res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`${url}: ${res.status}`);
    let ist = await pruefsumme(res.clone());
    if (ist !== summe) { res = await fetch(url, { cache: 'reload' }); if (!res.ok) throw new Error(`${url}: ${res.status}`); ist = await pruefsumme(res.clone()); }
    // Liefert der Server noch die alte Seite, bleibt die alte Version, und der nächste Start versucht es wieder
    if (/(\/|index\.html)$/.test(datei) && !(await res.clone().text()).includes(`Version ${VERSION.slice(1)} `)) throw new Error('alte Seite');
    await neu.put(url, res); da[datei] = [url, ist];
  };
  // Acht auf einmal, damit die App nebenher flüssig bleibt
  const offen = SHELL.slice();
  await Promise.all(Array.from({ length: 8 }, async () => { while (offen.length) await holen(offen.shift()); }));
  await neu.put(LISTE, new Response(JSON.stringify(da), { headers: { 'Content-Type': 'application/json' } }));
}
// Der Speicher der letzten Version bleibt, bis die App das nächste Mal startet: Eine noch offene Seite holt sich daraus ihre Dateien
const aufraeumen = async () => { for (const k of await lager()) if (k !== CACHE) await caches.delete(k); };
const gemerkt = async (req) => (await (await caches.open(CACHE)).match(req)) || caches.match(req);

self.addEventListener('install', (e) => { e.waitUntil(einrichten().then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(self.clients.claim()); });

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // fremde Dienste (z. B. Wetter) nicht anfassen
  if (url.pathname.includes('/podcast/')) return; // Podcasts lädt der Browser selbst in Stücken, sie bleiben nicht im Speicher
  if (req.mode === 'navigate') {
    const base = new URL('./', self.location).pathname;
    // Andere Seiten (info/ …) lädt der Browser selbst. Hier darf nie die App dafür einspringen,
    // und Weiterleitungen (Adresse ohne Schrägstrich am Ende) klappen nur so.
    if (url.pathname !== base && url.pathname !== `${base}index.html`) {
      if (url.pathname.endsWith('.html')) e.respondWith(fetch(req).catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || Response.error())));
      return;
    }
    // Die App startet immer sofort aus dem Speicher, ohne auf das Netz zu warten. Eine neue Version lädt nebenher
    // (app.js fragt nach jedem Start danach) und ist beim nächsten Öffnen da, oder gleich nach dem Runterziehen auf „Heute“.
    e.respondWith(caches.open(CACHE).then((c) => c.match('./index.html')).then((hit) => hit || fetch(req)));
    e.waitUntil(aufraeumen());
    return;
  }
  // Alles andere (CSS, JS, Bilder, Texterkennung): gespeicherte Version, sonst Netz und merken
  e.respondWith(gemerkt(req).then((hit) => hit || fetch(req).then((res) => {
    if (res.ok && res.type === 'basic') {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy));
    }
    return res;
  })));
});

// Erinnerung an den Lernplan (lernplan-push.js). Die Nachricht vom Server ist leer: Was heute dran ist, liegt nur hier auf dem Gerät
self.addEventListener('push', (e) => {
  e.waitUntil((async () => {
    const jetzt = new Date(), tag = [jetzt.getFullYear(), jetzt.getMonth() + 1, jetzt.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
    let titel = 'Dein Lernplan wartet', text = 'Schau nach, was heute dran ist.';
    try {
      const plan = await (await (await caches.open('nc-lernplan')).match('./lernplan-heute.json')).json(), h = plan[tag];
      if (h && h.min) { titel = jetzt.getHours() < 18 ? `Heute ${h.min} Minuten lernen` : `Noch ${h.min} Minuten offen`; text = h.text; }
      else if (h) { titel = 'Für heute geschafft'; text = 'Alles abgehakt.'; }
    } catch (err) { /* kein Plan gespeichert: der allgemeine Text reicht */ }
    await self.registration.showNotification(titel, { body: text, tag: 'lernplan', icon: './icons/blau-192.png', badge: './icons/nc-badge-96.png', data: { url: './#lernplan' } });
  })());
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = e.notification.data && e.notification.data.url ? e.notification.data.url : './';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) { if ('focus' in c) { c.navigate(url).catch(() => {}); return c.focus(); } }
    return self.clients.openWindow(url);
  }));
});
