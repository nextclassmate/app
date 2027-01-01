#!/usr/bin/env node
/* Baut die öffentlichen Themenseiten in lernen/ aus den Lernzetteln in wissen/*.md und die Seiten zu den Bereichen der App in funktionen/
   (Texte in lernseiten-funktionen.cjs), dazu beide Übersichten und sitemap.xml.
   Die App braucht JavaScript und lädt die Texte erst beim Antippen, darum finden Suchmaschinen sie dort nicht. Diese Seiten sind fertiges HTML.
   Neue Seite: unten in SEITEN eintragen, Text vorher gegenlesen, nachrechnen und auf fremde Beispiele prüfen (Werbesprüche, Liedzeilen, Schulbuchtexte),
   dann `node werkzeuge/lernseiten.cjs`. Nur wenige, gute Seiten: Massenhaft erzeugte Seiten wertet Google als Spam. */
'use strict';
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), W = require('../wissen-lesen.js');
const katex = require('../vendor/katex/katex.min.js'); global.katex = katex; global.window = global; global.self = global;
new Function('require', 'module', 'exports', fs.readFileSync(path.join(root, 'vendor/katex/mhchem.min.js'), 'utf8'))(() => katex, { exports: {} }, {});
const math = require('../vendor/mathjs/math.min.js');
const HOST = 'https://nextclassmate.de', V = 2; // V erhöhen, wenn sich seite.css oder rechner.js ändert

/* titel: Überschrift bei Google (höchstens 60 Zeichen) · h1: Überschrift auf der Seite · text: Beschreibung bei Google (höchstens 160)
   kurz: die Antwort in zwei, drei Sätzen · rechner: Name aus lernen/rechner.js · ausschnitt: engere viewBox fürs erste Schaubild, damit es am Handy lesbar ist · stand: Datum der letzten inhaltlichen Änderung · seit: erster Tag online, falls nicht der 1.1.2027 */
