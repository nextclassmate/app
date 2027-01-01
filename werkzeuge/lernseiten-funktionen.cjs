/* Texte für die Seiten zu den Bereichen der App (funktionen/), gebaut von lernseiten.cjs. Aufbau wie in wissen/FORMAT.md.
   Nur behaupten, was die App wirklich kann. Ändert sich ein Bereich, hier den Text und in funktionen/bild/ das Bild erneuern (Beispieldaten, 603 × 1162).
   ziel: Seite in der App · vorn: steht neben dem Bild · rechner: Name aus lernen/rechner.js */
'use strict';
module.exports = [
  { id: 'notenrechner', kurzname: 'Notenrechner', h1: 'Notendurchschnitt berechnen', rechner: 'noten', bild: 'noten', alt: 'Notenübersicht in der App mit Schnitt 1,75 und einem Netzdiagramm der Fächer', ziel: 'grades', stand: '2027-01-01',
    titel: 'Notendurchschnitt berechnen: kostenloser Notenrechner', text: 'Trag deine Noten ein und sieh sofort deinen Schnitt, mit Gewichtung für schriftlich und mündlich. Dazu: welche Note du noch brauchst.',
    kurz: 'Zähle alle Noten zusammen und teile durch ihre Anzahl. Zählen schriftliche und mündliche Noten verschieden viel, rechnest du beide Schnitte getrennt aus und gewichtest sie danach.',
    vorn: `## In der App

In NextClassmate trägst du jede Note einmal ein. Danach siehst du:

- den Schnitt in jedem Fach und insgesamt
- deine Fächer als Balken, Netz, Blasen oder Verlauf
- welche Note du für deinen Wunschschnitt brauchst

Du wählst zwischen Noten von 1 bis 6 und Punkten von 0 bis 15. Die Gewichtung stellst du für jedes Fach einzeln ein.`,
    inhalt: `## So rechnest du selbst

1. Zähle deine schriftlichen Noten zusammen und teile durch ihre Anzahl.
2. Mach dasselbe mit den mündlichen Noten.
3. Nimm jeden Schnitt mal seinen Anteil und zähle beides zusammen.

> Beispiel: Schriftlich hast du 2 und 3, der Schnitt ist 2,5. Mündlich hast du 1 und 2, der Schnitt ist 1,5. Zählt schriftlich 60 %, dann gilt: $2{,}5 \\cdot 0{,}6 + 1{,}5 \\cdot 0{,}4 = 1{,}5 + 0{,}6 = 2{,}1$.

> Fehler: Wirf nicht alle Noten in einen Topf, wenn schriftlich und mündlich verschieden zählen. Hast du viele mündliche und wenige schriftliche Noten, stimmt der Schnitt sonst nicht.

## Was heißt 2+ oder 3-?

Viele rechnen mit 0,3 Abstand: 2+ zählt 1,7 und 2- zählt 2,3. So macht es auch dieser Rechner. Manche Schulen rechnen anders oder nur mit ganzen Noten.`,
    fragen: [['Ist das meine Zeugnisnote?', 'Nein, es ist ein Rechenwert. Die Zeugnisnote legt deine Lehrkraft fest, und dabei kann mehr zählen als der Durchschnitt.'], ['Wie viel zählt schriftlich und mündlich?', 'Das ist je nach Bundesland, Schule und Fach verschieden. Frag am besten deine Lehrkraft und stell den Anteil dann im Rechner ein.'], ['Werden meine Noten gespeichert?', 'Auf dieser Seite nicht, sie verschwinden, wenn du sie schließt. In der App bleiben sie ohne Konto auf deinem Gerät.']] },

  { id: 'stundenplan', kurzname: 'Stundenplan', h1: 'Stundenplan erstellen', bild: 'stundenplan', alt: 'Wochenplan in der App mit farbigen Fächern, Räumen und Uhrzeiten', ziel: 'timetable', stand: '2027-01-01',
    titel: 'Stundenplan erstellen: online und kostenlos', text: 'Stundenplan am Handy oder Computer anlegen: mit Räumen, Farben, A/B-Wochen und Vertretung. Kostenlos, ohne Werbung und ohne Konto.',
    kurz: 'Trag zuerst deine Unterrichtszeiten ein, dann die Fächer Tag für Tag. In NextClassmate tippst du dafür nur auf eine Stunde und wählst das Fach. Räume, Farben und A/B-Wochen kommen dazu, wenn du sie brauchst.',
    vorn: `## Das kann der Plan

- Ansicht für den Tag und für die Woche
- Fächer in eigenen Farben, mit Raum und Lehrkraft
- A- und B-Wochen und auf Wunsch der Samstag
- Ausfall und Vertretung für einzelne Stunden
- pro Fach notieren, was du mitbringen musst

Die Seite „Heute“ zeigt dir dann, welche Stunde gerade läuft und was als Nächstes kommt.`,
    inhalt: `## In vier Schritten zum Plan

1. **Zeiten festlegen.** Wann beginnt die erste Stunde, wie lang sind die Pausen?
2. **Hauptfächer eintragen.** Sie kommen am häufigsten vor, danach ist der Plan schon halb voll.
3. **Den Rest ergänzen.** Nebenfächer, AGs und Freistunden.
4. **Räume dazuschreiben.** Das hilft vor allem in den ersten Wochen nach den Ferien.

> Tipp: Gib jedem Fach eine feste Farbe und nimm dieselbe für Hefter und Ordner. Dann findest du morgens schneller, was in die Tasche muss.

## Plan an Freunde weitergeben

Aus deinem Plan macht die App einen QR-Code. Wer ihn scannt, bekommt denselben Plan und muss nichts abtippen. Dein Name und die Namen der Lehrkräfte sind nicht dabei, und der Code braucht keinen Server.`,
    fragen: [['Brauche ich ein Konto?', 'Nein. Ohne Konto bleibt der Plan auf deinem Gerät.'], ['Geht der Plan auch ohne Internet?', 'Ja, wenn du die App einmal geöffnet hast.'], ['Was mache ich bei A- und B-Wochen?', 'Schalte sie unter „Schultage und A/B-Wochen“ ein. Danach kannst du bei einer Stunde sagen, dass sie nur in einer der beiden Wochen stattfindet.']] },

  { id: 'hausaufgaben', kurzname: 'Hausaufgaben', h1: 'Hausaufgaben und Tests im Blick', bild: 'hausaufgaben', alt: 'Kalender in der App mit markierten Tests und Hausaufgaben', ziel: 'homework', stand: '2027-01-01',
    titel: 'Hausaufgabenheft digital: Aufgaben und Tests planen', text: 'Hausaufgaben, Tests und Referate an einem Ort: als Liste, Heft oder Kalender. Kostenlos, ohne Werbung und ohne Konto.',
    kurz: 'Schreib jede Aufgabe sofort auf, mit Fach und Abgabetag. In NextClassmate stehen Hausaufgaben, Tests und Termine zusammen in einem Kalender, und was erledigt ist, hakst du ab.',
    vorn: `## So sieht es in der App aus

- **Liste:** alles, was noch offen ist
- **Heft:** Woche für Woche wie ein Hausaufgabenheft
- **Kalender:** Tests, Referate und Aufgaben im Monat oder in der Woche

Auf der Seite „Heute“ fragt dich die App, ob du etwas auf hast. So denkst du eher ans Eintragen.`,
    inhalt: `## Damit nichts liegen bleibt

1. **Gleich aufschreiben.** Noch in der Stunde, nicht erst zu Hause.
2. **Genau aufschreiben.** „Buch S. 84, Nr. 3 a bis d“ hilft mehr als „Mathe“.
3. **Zuerst das, was morgen fällig ist.** Danach das Schwerste, solange du noch wach bist.
4. **Große Aufgaben teilen.** Ein Referat besteht aus Thema, Material, Stichwortkarten und Üben. Gib jedem Teil einen eigenen Tag.

> Tipp: Schau abends eine Minute auf den nächsten Tag: Was ist fällig, was muss in die Tasche?

> Fehler: Tests erst am Vortag eintragen. Trag sie an dem Tag ein, an dem sie angekündigt werden. Dann bleibt Zeit, das Lernen zu verteilen.`,
    fragen: [['Kann ich auch Tests und Referate eintragen?', 'Ja. Sie stehen im selben Kalender, und aus einem Test kannst du einen Lernplan machen.'], ['Kostet das etwas?', 'Nein. Die App ist kostenlos und zeigt keine Werbung.'], ['Wo liegen meine Einträge?', 'Ohne Konto nur auf deinem Gerät. Ein Konto gibt es ab 16 Jahren, damit hast du sie auf allen deinen Geräten.']] },

  { id: 'karteikarten', kurzname: 'Karteikarten', h1: 'Mit Karteikarten lernen', bild: 'karteikarten', alt: 'Zwei Kartenstapel in der App, elf Karten sind heute dran', ziel: 'cards', stand: '2027-01-01',
    titel: 'Karteikarten online erstellen und lernen, kostenlos', text: 'Karteikarten und Vokabeln am Handy lernen: Was du kannst, kommt seltener, was du nicht kannst, sofort wieder. Kostenlos und ohne Konto.',
    kurz: 'Schreib vorn eine Frage und hinten eine kurze Antwort. Antworte erst im Kopf und dreh dann um. Was du weißt, wiederholst du in immer größeren Abständen, was du nicht weißt, gleich noch einmal.',
    vorn: `## Wann eine Karte wiederkommt

Die App merkt sich für jede Karte, wie gut sie sitzt. Weißt du sie, kommt sie nach 1 Tag wieder, dann nach 3, 7, 14 und 30 Tagen. Weißt du sie nicht, übst du sie gleich noch einmal.

Du kannst eigene Stapel anlegen oder fertige Karten zu den Lernzetteln nehmen. Vokabellisten liest die App auch von einem Foto ab, das Foto bleibt dabei auf deinem Gerät.`,
    inhalt: `## Gute Karten schreiben

- **Eine Karte, eine Sache.** Fünf Fakten auf einer Karte kannst du nie ganz richtig haben.
- **Eine echte Frage.** „Was macht ein Ribosom?“ ist besser als nur „Ribosom“.
- **Kurze Antwort in eigenen Worten.** Abgeschriebene Sätze merkst du dir schlechter.
- **Ein Beispiel dazu.** Bei Vokabeln ein kurzer Satz, bei Formeln eine kleine Rechnung.

> Merke: Der wichtigste Moment ist das Nachdenken *vor* dem Umdrehen. Wer sofort umdreht, liest nur.

> Fehler: 200 Karten an einem Abend. Besser sind jeden Tag zehn Minuten, denn mit Pausen dazwischen bleibt mehr hängen.

Mehr dazu steht im Lernzettel [[lernen/karteikarten|Karteikarten, die funktionieren]].`,
    fragen: [['Gibt es fertige Karten?', 'Ja, zu den Lernzetteln in der App gehören Karten, dazu kommen Vokabeln für mehrere Sprachen.'], ['Wie viele neue Karten am Tag sind sinnvoll?', 'Fang mit etwa zehn bis zwanzig an. Die Wiederholungen kommen noch dazu, deshalb lieber weniger und dafür täglich.'], ['Brauche ich ein Konto?', 'Nein. Ohne Konto bleiben deine Karten auf deinem Gerät.']] },

  { id: 'lernplan', kurzname: 'Lernplan', h1: 'Lernplan erstellen', bild: 'lernplan', alt: 'Lernplan in der App mit 15 Minuten für heute, aufgeteilt in fünf Schritte', ziel: 'lernplan', stand: '2027-01-01',
    titel: 'Lernplan erstellen für Test, Klausur und Abitur', text: 'Lernplan in wenigen Minuten: Themen und Termin eintragen, die App verteilt alles auf die Tage davor. Kostenlos und ohne Konto.',
    kurz: 'Schreib alle Themen auf, schätze ein, was du schon kannst, und verteile sie auf die Tage vor dem Test. Der letzte Lerntag gehört der Wiederholung. Diese Verteilung nimmt dir die App ab.',
    vorn: `## Was die App für dich plant

Du gibst Fach, Themen, Termin, deine Lerntage und die Minuten pro Tag ein. Danach gilt:

- Jedes Thema wird erst gelernt und an späteren Tagen geübt.
- Am letzten Lerntag wird alles wiederholt.
- Was du verpasst, rückt von selbst nach.
- Hast du heute weniger Zeit, stellst du die Minuten kürzer.`,
    inhalt: `## Ein Beispiel für fünf Tage

| Tag vor dem Test | Was du tust |
|---|---|
| 5 | Thema A verstehen, zwei Aufgaben dazu |
| 4 | Thema B verstehen, kurz A abfragen |
| 3 | Thema C verstehen, kurz B abfragen |
| 2 | Gemischte Aufgaben zu A, B und C |
| 1 | Nur wiederholen, was noch wackelt, früh schlafen |

> Merke: Dreimal 20 Minuten an drei Tagen bringen meist mehr als eine Stunde am Stück. Zwischen den Tagen vergisst du ein wenig, und genau das Zurückholen festigt den Stoff.

> Tipp: Plan Aufgaben statt Zeiten. „Fünf Aufgaben zur pq-Formel“ kannst du abhaken, „Mathe lernen“ nicht.

Ausführlicher steht das im Lernzettel [[lernen/lernplan|Einen Lernplan machen]].`,
    fragen: [['Wie früh soll ich anfangen?', 'Für einen normalen Test reichen oft fünf bis sieben Tage, für eine große Klausur sind zwei Wochen besser. In der App planst du bis zu 60 Tage im Voraus.'], ['Was, wenn ich einen Tag nicht schaffe?', 'Dann rückt der Stoff auf die nächsten Tage. Du musst nicht neu planen.'], ['Kann ich den Plan in meinen Kalender übernehmen?', 'Ja, die App erstellt eine Kalenderdatei mit einem Termin für jeden Lerntag.']] },

  { id: 'probepruefung', kurzname: 'Probeprüfung', h1: 'Probeprüfung für Klasse 10 und Abitur', bild: 'probepruefung', alt: 'Auswahl der Probeprüfungen in der App für Klasse 10 in Mathe, Deutsch und Englisch', ziel: 'pruefung', stand: '2027-01-01',
    titel: 'Probeprüfung für MSA und Abitur kostenlos üben', text: 'Üben wie in der Prüfung: auf Zeit, mit Lösungen und geschätzter Note. Mathe, Deutsch, Englisch und Bio. Kostenlos, nicht offiziell.',
    kurz: 'Eine Probeprüfung zeigt dir, ob du den Stoff auch unter Zeitdruck kannst. Schreib sie etwa eine Woche vorher in einem Rutsch, korrigiere ehrlich und übe danach nur, was gefehlt hat.',
    vorn: `## Diese Prüfungen gibt es

- **Klasse 10 (MSA):** Mathe, Deutsch, Englisch
- **Abitur:** Mathe im Grundkurs und im Leistungskurs, Biologie

Die Uhr läuft mit. Am Ende vergleichst du mit den Lösungen und siehst, welche Note es ungefähr wäre. In Mathe bekommst du jedes Mal neue Zahlen.`,
    inhalt: `> Merke: Diese Prüfungen sind nicht offiziell. Alle Aufgaben sind extra für NextClassmate geschrieben, mit Hilfe von KI, keine stammt aus einer echten Prüfung. Keine Lehrkraft hat die Aufgaben und Lösungen geprüft, es können Fehler darin sein. Die Zeiten lehnen sich an Brandenburg an, der Notenschlüssel für Klasse 10 auch. Andere Bundesländer haben andere Vorgaben.

## So nutzt du eine Probeprüfung richtig

1. **Echte Bedingungen.** Handy auf lautlos, nur erlaubte Hilfsmittel, kein Nachschlagen.
2. **Erst einen Überblick verschaffen.** Lies alle Aufgaben und fang mit denen an, die du sicher kannst.
3. **Zeit einteilen.** Bei 90 Minuten und 60 Punkten hast du etwa eineinhalb Minuten pro Punkt.
4. **Streng korrigieren.** Gib dir nur Punkte für das, was wirklich dasteht.
5. **Fehler sortieren.** Nicht gewusst, falsch gerechnet oder falsch gelesen? Dagegen hilft jeweils etwas anderes.

> Fehler: Die Probeprüfung am Abend vorher schreiben. Dann bleibt keine Zeit, die Lücken zu schließen, und die Nervosität steigt.`,
    fragen: [['Kommen diese Aufgaben in meiner Prüfung dran?', 'Nein. Sie üben ähnliche Themen und dieselbe Art zu arbeiten. Welche Themen bei dir drankommen, sagen dir deine Lehrkräfte und die Vorgaben deines Bundeslands.'], ['Wie genau ist die Note?', 'Sie ist eine Schätzung. Offene Aufgaben bewertest du selbst mit einer Checkliste.'], ['Sieht jemand meine Antworten?', 'Nein. Antworten und Ergebnisse bleiben auf deinem Gerät.']] },

  { id: 'fokus-timer', kurzname: 'Fokus-Timer', h1: 'Fokus-Timer zum Lernen', rechner: 'timer', bild: 'fokus', alt: 'Fokus-Timer in der App, eingestellt auf 25 Minuten', ziel: 'fokus', stand: '2027-01-01',
    titel: 'Lern-Timer online: 25 Minuten lernen, 5 Pause', text: 'Kostenloser Timer zum Lernen: Zeit wählen, starten, konzentriert bleiben. Dazu Tipps, wie lang eine Lernrunde sein sollte.',
    kurz: 'Stell 25 Minuten ein, leg das Handy weg und arbeite nur an einer Sache. Danach machst du 5 Minuten Pause. Nach vier Runden ist eine längere Pause dran.',
    vorn: `## Mehr davon in der App

- Runden von 5 bis 90 Minuten
- bis zu vier Runden hintereinander, dazwischen 5 Minuten Pause
- eine Hausaufgabe auswählen, an der du arbeitest
- ruhige Bilder: Finsternis, Berge, Meer oder Regen`,
    inhalt: `## Warum kurze Runden helfen

Eine Stunde Lernen klingt lang, 25 Minuten wirken machbar. Du fängst leichter an, und die Pause ist schon fest eingeplant. Dazu kommt: Jede Nachricht auf dem Handy reißt dich heraus, und du brauchst Zeit, um wieder hineinzufinden.

## Welche Länge passt?

| Aufgabe | Runde |
|---|---|
| Vokabeln, Karteikarten | 10 bis 15 Minuten |
| Hausaufgaben, Rechenaufgaben | 25 Minuten |
| Aufsatz, Probeklausur | 45 bis 60 Minuten |

Das sind Erfahrungswerte, keine festen Regeln. Nimm die Länge, nach der du noch gern weitermachst.

> Tipp: Schreib vor dem Start auf, was am Ende fertig sein soll. Und leg das Handy in ein anderes Zimmer, wenn du es für die Aufgabe nicht brauchst.

> Fehler: In der Pause durch Videos scrollen. Steh lieber auf, trink etwas oder schau aus dem Fenster. Danach fällt das Weitermachen leichter.`,
    fragen: [['Läuft der Timer weiter, wenn ich den Tab wechsle?', 'Ja. Er rechnet mit der Uhrzeit und zeigt beim Zurückkommen die richtige Restzeit. Der Ton kann sich im Hintergrund verspäten.'], ['Sind 25 Minuten das Beste für alle?', 'Nein. Manche arbeiten lieber 15, andere 45 Minuten am Stück. Probier es aus.']] },

  { id: 'arbeitsblatt-scanner', kurzname: 'Ordner und Scanner', h1: 'Arbeitsblätter scannen und ordnen', bild: 'ordner', alt: 'Ordner in der App, für jedes Fach einer, darüber der Knopf Blatt scannen', ziel: 'dateien', stand: '2027-01-01',
    titel: 'Arbeitsblätter scannen und als PDF ordnen, kostenlos', text: 'Arbeitsblatt abfotografieren, gerade ziehen, als PDF im richtigen Fach ablegen. Deine Fotos bleiben auf deinem Gerät. Kostenlos.',
    kurz: 'Fotografiere das Blatt von oben bei gutem Licht. Die App zieht es gerade, hellt es auf und legt es als PDF in den Ordner des Fachs. Kein Foto verlässt dabei dein Gerät.',
    vorn: `## Das steckt drin

- bis zu 20 Seiten in einem Scan
- Original, sauber aufgehellt oder schwarzweiß
- für jedes Fach ein Ordner, eigene Ordner kommen dazu
- auch PDFs, Bilder und eigene Notizen ablegen`,
    inhalt: `## Damit der Scan gut lesbar wird

1. Leg das Blatt auf einen **dunklen, glatten Tisch**. So erkennt die App den Rand besser.
2. Stell dich so hin, dass **dein Schatten** nicht auf das Papier fällt. Tageslicht ist am besten.
3. Halte das Handy **gerade über** das Blatt, alle vier Ecken müssen im Bild sein.
4. Prüf die Ecken und wähl „Sauber“, wenn der Hintergrund grau wirkt.

> Tipp: Gib dem Scan gleich einen Namen mit Thema, zum Beispiel „Zellaufbau Übersicht“. „Scan 14“ findest du vor dem Test nicht wieder.

## Was du scannen darfst

Einzelne Arbeitsblätter für dich selbst sind in der Regel in Ordnung. Ganze Bücher darfst du nicht kopieren. Und gib Scans von fremden Blättern nicht weiter, also auch nicht in den Klassenchat. Die Regeln dazu stehen in den [[seite/scanner|Nutzungsbedingungen]].`,
    fragen: [['Wo liegen meine Scans?', 'Nur auf deinem Gerät, im Speicher deines Browsers. Sie werden nicht hochgeladen und auch nicht mit deinem Konto abgeglichen.'], ['Was passiert, wenn ich die Browserdaten lösche?', 'Dann sind die Scans weg. Wichtige Blätter solltest du zusätzlich woanders speichern.']] },

  { id: 'taschenrechner', kurzname: 'Taschenrechner', h1: 'Taschenrechner für die Schule', bild: 'rechner', alt: 'Taschenrechner in der App mit Tasten für Brüche, Potenzen und Wurzeln', ziel: 'calc', stand: '2027-01-01',
    titel: 'Taschenrechner online für die Schule, kostenlos', text: 'Wissenschaftlicher Taschenrechner mit Gleichungen, Graphen, Prozent, Geometrie und Statistik. Kostenlos, ohne Werbung und ohne Konto.',
    kurz: 'Der Rechner in NextClassmate kann mehr als Plus und Minus: Er löst Gleichungen, zeichnet Graphen und rechnet Prozente, Flächen und Einheiten aus.',
    vorn: `## Was er rechnet

- Brüche, Potenzen, Wurzeln, Winkel
- **Gleichungen** und **Graphen**
- **Prozent** und **Einheiten umrechnen**
- **Geometrie:** Dreiecke, Kreise, Körper
- **Analysis**, **Vektoren** und **Statistik** für die Oberstufe
- **Kopfrechnen** zum Üben`,
    inhalt: `## Drei typische Fehler beim Eintippen

1. **Klammern vergessen.** $\\frac{6}{2 + 1}$ tippst du als 6 : (2 + 1). Ohne Klammern rechnet jeder Rechner $6 : 2 + 1 = 4$ statt $2$.
2. **Falscher Winkelmodus.** In der Mittelstufe brauchst du fast immer DEG (Grad). Steht oben RAD, ist $\\sin(30)$ nicht $0{,}5$.
3. **Minus vor dem Quadrat.** $-3^2$ ist $-9$, aber $(-3)^2$ ist $9$.

> Tipp: Überschlag vorher im Kopf, was ungefähr herauskommen muss. $19{,}8 \\cdot 5{,}1$ ist etwa $20 \\cdot 5 = 100$. Zeigt der Rechner 1009,8, hast du ein Komma vergessen.

Für einzelne Themen gibt es kleine Rechner mit Erklärung: [[mathe/satz-des-pythagoras|Satz des Pythagoras]], [[mathe/prozentrechnung|Prozentrechnung]] und [[mathe/quadratische-funktionen|Quadratische Funktionen]].`,
    fragen: [['Darf ich ihn in der Klassenarbeit benutzen?', 'In der Regel nicht, denn er läuft auf dem Handy. Frag deine Lehrkraft, welche Hilfsmittel erlaubt sind.'], ['Geht er ohne Internet?', 'Ja, wenn du die App einmal geöffnet hast.']] },
];