const SEITEN = [
  { z: 'mathe/satz-des-pythagoras', h1: 'Satz des Pythagoras', rechner: 'pythagoras', ausschnitt: '110 10 340 350', stand: '2027-01-01',
    titel: 'Satz des Pythagoras einfach erklärt, mit Rechner', text: 'a² + b² = c²: So findest du Hypotenuse und Katheten, mit Bild, Rechner und 8 Aufgaben mit Lösungsweg. Kostenlos und ohne Anmeldung.',
    kurz: 'In jedem rechtwinkligen Dreieck gilt $a^2 + b^2 = c^2$. Dabei sind $a$ und $b$ die beiden Seiten am rechten Winkel (Katheten), $c$ ist die lange Seite gegenüber (Hypotenuse). Kennst du zwei Seiten, kannst du die dritte ausrechnen.' },
  { z: 'mathe/prozentrechnung', h1: 'Prozentrechnung', rechner: 'prozent', stand: '2027-01-01',
    titel: 'Prozentrechnung einfach erklärt: Formeln und Rechner', text: 'Grundwert, Prozentwert, Prozentsatz: Formeln, Rabatt, Mehrwertsteuer und Zinsen, mit Rechner und 10 Aufgaben mit Lösungsweg.',
    kurz: 'Prozent heißt „von hundert“. Den Prozentwert bekommst du mit $W = G \\cdot \\frac{p}{100}$: Grundwert mal Prozentsatz, geteilt durch 100. Beispiel: 15 % von 80 € sind $80 \\cdot 0{,}15 = 12$ €.',
    // drei einzelne Formeln statt einer langen Zeile, sonst ist die letzte am Handy abgeschnitten
    ersetzen: [[String.raw`\frac{p}{100}, \qquad G =`, String.raw`\frac{p}{100} $$

$$ G =`], [String.raw`{p}, \qquad p =`, String.raw`{p} $$

$$ p =`]] },
  { z: 'mathe/quadratische-funktionen', h1: 'Quadratische Funktionen', rechner: 'parabel', stand: '2027-01-01',
    titel: 'Quadratische Funktionen: Scheitelpunkt und Nullstellen', text: 'Parabeln einfach erklärt: Scheitelpunkt ablesen, Nullstellen berechnen, quadratische Ergänzung. Mit Rechner und 9 Aufgaben mit Lösung.',
    kurz: 'Eine quadratische Funktion hat die Form $f(x) = ax^2 + bx + c$ mit $a \\neq 0$. Ihr Graph ist eine Parabel. Der Scheitelpunkt liegt bei $x_S = -\\frac{b}{2a}$, die Nullstellen liefert die Lösungsformel (Mitternachtsformel).' },
  { z: 'bio/fotosynthese', h1: 'Fotosynthese', ausschnitt: '50 8 460 240', stand: '2027-01-01',
    titel: 'Fotosynthese einfach erklärt: Formel und Ablauf', text: 'Was bei der Fotosynthese passiert: Formel, Lichtreaktion, Calvin-Zyklus und was sie begrenzt. Mit Schaubild und 11 Aufgaben mit Lösung.',
    kurz: 'Bei der Fotosynthese machen Pflanzen mit Licht aus Kohlenstoffdioxid und Wasser Traubenzucker und Sauerstoff. Das passiert in den Chloroplasten, dort fängt der grüne Farbstoff Chlorophyll das Licht ein.' },
  { z: 'bio/mitose-meiose', h1: 'Mitose und Meiose', ausschnitt: '44 0 496 266', stand: '2027-01-01',
    titel: 'Mitose und Meiose: Unterschied einfach erklärt', text: 'Mitose und Meiose im Vergleich: Phasen, Schaubild und Tabelle mit den Unterschieden, dazu Aufgaben mit Lösung.',
    kurz: 'Die Mitose macht aus einer Zelle zwei gleiche Zellen, zum Beispiel beim Wachsen. Die Meiose macht aus einer Zelle vier verschiedene Zellen mit halbem Chromosomensatz, daraus werden Ei- und Samenzellen.' },
  { z: 'bio/mendelsche-regeln', h1: 'Die drei Mendelschen Regeln', stand: '2027-01-01',
    titel: 'Mendelsche Regeln einfach erklärt, mit Beispielen', text: 'Uniformitätsregel, Spaltungsregel und Unabhängigkeitsregel: jede Regel mit Beispiel, Kreuzungsschema und 8 Aufgaben mit Lösung.',
    kurz: 'Die Uniformitätsregel sagt: Nachkommen reinerbiger Eltern sehen in der ersten Generation gleich aus. Nach der Spaltungsregel teilen sich die Merkmale in der zweiten Generation auf, oft 3 : 1. Nach der Unabhängigkeitsregel mischen sich mehrere Merkmale frei.' },
  { z: 'deutsch/inhaltsangabe', h1: 'Inhaltsangabe schreiben', stand: '2027-01-01',
    titel: 'Inhaltsangabe schreiben: Aufbau, Regeln, Beispiel', text: 'So schreibst du eine Inhaltsangabe: Einleitungssatz, Hauptteil, Schluss, die wichtigsten Regeln und ein Beispiel zum Nachmachen.',
    kurz: 'Eine Inhaltsangabe fasst einen Text kurz und sachlich in eigenen Worten zusammen. Sie steht im Präsens, kommt ohne wörtliche Rede aus und beginnt mit Textsorte, Titel, Autor und Thema.' },
  { z: 'deutsch/vier-faelle', h1: 'Die vier Fälle', stand: '2027-01-01',
    titel: 'Die 4 Fälle: Nominativ, Genitiv, Dativ, Akkusativ', text: 'Die vier Fälle im Deutschen mit Fragen, Tabelle und Beispielen. Dazu die Präpositionen und 8 Aufgaben mit Lösung.',
    kurz: 'Du erkennst den Fall an der Frage. Nominativ: Wer oder was? Genitiv: Wessen? Dativ: Wem? Akkusativ: Wen oder was?',
    // Ausnahme ergänzt: Namen auf s, ß, x, z bekommen einen Apostroph
    ersetzen: [['Der Genitiv bei Namen steht ohne Apostroph.', 'Der Genitiv bei Namen steht normalerweise ohne Apostroph. Nur Namen auf *s, ß, x* oder *z* bekommen einen: *Hans’ Fahrrad*.']] },
  { z: 'englisch/if-saetze', h1: 'If-Sätze Typ 1, 2 und 3', stand: '2027-01-01',
    titel: 'If-Sätze Typ 1, 2, 3 einfach erklärt, mit Übungen', text: 'If-Clauses auf Deutsch erklärt: Welche Zeit steht wo? Mit Tabelle, Beispielen, typischen Fehlern und 9 Übungen mit Lösung.',
    kurz: 'Typ 1 ist gut möglich (*If I study, I will pass*). Typ 2 ist unwahrscheinlich oder nur gedacht (*If I studied, I would pass*). Typ 3 ist vorbei (*If I had studied, I would have passed*). Im If-Satz steht dabei kein *will* und kein *would*.' },
  { z: 'geschichte/franzoesische-revolution', h1: 'Die Französische Revolution', stand: '2027-01-01',
    titel: 'Französische Revolution: Ursachen, Ablauf, Folgen', text: 'Die Französische Revolution von 1789 bis 1799: Ursachen, Sturm auf die Bastille, drei Phasen und Folgen, dazu 8 Aufgaben mit Lösung.',
    kurz: 'Die Französische Revolution begann 1789 und endete 1799 mit Napoleons Staatsstreich. Auslöser waren Staatsschulden, ungerechte Steuern und Hunger. Sie schaffte die Vorrechte von Adel und Kirche ab und brachte die Erklärung der Menschen- und Bürgerrechte.' },
  { z: 'franzoesisch/passe-compose', h1: 'Passé composé', stand: '2027-01-01',
    titel: 'Passé composé: Bildung mit avoir und être', text: 'Passé composé einfach erklärt: avoir oder être, Partizip, Angleichung und Verneinung. Mit Tabellen, Beispielen und 5 Aufgaben mit Lösung.',
    kurz: 'Das Passé composé bildest du mit *avoir* oder *être* im Präsens und dem Partizip: *j’ai mangé*, *je suis allé*. Die meisten Verben nehmen *avoir*. Mit *être* stehen Verben wie *aller*, *venir* und *partir* und alle reflexiven Verben.' },
  { z: 'spanisch/ser-estar-hay', h1: 'Ser, estar und hay', stand: '2027-01-01',
    titel: 'Ser, estar oder hay? Der Unterschied einfach erklärt', text: 'Wann du im Spanischen ser, estar oder hay nimmst: Regeln, Beispiele, typische Fehler und 4 Aufgaben mit Lösung.',
    kurz: '*Ser* sagt, was oder wie etwas grundsätzlich ist (*Soy alemán*). *Estar* sagt, wo etwas ist oder in welchem Zustand (*Estoy cansado*). *Hay* heißt „es gibt“ (*Hay un parque*).' },
  { z: 'latein/aci', h1: 'AcI im Lateinischen', ausschnitt: '12 12 496 188', stand: '2027-01-01',
    titel: 'AcI in Latein: erkennen und richtig übersetzen', text: 'Den AcI einfach erklärt: woran du ihn erkennst, wie du ihn mit „dass“ übersetzt und was die Infinitive bedeuten. Mit 4 Aufgaben und Lösung.',
    kurz: 'AcI heißt Akkusativ mit Infinitiv. Er steht oft nach Verben des Sagens, Denkens und Wahrnehmens. Im Deutschen wird daraus meist ein dass-Satz: Der Akkusativ wird zum Subjekt, der Infinitiv zum Prädikat.' },
  { z: 'italienisch/essere-avere', h1: 'Essere und avere', stand: '2027-01-01',
    titel: 'Essere und avere: Formen und Gebrauch', text: 'Die zwei wichtigsten Verben im Italienischen: alle Formen im Präsens, feste Ausdrücke und typische Fehler. Mit 7 Aufgaben und Lösung.',
    kurz: '*Essere* heißt „sein“ und *avere* heißt „haben“. Beide sind unregelmäßig: *sono, sei, è, siamo, siete, sono* und *ho, hai, ha, abbiamo, avete, hanno*. Beim Alter und bei Hunger oder Durst steht *avere*.' },
  { z: 'russisch/kyrillisches-alphabet', h1: 'Das kyrillische Alphabet', stand: '2027-01-01',
    titel: 'Kyrillisches Alphabet lernen: alle 33 Buchstaben', text: 'Das russische Alphabet in Gruppen gelernt: bekannte Buchstaben, falsche Freunde und neue Zeichen. Mit Aussprache und 6 Aufgaben mit Lösung.',
    kurz: 'Das russische Alphabet hat 33 Buchstaben. Einige kennst du schon (А, К, М, О, Т). Andere sehen vertraut aus, klingen aber anders: В ist ein W, Н ein N, Р ein R und С ein stimmloses S.' },
  { z: 'chemie/saeuren-basen-ph', h1: 'Säuren, Basen und pH-Wert', stand: '2027-01-01',
    titel: 'Säuren, Basen und pH-Wert einfach erklärt', text: 'Was Säuren und Basen sind, was der pH-Wert misst und wie eine Neutralisation abläuft. Mit Schaubild und 9 Aufgaben mit Lösung.',
    kurz: 'Säuren geben Protonen (H⁺) ab, Basen nehmen sie auf. Der pH-Wert sagt, wie sauer eine Lösung ist: Unter 7 ist sie sauer, bei 7 neutral, über 7 basisch. Ein Schritt auf der Skala bedeutet zehnmal so viel oder so wenig.' },
  { z: 'physik/newtonsche-gesetze', h1: 'Die drei Newtonschen Gesetze', ausschnitt: '52 16 456 227', stand: '2027-01-01',
    titel: 'Newtonsche Gesetze einfach erklärt, mit Beispielen', text: 'Trägheit, F = m · a und Wechselwirkung: jedes Gesetz mit Beispiel aus dem Alltag, dazu 8 Aufgaben mit Lösungsweg.',
    kurz: '1. Ohne Kraft ändert sich die Bewegung nicht (Trägheit). 2. Kraft ist Masse mal Beschleunigung: $F = m \\cdot a$. 3. Jede Kraft hat eine gleich große Gegenkraft, und die wirkt auf den anderen Körper.' },
  { z: 'informatik/binaersystem', h1: 'Das Binärsystem', stand: '2027-01-01',
    titel: 'Binärsystem einfach erklärt: umrechnen mit Beispiel', text: 'Binärzahlen verstehen: Stellenwerte, Umrechnen in beide Richtungen und Hexadezimalzahlen. Mit 5 Aufgaben und Lösungsweg.',
    kurz: 'Das Binärsystem kennt nur die Ziffern 0 und 1. Jede Stelle ist doppelt so viel wert wie die rechts daneben: 1, 2, 4, 8, 16 und so weiter. Zum Beispiel ist $1011_2 = 8 + 2 + 1 = 11$.',
    ersetzen: [[String.raw`_{16}, \qquad \text{denn } 1011_2 = 11 = \text{B} \text{ und } 0110_2 = 6 $$`, String.raw`_{16} $$

Denn $1011_2$ ist 11, geschrieben B, und $0110_2$ ist 6.`]] },
  { z: 'astronomie/mond', h1: 'Mond und Mondphasen', ausschnitt: '56 13 482 259', stand: '2027-01-01',
    titel: 'Mondphasen einfach erklärt: Warum der Mond wandert', text: 'Neumond, Halbmond, Vollmond: wie die Mondphasen entstehen und wann es eine Finsternis gibt. Mit Schaubild und 7 Aufgaben mit Lösung.',
    kurz: 'Der Mond kreist um die Erde, und die Sonne beleuchtet immer eine Hälfte von ihm. Je nachdem, wo er steht, sehen wir davon mehr oder weniger. Von Neumond zu Neumond dauert es etwa 29,5 Tage.' },
  { z: 'technik/technisches-zeichnen', h1: 'Technisches Zeichnen', ausschnitt: '52 12 357 245', stand: '2027-01-01',
    titel: 'Technisches Zeichnen: Ansichten, Linien, Bemaßung', text: 'Die Grundlagen: drei Ansichten, Linienarten, Maßstab und richtig bemaßen. Mit Bildern, typischen Fehlern und 7 Aufgaben mit Lösung.',
    kurz: 'Eine technische Zeichnung zeigt ein Werkstück so genau, dass andere es bauen können. Dafür zeichnest du es meist von vorn, von oben und von der Seite und trägst alle Maße in Millimetern ein.' },
  { z: 'geo/klimadiagramme', h1: 'Klimadiagramme auswerten', stand: '2027-01-01',
    titel: 'Klimadiagramm auswerten: Schritt für Schritt', text: 'So liest und beschreibst du ein Klimadiagramm: Temperatur, Niederschlag, humide und aride Monate. Mit Beispiel und 8 Aufgaben mit Lösung.',
    kurz: 'Ein Klimadiagramm zeigt für jeden Monat die Temperatur als Linie und den Niederschlag als Säulen. Liegt der Niederschlag über der Temperaturlinie, ist der Monat feucht (humid), sonst trocken (arid).' },
  { z: 'politik/verfassungsorgane', h1: 'Die fünf Verfassungsorgane', stand: '2027-01-01',
    titel: 'Die 5 Verfassungsorgane in Deutschland erklärt', text: 'Bundestag, Bundesrat, Bundespräsident, Bundesregierung und Bundesverfassungsgericht: wer was macht. Mit Schaubild und 4 Aufgaben mit Lösung.',
    kurz: 'Die fünf ständigen Verfassungsorgane sind Bundestag, Bundesrat, Bundespräsident, Bundesregierung und Bundesverfassungsgericht. Sie teilen sich die Macht und kontrollieren sich gegenseitig.' },
  { z: 'wirtschaft/angebot-und-nachfrage', h1: 'Angebot und Nachfrage', stand: '2027-01-01',
    titel: 'Angebot und Nachfrage: So entsteht der Preis', text: 'Wie sich auf einem Markt der Preis bildet: Kurven, Gleichgewicht, Überschuss und Mangel. Mit Diagramm und 4 Aufgaben mit Lösung.',
    kurz: 'Ist etwas teurer, wollen es weniger Leute kaufen, aber mehr Anbieter verkaufen. Wo sich beide Kurven treffen, liegt der Gleichgewichtspreis: Dort wird genau so viel angeboten wie nachgefragt.',
    ersetzen: [[String.raw`0{,}1x \;\Rightarrow\; 8 = 0{,}2x \;\Rightarrow\; x = 40 $$`, String.raw`0{,}1x $$

$$ 8 = 0{,}2x \;\Rightarrow\; x = 40 $$`]] },
  { z: 'philosophie/kant-kategorischer-imperativ', h1: 'Kants kategorischer Imperativ', ausschnitt: '122 2 440 330', stand: '2027-01-01',
    titel: 'Kategorischer Imperativ einfach erklärt: Kant', text: 'Was Kant mit dem kategorischen Imperativ meint: Maxime, Prüfung in Schritten, Beispiele und Kritik. Mit 4 Aufgaben und Lösung.',
    kurz: 'Kant sagt: Handle nur nach Regeln, von denen du wollen kannst, dass alle danach handeln. Ob eine Tat gut ist, hängt für ihn am Willen und an der Pflicht, nicht an den Folgen.' },
  { z: 'religion/weltreligionen', h1: 'Die fünf Weltreligionen', ausschnitt: '35 6 483 258', stand: '2027-01-01',
    titel: 'Die 5 Weltreligionen im Überblick, mit Tabelle', text: 'Judentum, Christentum, Islam, Hinduismus und Buddhismus im Vergleich: Glaube, Schriften, Orte und Feste. Mit 4 Aufgaben und Lösung.',
    kurz: 'Zu den Weltreligionen zählt man meist Judentum, Christentum, Islam, Hinduismus und Buddhismus. Die ersten drei glauben an einen Gott und berufen sich auf Abraham, die anderen beiden sind in Indien entstanden.' },
  { z: 'psychologie/klassisches-konditionieren', h1: 'Klassisches Konditionieren', stand: '2027-01-01',
    titel: 'Klassisches Konditionieren: Pawlow einfach erklärt', text: 'Pawlows Hund und die Fachbegriffe: Reiz, Reaktion, Löschung und Generalisierung. Mit Ablauf, Beispielen und 4 Aufgaben mit Lösung.',
    kurz: 'Beim klassischen Konditionieren lernt man, dass zwei Reize zusammengehören. Kommt vor dem Futter immer ein Ton, löst der Ton irgendwann allein den Speichelfluss aus. Das hat Iwan Pawlow an Hunden gezeigt.' },
  { z: 'paedagogik/erziehungsstile', h1: 'Erziehungsstile', stand: '2027-01-01',
    titel: 'Erziehungsstile im Vergleich: Lewin und Baumrind', text: 'Autoritär, autoritativ, permissiv: die wichtigsten Erziehungsstile mit Merkmalen und Ergebnissen der Forschung. Mit 6 Aufgaben und Lösung.',
    kurz: 'Ein Erziehungsstil beschreibt, wie Eltern sich meistens verhalten. Lewin unterschied autoritär, demokratisch und laissez-faire. Baumrind schaut auf Lenkung und Wärme: Autoritativ heißt, von beidem viel.' },
  { z: 'ernaehrung/naehrstoffe', h1: 'Nährstoffe', stand: '2027-01-01',
    titel: 'Nährstoffe einfach erklärt: Aufgaben und Energie', text: 'Kohlenhydrate, Fette, Eiweiße, Vitamine und Mineralstoffe: was sie im Körper tun und wo sie drin sind. Mit 6 Aufgaben und Lösung.',
    kurz: 'Kohlenhydrate und Fett liefern vor allem Energie, Eiweiß ist vor allem Baustoff. Vitamine und Mineralstoffe liefern keine Energie, sie halten die Abläufe im Körper in Gang. Dazu brauchst du Wasser und Ballaststoffe.',
    // Merkwort ist der Name einer Supermarktkette
    ersetzen: [['Merkwort: EDEKA. ', '']] },
  { z: 'kunst/perspektive', h1: 'Perspektive zeichnen', stand: '2027-01-01',
    titel: 'Perspektive zeichnen: Fluchtpunkt und Horizont', text: 'Räumlich zeichnen lernen: Horizont, ein oder zwei Fluchtpunkte und weitere Tricks für Tiefe. Mit Bildern und 4 Aufgaben mit Lösung.',
    kurz: 'Perspektive lässt ein flaches Bild räumlich wirken. Du zeichnest zuerst den Horizont auf Augenhöhe und setzt darauf einen Fluchtpunkt. Alle Linien, die nach hinten führen, laufen auf diesen Punkt zu.' },
  { z: 'music/quintenzirkel', h1: 'Der Quintenzirkel', ausschnitt: '86 1 388 367', stand: '2027-01-01',
    titel: 'Quintenzirkel einfach erklärt, mit Merksätzen', text: 'Mit dem Quintenzirkel Vorzeichen ablesen: Dur und Moll, Kreuze und b, Merksätze und 4 Aufgaben mit Lösung.',
    kurz: 'Der Quintenzirkel ordnet die Tonarten nach ihren Vorzeichen. Oben steht C-Dur ohne Vorzeichen. Mit jedem Schritt im Uhrzeigersinn kommt ein Kreuz dazu, gegen den Uhrzeigersinn ein b.' },
  { z: 'theater/theatertheorien', h1: 'Theatertheorien im Vergleich', stand: '2027-01-01',
    titel: 'Theatertheorien: Aristoteles, Brecht und andere', text: 'Aristoteles, Stanislawski und Brecht im Vergleich: Was soll Theater beim Publikum auslösen? Mit Tabelle und 7 Aufgaben mit Lösung.',
    kurz: 'Bei Aristoteles soll das Publikum mitfühlen und sich dadurch reinigen (Katharsis). Stanislawski will, dass Schauspieler ihre Rolle wirklich erleben. Brecht will das Gegenteil: Abstand, damit das Publikum nachdenkt.' },
  { z: 'sport/trainingsprinzipien', h1: 'Trainingsprinzipien', stand: '2027-01-01',
    titel: 'Trainingsprinzipien und Superkompensation erklärt', text: 'Warum Pausen zum Training gehören: Superkompensation, Belastung und die wichtigsten Trainingsprinzipien. Mit Grafik und 4 Aufgaben mit Lösung.',
    kurz: 'Training setzt einen Reiz, besser wirst du aber in der Erholung danach. Darum muss die Belastung stark genug sein, langsam steigen und im richtigen Abstand wiederkommen.' },
  { z: 'lernen/lernplan', h1: 'Einen Lernplan machen', stand: '2027-01-01',
    titel: 'Lernplan machen: in 5 Schritten zum fertigen Plan', text: 'So verteilst du den Stoff auf die Tage vor dem Test: Themen sammeln, einschätzen, planen, wiederholen. Mit Beispiel und 3 Aufgaben mit Lösung.',
    kurz: 'Sammle zuerst alle Themen, schätze ein, was du schon kannst, und verteile sie dann auf mehrere Tage. Fang mit dem an, was dir am schwersten fällt, und halte den letzten Tag zum Wiederholen frei.' },
];

// Reihenfolge und Gruppen auf der Übersicht
const GRUPPEN = [['Mathe, Natur und Technik', ['mathe', 'physik', 'chemie', 'bio', 'astronomie', 'informatik', 'technik']], ['Sprachen', ['deutsch', 'englisch', 'franzoesisch', 'spanisch', 'latein', 'italienisch', 'russisch']],
  ['Gesellschaft', ['geschichte', 'geo', 'politik', 'wirtschaft', 'religion', 'philosophie', 'psychologie', 'paedagogik']], ['Kunst, Sport und Alltag', ['kunst', 'music', 'theater', 'sport', 'ernaehrung', 'lernen']]];
const FUNKTIONEN = require('./lernseiten-funktionen.cjs');

const fehler = [], zettel = {};
for (const s of SEITEN) if (!GRUPPEN.some(([, f]) => f.includes(s.z.split('/')[0]))) fehler.push(`${s.z}: Fach fehlt in GRUPPEN`);
SEITEN.sort((a, b) => { const p = (s) => GRUPPEN.flatMap((g) => g[1]).indexOf(s.z.split('/')[0]); return p(a) - p(b); });
for (const s of FUNKTIONEN) { if (s.titel.length > 60) fehler.push(`${s.id}: titel hat ${s.titel.length} Zeichen`); if (s.text.length > 160) fehler.push(`${s.id}: text hat ${s.text.length} Zeichen`); if (!fs.existsSync(path.join(root, 'funktionen/bild', `${s.bild}.webp`))) fehler.push(`${s.id}: Bild fehlt`); }
for (const s of SEITEN) {
  const [fach, id] = s.z.split('/');
  zettel[fach] ||= W.lesen(fs.readFileSync(path.join(root, 'wissen', `${fach}.md`), 'utf8'), fach);
  s.fach = fach; s.id = id; s.a = zettel[fach].find((a) => a.id === id);
  if (!s.a) { console.error(`${s.z} gibt es nicht`); process.exit(1); }
  if (s.titel.length > 60) fehler.push(`${s.z}: titel hat ${s.titel.length} Zeichen`);
  if (s.text.length > 160) fehler.push(`${s.z}: text hat ${s.text.length} Zeichen`);
  const zahl = s.text.match(/(\d+) (?:Aufgaben|Übungen)/); if (zahl && +zahl[1] !== s.a.aufgaben.length) fehler.push(`${s.z}: ${s.a.aufgaben.length} Aufgaben, im text steht ${zahl[1]}`);
  for (const [alt, neu] of s.ersetzen || []) { if (!s.a.body.includes(alt)) fehler.push(`${s.z}: „${alt}“ steht nicht mehr im Lernzettel, ersetzen anpassen`); s.a.body = s.a.body.replace(alt, () => neu); }
  if (s.ausschnitt) s.a.body = s.a.body.replace(/viewBox="[^"]*"/, `viewBox="${s.ausschnitt}"`);
}
if (new Set(SEITEN.map((s) => s.id)).size !== SEITEN.length) fehler.push('zwei Seiten mit gleicher id');

const tex = (s, d) => katex.renderToString(s, { displayMode: d, throwOnError: true, strict: 'ignore' });
const opt = { tex, rechne: (ex, x) => math.evaluate(ex, { x }) };
const daheim = (h) => h.replace('"#wissen/seite/scanner"', '"../../rechtliches.html#scanner-regeln"').replace(/href="#wissen\/([a-z]+\/[a-z0-9-]+)"/g, (_, z) => { const s = SEITEN.find((x) => x.z === z); return s ? `href="../../lernen/${s.id}/"` : `href="../../#wissen/${z}"`; });
// Zahl und Einheit bleiben in einer Zeile, Formeln zwischen $ bleiben unberührt
const fest = (t) => t.split(/(\$\$[\s\S]+?\$\$|\$[^$\n]+\$)/).map((x, i) => (i % 2 ? x : x.replace(/(^|\d) (?=(?:€|%|cm|m|mol|ATP)(?![\wäöüß]))/g, '$1\u00a0'))).join('');
const html = (md) => daheim(W.html(/```/.test(md) ? md.split(/(```[\s\S]*?```)/).map((x, i) => (i % 2 ? x : fest(x))).join('') : fest(md), opt)), zeile = (t) => daheim(W.inline(fest(t), tex));
const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c');

// Die Fachbilder sind dieselben Zeichnungen wie auf der Vorseite
const info = fs.readFileSync(path.join(root, 'info/index.html'), 'utf8');
const bild = (fach) => { const m = info.match(new RegExp(`<a href="\\.\\./#wissen/${fach}">(<span class="bi[\\s\\S]*?</svg></span>)<b>`)); if (!m) fehler.push(`kein Bild für ${fach} in info/index.html`); return m ? m[1] : ''; };

const kopf = ({ titel, text, url, tief, formeln, ld }) => `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${W.esc(titel)}</title>
<meta name="description" content="${W.esc(text)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="NextClassmate">
<meta property="og:locale" content="de_DE">
<meta property="og:title" content="${W.esc(titel)}">
<meta property="og:description" content="${W.esc(text)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${HOST}/og7.jpg">
<meta name="theme-color" content="#14286e">
<link rel="icon" href="${tief}icons/blau-favicon-48.png?v=navy" type="image/png">
<link rel="apple-touch-icon" href="${tief}icons/blau-apple-180.png?v=navy">
<link rel="preload" href="${tief}vendor/fonts/schibsted-grotesk.woff2" as="font" type="font/woff2" crossorigin>
${formeln ? `<link rel="stylesheet" href="${tief}vendor/katex/katex.min.css">\n` : ''}<link rel="stylesheet" href="${tief}lernen/seite.css?v=${V}">
<script type="application/ld+json">${json(ld)}</script>
</head>
<body>
<header class="oben"><a class="logo" href="${tief}"><img src="${tief}icons/blau-klein-96.png" width="34" height="34" alt="">NextClassmate</a><a class="btn klein" href="${tief}">App öffnen</a></header>
`;
const fuss = (tief) => `<footer><p>NextClassmate ist ein privates Projekt von Leopold Beuer, M.O.L DOC.</p><nav aria-label="Rechtliches"><a href="${tief}lernen/">Themen</a><a href="${tief}funktionen/">Funktionen</a><a href="${tief}info/">Über die App</a><a href="${tief}rechtliches.html#impressum">Impressum</a><a href="${tief}rechtliches.html#datenschutz">Datenschutz</a><a href="${tief}rechtliches.html#nutzung">Nutzungsbedingungen</a></nav></footer>
</body>
</html>
`;
const krumen = (liste) => ({ '@type': 'BreadcrumbList', itemListElement: liste.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) });
const datum = (d) => d.split('-').reverse().map(Number).join('.');

for (const s of SEITEN) {
  const a = s.a, url = `${HOST}/lernen/${s.id}/`, fach = W.FAECHER[s.fach], stufe = a.von === a.bis ? `Klasse ${a.von}` : `Klasse ${a.von} bis ${a.bis}`;
  const inhalt = [...a.body.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
  const formeln = /class="katex/.test([a.body, s.kurz, ...a.aufgaben.flatMap((x) => [x.q, x.a])].map((t) => W.html(t, opt)).join('') + a.karten.flat().map(zeile).join(''));
  // gleiches Fach, dann im Lernzettel als verwandt genannt, dann die nächsten der Liste: So führt zu jeder Seite mindestens ein Link
  const i = SEITEN.indexOf(s), rest = [...SEITEN.slice(i + 1), ...SEITEN.slice(0, i)];
  const mehr = [...new Set([rest[0], ...rest.filter((x) => x.fach === s.fach), ...rest.filter((x) => (s.a.verwandt || []).includes(x.z)), ...rest])].slice(0, 4);
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': ['Article', 'LearningResource'], headline: s.titel, description: s.text, url, inLanguage: 'de', isAccessibleForFree: true, educationalLevel: stufe, about: s.h1, learningResourceType: 'Lernzettel mit Aufgaben', datePublished: s.seit || '2027-01-01', dateModified: s.stand, image: `${HOST}/og7.jpg`, author: { '@type': 'Organization', name: 'NextClassmate', url: `${HOST}/info/` }, publisher: { '@type': 'Organization', name: 'NextClassmate', url: `${HOST}/` } },
    krumen([['NextClassmate', `${HOST}/`], ['Themen', `${HOST}/lernen/`], [s.h1, url]])] };
  const out = `${kopf({ titel: s.titel, text: s.text, url, tief: '../../', formeln, ld })}<main>
<article>
<nav class="krumen" aria-label="Pfad"><a href="../">Alle Themen</a><span>${fach}, ${stufe}</span></nav>
<div class="titel"><div><h1>${W.esc(s.h1)}</h1></div>${bild(s.fach)}</div>
<div class="kurz"><h2>Kurz gesagt</h2><p>${zeile(s.kurz)}</p></div>
<nav class="inhalt" aria-label="Inhalt"><ul>${inhalt.map((t) => `<li><a href="#${W.slug(t)}">${zeile(t)}</a></li>`).join('')}${s.rechner ? '<li data-js hidden><a href="#rechner">Rechner</a></li>' : ''}<li><a href="#aufgaben">Aufgaben mit Lösung</a></li></ul></nav>
<div class="text">
${html(a.body)}
</div>
${s.rechner ? `<section class="rechner" id="rechner" data-rechner="${s.rechner}" hidden></section>\n` : ''}<section class="aufgaben" id="aufgaben"><h2>Aufgaben mit Lösung</h2><p class="leise">Erst selbst versuchen, dann aufklappen.</p><ol>
${a.aufgaben.map((x) => `<li><div>${html(x.q)}<details><summary>Lösung</summary><div class="loesung">${html(x.a)}</div></details></div></li>`).join('\n')}
</ol></section>
<section class="merken"><h2>Zum Einprägen</h2><dl>${a.karten.map(([v, r]) => `<div><dt>${zeile(v)}</dt><dd>${zeile(r)}</dd></div>`).join('')}</dl></section>
<section class="app"><h2>Sitzt es schon?</h2><p>In der App gibt es dieses Thema als Karteikarten zum Abfragen, dazu über 500 weitere. Kostenlos, ohne Werbung und ohne Konto.</p><a class="btn" href="../../#wissen/${s.z}">In der App üben</a></section>
<p class="leise stand">Stand: ${datum(s.stand)}. Dieser Text ist mit KI geschrieben und mit KI nachgeprüft, nicht von einer Lehrkraft. Es können Fehler vorkommen. Im Zweifel gilt, was ihr im Unterricht besprochen habt.</p>
</article>
<section class="mehr"><h2>Weitere Themen</h2><ul>${mehr.map((x) => `<li><a href="../${x.id}/"><b>${W.esc(x.h1)}</b><span>${W.FAECHER[x.fach]}</span></a></li>`).join('')}</ul></section>
</main>
${s.rechner ? `<script src="../rechner.js?v=${V}"></script>\n` : ''}${fuss('../../')}`;
  fs.mkdirSync(path.join(root, 'lernen', s.id), { recursive: true });
  fs.writeFileSync(path.join(root, 'lernen', s.id, 'index.html'), out);
}

/* ---------- Seiten zu den Bereichen der App ---------- */
for (const s of FUNKTIONEN) {
  const url = `${HOST}/funktionen/${s.id}/`, formeln = /class="katex/.test(W.html(s.vorn + s.inhalt, opt));
  const i = FUNKTIONEN.indexOf(s), mehr = [...FUNKTIONEN.slice(i + 1), ...FUNKTIONEN.slice(0, i)].slice(0, 4);
  const ld = { '@context': 'https://schema.org', '@graph': [{ '@type': 'WebPage', name: s.titel, description: s.text, url, inLanguage: 'de', isAccessibleForFree: true, datePublished: s.seit || s.stand, dateModified: s.stand, primaryImageOfPage: `${HOST}/funktionen/bild/${s.bild}.webp` }, krumen([['NextClassmate', `${HOST}/`], ['Funktionen', `${HOST}/funktionen/`], [s.h1, url]])] };
  const out = `${kopf({ titel: s.titel, text: s.text, url, tief: '../../', formeln, ld })}<main>
<article>
<nav class="krumen" aria-label="Pfad"><a href="../">Alle Funktionen</a><span>${s.kurzname}</span></nav>
<div class="titel allein"><h1>${W.esc(s.h1)}</h1></div>
<div class="kurz"><h2>Kurz gesagt</h2><p>${zeile(s.kurz)}</p></div>
${s.rechner ? `<section class="rechner" id="rechner" data-rechner="${s.rechner}" hidden></section>\n` : ''}<div class="funktion"><div class="text">
${html(s.vorn)}
<a class="btn" href="../../#${s.ziel}">In der App öffnen</a>
</div><img class="schirm" src="../bild/${s.bild}.webp" width="603" height="1162" alt="${W.esc(s.alt)}"></div>
<div class="text">
${html(s.inhalt)}
</div>
<section class="fragen"><h2>Häufige Fragen</h2>${s.fragen.map(([f, a]) => `<h3>${zeile(f)}</h3><p>${zeile(a)}</p>`).join('')}</section>
<p class="leise stand">Stand: ${datum(s.stand)}. Das Bild zeigt die App mit Beispieldaten. Dieser Text ist mit KI geschrieben und mit KI geprüft.</p>
</article>
<section class="mehr"><h2>Mehr aus der App</h2><ul>${mehr.map((x) => `<li><a href="../${x.id}/"><b>${W.esc(x.h1)}</b><span>${x.kurzname}</span></a></li>`).join('')}<li><a href="../../lernen/"><b>Schulthemen einfach erklärt</b><span>Lernzettel</span></a></li></ul></section>
</main>
${s.rechner ? `<script src="../../lernen/rechner.js?v=${V}"></script>\n` : ''}${fuss('../../')}`;
  fs.mkdirSync(path.join(root, 'funktionen', s.id), { recursive: true });
  fs.writeFileSync(path.join(root, 'funktionen', s.id, 'index.html'), out);
}

/* ---------- Übersichten und Sitemap ---------- */
const liste = (ordner, name, u, inhalt) => fs.writeFileSync(path.join(root, ordner, 'index.html'), `${kopf({ ...u, url: `${HOST}/${ordner}/`, tief: '../', ld: { '@context': 'https://schema.org', '@graph': [{ '@type': 'CollectionPage', name: u.h1, url: `${HOST}/${ordner}/`, inLanguage: 'de' }, krumen([['NextClassmate', `${HOST}/`], [name, `${HOST}/${ordner}/`]])] } })}<main class="liste">
<h1>${u.h1}</h1>
${inhalt}
</main>
${fuss('../')}`);
liste('lernen', 'Themen', { h1: 'Schulthemen einfach erklärt', titel: 'Schulthemen einfach erklärt | NextClassmate', text: 'Lernzettel für 27 Fächer, von Mathe bis Musik: kurz erklärt, mit Aufgaben und Lösungen. Kostenlos und ohne Anmeldung.' },
  `<p class="vorspann">Aus jedem Fach mindestens ein Thema, mit Aufgaben und Lösungen. Über 500 weitere gibt es kostenlos in der App.</p>
<nav class="inhalt" aria-label="Bereiche"><ul>${GRUPPEN.map(([g]) => `<li><a href="#${W.slug(g)}">${g}</a></li>`).join('')}<li><a href="../funktionen/">Funktionen der App</a></li></ul></nav>
${GRUPPEN.map(([g, fs_]) => `<section id="${W.slug(g)}"><h2>${g}</h2><div class="faecher">${fs_.filter((f) => SEITEN.some((s) => s.fach === f)).map((f) => `<div>${bild(f)}<h3>${W.FAECHER[f]}</h3><ul>${SEITEN.filter((s) => s.fach === f).map((s) => `<li><a href="${s.id}/">${W.esc(s.h1)}</a></li>`).join('')}</ul></div>`).join('')}</div></section>`).join('\n')}`);
liste('funktionen', 'Funktionen', { h1: 'Was NextClassmate kann', titel: 'Alle Funktionen der Schul-App NextClassmate', text: 'Stundenplan, Hausaufgaben, Notenrechner, Karteikarten, Lernplan, Probeprüfungen und mehr. Kostenlos, ohne Werbung und ohne Konto.' },
  `<p class="vorspann">Alles für die Schule in einer App. Kostenlos, ohne Werbung und ohne Konto.</p>
<ul class="bereiche">${FUNKTIONEN.map((s) => `<li><a href="${s.id}/"><span class="guck"><img src="bild/${s.bild}.webp" width="603" height="1162" alt="" loading="lazy"></span><b>${W.esc(s.kurzname)}</b></a></li>`).join('')}</ul>
<p class="weiter">Dazu kommen Lernzettel für alle Fächer. <a href="../lernen/">Themen ansehen</a></p>`);

const neu = (l) => l.map((s) => s.stand).sort().pop(), karte = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8').replace(/ *<url><loc>[^<]*\/(?:lernen|funktionen)\/[\s\S]*?<\/url>\n/g, '');
fs.writeFileSync(path.join(root, 'sitemap.xml'), karte.replace('</urlset>', [['lernen', SEITEN], ['funktionen', FUNKTIONEN]].flatMap(([o, l]) => [[`${o}/`, neu(l)], ...l.map((s) => [`${o}/${s.id}/`, s.stand])]).map(([p, d]) => `  <url><loc>${HOST}/${p}</loc><lastmod>${d}</lastmod></url>\n`).join('') + '</urlset>'));
fehler.forEach((f) => console.log('FEHLER ', f));
console.log(`${SEITEN.length} Themenseiten, ${FUNKTIONEN.length} Seiten zur App, ${fehler.length} Fehler`);
process.exit(fehler.length ? 1 : 0);
