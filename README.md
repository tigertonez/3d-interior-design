# First Floor Studio

Ein lokaler 2D- und 3D-Editor für Wohnungen. Die private Ausgabe enthält die Schöneberger Dachgeschosswohnung im 5. OG. Modellmaße, Dachprofil, Fensterlagen und Türanschläge sind vorläufig.

## Eine Wohnung anlegen

1. **Neue Wohnung** öffnet den Assistenten. Miss in Zentimetern zwischen den inneren Wandflächen. Trage Breite, Tiefe, Deckenhöhe und Wandstärke ein. Die Vorschau reagiert direkt auf Änderungen. Markiere je Raum, ob die Maße geschätzt, gemessen oder aus einem Scan übernommen sind.
2. **Weiterer Raum** fügt an einer gewählten Seite des Nachbarraums einen rechteckigen Raum an. Mit Versatz kannst du die gemeinsamen Ecken verschieben. Ein positiver Wert verschiebt nach rechts oder unten. Lege auch bei einem L-förmigen Grundriss zuerst die Rechtecke an. Nach dem Verschieben einzelner Ecken zu schrägen Wänden ist der Rechteckassistent für diesen Grundriss nicht mehr verfügbar.
3. **Wohnung erstellen** öffnet das leere 3D-Modell. Unter **Räume** ergänzt du Räume, Türen und Fenster. Die vorgeschlagenen Öffnungen sind mittig und vorläufig. Prüfe Höhe, Breite, Unterkante und Abstand der Mitte vom Wandanfang. Der Detail-Editor zeigt Millimeter. Im Grundriss lassen sich Punkte und Öffnungen mit **Bearbeiten** ziehen.
4. Ziehe Möbel ins Modell oder klicke im Inventar ein Objekt an und wähle **Im Raum platzieren**. **Rundgang** öffnet die Innenansicht. Über den kleinen Grundriss oder die Raumliste wechselst du den Raum.

**Die besten Vorlagen** sind eine Skizze mit Innenmaßen und Fotos aus jeder Raumecke. Fotografiere auch Bodenbeläge, Türanschläge und Fenster. Bei Dachschrägen helfen zwei Höhen mit dem Abstand dazwischen. Ein langsames Video kann die Raumfolge verdeutlichen. Bei einem [RoomPlan-Scan](https://developer.apple.com/documentation/roomplan) überträgst du die Maße und kontrollierst eine lange Wand mit dem Maßband.

### Fotos und Grundrisse

Unter **Neue Wohnung** oder **Raum hinzufügen** kannst du mehrere Bilder auswählen, hineinziehen, aus der Zwischenablage einfügen oder auf dem Handy aufnehmen. Mit einem Klick auf das Vorschaubild öffnest du die große Ansicht. Wähle pro Bild Raum und Motiv, ergänze bei Bedarf eine Notiz. Über **Wohnungsname → Fotos & Aufmaß** kannst du später Bilder ergänzen und neu zuordnen.

**Einen Raum aus einem Plan übernehmen** geht mit einem geraden, maßstäblichen Grundriss als Bild. Wähle das Motiv **Grundriss** und dann **Raum im Grundriss messen**. Markiere zwei diagonal gegenüberliegende Innenecken eines rechteckigen Raums. Gib die waagerechte Innenbreite in cm ein. Die App schätzt die Tiefe aus dem Seitenverhältnis. Überprüfe sie vor Ort. Für einen PDF-Plan kannst du einen Screenshot der Draufsicht verwenden. Perspektivische Fotos eignen sich dafür nicht.

Die App verarbeitet Bilder lokal und speichert eine JPEG-Kopie mit höchstens 2.200 Pixeln an der längsten Seite ohne die ursprünglichen Kameradaten. Falls der Browser HEIC nicht lesen kann, wähle JPG oder PNG. PDF, Videos und Scans bleiben unveränderte Anhänge. Pro Wohnung sind bis zu 48 Referenzen mit jeweils bis zu 32 MiB möglich. Alle Anhänge inklusive Möbel dürfen zusammen höchstens 128 MiB groß sein. Aus Fotos, Videos und Scans entsteht kein automatisches 3D-Modell. Ein fertiger Grundriss lässt sich als Studio-JSON oder als OpenPlan3D-JSON mit einer Ebene importieren.

Der Wohnungsname oben öffnet die Projektliste. Jede Wohnung und jeder Import erhält einen eigenen lokalen Speicherplatz. Die Liste gilt für diesen Browser und diese Adresse bzw. die jeweilige App. Bei **Nur in diesem Tab** ist der dauerhafte Speicher voll oder blockiert. Exportiere betroffene Wohnungen vor dem Schließen. **Exportieren** sichert die gerade geöffnete Wohnung einschließlich aller Varianten und privater Anhänge als JSON-Datei.

## Weitergeben

Zum Testen reicht die portable HTML-Datei mit [Erste-Schritte.txt](Erste-Schritte.txt). Für beides zusammen erzeugt `npm run build:testversion` eine ZIP-Datei auf macOS oder Linux mit installiertem `zip`. Teile nur die Testversion. Die Freunde brauchen keinen GitHub-Zugang.


| Datei in `dist/` | Inhalt |
| --- | --- |
| `First-Floor-Studio-Test.zip` | Portable HTML-Datei und deutsche Kurzanleitung zum Weitergeben |
| `First-Floor-Studio.html` | Portable Ausgabe mit fiktiver Beispielwohnung, direkt im Browser öffnen |
| `First-Floor-Studio-Portable.zip` | Dieselbe Beispielwohnung als Mac-App für die beim Kompilieren gewählte Prozessorarchitektur, ab macOS 13 |
| `index.html`, `First Floor Studio.app`, `First-Floor-Studio.zip` | **Privat** mit der Schöneberger Wohnung |

Die Mac-Builds sind lokal signiert und nicht von Apple notarisiert. Für andere Geräte empfiehlt sich die einzelne HTML-Datei. Sie enthält Skripte, Modelle und Schriften und funktioniert offline. Externe Dienste wie Wetter und Produktabfragen werden nur bei Benutzung angefragt.

## Ansicht und Einrichtung

Die neue Variante **Studio** ist ein Einrichtungsvorschlag. **Bestand** und **Variante A** bleiben separat wählbar. Bei einem angepassten älteren Grundriss kannst du den Vorschlag über **+ Studio** hinzufügen, sofern genügend Platz im Inventar und in der Variantenliste frei ist. Die Positionen beziehen sich auf die ursprüngliche Skizze. Prüfe bei abweichenden Wänden den Reiter **Prüfung**.

Das Funkensymbol wählt ein frei gesetztes Studiolicht. Sonne, Sonnenuntergang und Mond verwenden die Lichteinstellungen. Der Standort ist je Wohnung einstellbar. Die Uhr bleibt auf Berliner Zeit. Die Außenansicht, Oberflächen und Dekoration sind illustrativ. Das Lichtmodell nähert indirektes Licht für bis zu zwölf große Glasflächen an. Der Editor berechnet weiche Bodenschatten aus den Formen von Möbeln und Wänden. Er ergänzt kleine Schatten an Kanten und Kontaktstellen anhand der im Bild sichtbaren Abstände. Das Ergebnis ist eine interaktive Vorschau und keine Messung der realen Helligkeit.

## Auf dem Mac einrichten

Öffne `dist/First Floor Studio.app` per Doppelklick. Das App-Bundle enthält den Editor und speichert das Projekt lokal in seinem eigenen Speicher. Aus dem Quellordner baust du die App mit `npm run build:mac`. Dafür brauchst du Node.js und die Xcode Command Line Tools.

Über das Palettensymbol wechselst du zwischen Terrakotta, Ultramarin, Graphit und Moos. Die Darstellung wird lokal gespeichert. Die Schriften Syne und Instrument Sans sind im Build eingebettet. Ihre Lizenzen liegen in `vendor/fonts`.

Um einen Stand aus der Browser-Vorschau mitzunehmen, wähle dort **Exportieren** und öffne die JSON-Datei in der Mac-App über **Wohnungsname → Projekt importieren**.

### Projektordner und Browser-Vorschau

1. Entpacke den Projektordner und öffne `Lokal_installieren.command`. Das Skript kopiert den Ordner nach `~/Projects/First-Floor-Studio` und öffnet ihn im Finder. Ein vorhandener Zielordner wird dabei respektiert.
2. Öffne im Zielordner `Vorschau_starten.command`. Der Browser öffnet die App unter [127.0.0.1:4173](http://127.0.0.1:4173/). Node.js muss installiert sein. Falls noch die Vorschau der alten Kopie läuft, beende sie mit Ctrl+C und starte die Vorschau aus dem neuen Ordner.
3. Lege in Codex über **Projects → + → Local** ein Projekt namens **First Floor Studio** an und füge den Zielordner als Quellordner hinzu. Starte weitere Chats im Projekt. Die Datei `AGENTS.md` gibt ihnen den Einstieg in Code, Vorschau und Referenzen.

Lege Fotos, LiDAR-Dateien, Aufmaße und Recherche in [`references/`](references/README.md) ab. Nenne in einem neuen Chat bei Bedarf den Dateinamen. Sichere deine Möbelvarianten und Geometrie über **Exportieren** als Studio-JSON in `references/projektstaende/`. Die Vorschau lädt deinen Browserstand für dieselbe Adresse automatisch. Der JSON-Export erlaubt auch die Wiederherstellung in einem anderen Browser.

## Lokale Vorschau

Starte im Projektordner `npm run dev`. Der Tab unter http://127.0.0.1:4173/ lädt neu, wenn der Build `dist/index.html` aktualisiert. Die Vorschau hört nur auf diesem Gerät. Einen Browserstand aus einer separat geöffneten HTML-Datei kannst du als Studio-JSON exportieren und in der Vorschau importieren.

Im Modus **Bearbeiten** sind Wand- und Balkonecken sowie Öffnungen im Grundriss direkt ziehbar. Möbel und Bauteile lassen sich auch in 3D bewegen. Ausgewählte Teile drehen sich mit **−90°**, **+90°**, **Wenden** oder den Tasten **Q** und **E** für 15°-Schritte.

## Direkt öffnen

Öffne `dist/index.html` in Chrome oder einem anderen aktuellen Browser. Das gebündelte HTML enthält alle für den Editor benötigten Dateien. Es braucht weder eine Installation noch einen Account. Falls WebGL 2 fehlt, öffnet sich der Grundriss. Der Browser hält je Wohnung den letzten gespeicherten Stand. Der JSON-Export macht die Fassung unabhängig von Browser und Dateipfad.

Mit **Rundflug** startet in der 3D-Ansicht ein kompletter Kameraschwenk um das Modell. Manuelle Kamerabewegungen stoppen ihn. Unter **Raumdaten** bearbeitest du Wandpunkte, Öffnungen, die Schlafzimmerschräge, Dachfenster und Bauteile.

### Rundgang und Wandmarkierungen

**Rundgang** zeigt die aktive Einrichtungsvariante aus der Innenperspektive. **WASD** bewegt die Kamera. Mit den **Pfeiltasten** oder durch Ziehen mit der Maus schaust du dich um. Die Kamera kann durch modellierte freie Türöffnungen gehen und respektiert Wände, Möbelkörper und die Dachschrägen. Die virtuelle Brennweite reicht von 8 bis 48 mm und startet bei 19 mm. **Tag**, **Abend** und **Nacht** verwenden den gewählten Tag aus den Lichteinstellungen. **PNG** speichert den aktuellen Ausschnitt mit bis zu 2.400 Pixeln an der längeren Bildkante.

### 3D-Modell

[3D-Modell direkt öffnen](http://127.0.0.1:4173/?view=3d) zeigt die zuletzt geöffnete Wohnung in der Übersicht. Über **Anzeige → Vorderwände absenken** wird der Blick ins Modell frei. Diese Ansicht verändert keine Maße. Im Bearbeitungsmodus und bei eingeblendetem Dach gelten wieder die normalen Einstellungen der Wände. Das Kamerasymbol neben dem Zoom speichert den gewählten Blickwinkel als PNG mit bis zu 2.400 Pixeln an der längeren Bildkante.

Beide 3D-Ansichten verwenden dasselbe Holzmaterial [Wood Floor](https://polyhaven.com/a/wood_floor) von Dimitrios Savva ([CC0](https://polyhaven.com/license)). Die App enthält lokal eingebettete Bilder für Farbe, Struktur und Glanz. Bis zu zwei Spiegel zeigen die Szene aus dem jeweiligen Blickwinkel. Der Editor nähert die übrigen Reflexionen an. Oberflächen und ungemessene Bauteile sind vorläufig.

Das aktualisierte private Studio-Beispiel enthält 30 separat bearbeitbare Einrichtungsgegenstände. Es erscheint bei einem frischen Start und bei unveränderten Kopien der ursprünglichen Studio-Vorlage. Angepasste Einrichtungsvarianten behalten ihre Gegenstände.

Ein Doppelklick auf eine Wand, ein Möbel oder ein sichtbares Bauteil öffnet seine Maße im Inspektor. Mit **Wände** in der Ansicht schaltest du eine Wand per Klick zwischen transparent, Kontur und ausgeblendet um. Unter **Raumdaten → Wände** stellst du den Modus direkt ein, auch für ausgeblendete Wände. Die Darstellung wird im Projekt gespeichert. **Freie Wand** setzt mit zwei Klicks auf den Boden eine eigene Wand mit editierbaren Endpunkten, Stärke und Höhe. Vorhandene Raumgrenzen bleiben dabei erhalten.

Aktiviere **Markieren** und tippe auf eine Wand. Die Nummer bleibt in Grundriss, 3D-Übersicht und Rundgang derselben Wand zugeordnet. **Referenz kopieren** liefert den Namen der Wand, die Wandseite, den Abstand zum Wandanfang und gegebenenfalls die Höhe. Markierungen und Notizen werden gespeichert und im Studio-JSON exportiert. Der lokale Link öffnet die Markierung im selben gespeicherten Projekt.

### Inventar und Einrichtung

Das **Inventar** gilt für alle Varianten. Es enthält vorhandene, geplante und ungeklärte Objekte sowie das vorerst ausgeschlossene Metallregal. Filtere nach Kategorie oder Status und suche auch nach Hersteller oder Modell. Ziehe eine Karte in den Grundriss oder die 3D-Ansicht. Alternativ wähle **Im Modell positionieren** und klicke an die gewünschte Stelle. **Im Raum platzieren** schlägt eine Position vor. **Aus Raum entfernen** entfernt die gewählte Platzierung. Das Objekt bleibt im Inventar. Unter **Anzeige → Statusfarben** blendest du die Konturen ein oder aus.

Im Objektinspektor findest du die Maße, **Bearbeiten** und die 3D-Vorschau. Unter **Position und Montage** stehen die Platzierungsdaten. Kleine Objekte kannst du auf Ablagen stellen, die Klemmleuchte an einer Tischkante befestigen und Bilder an einer Wand montieren. Befestigte Objekte folgen der Bewegung ihres Trägers. Bei Schränken und Schubladen zeigen der Regler und die Platzierungsprüfung den benötigten Öffnungsraum.

Maßangaben unterscheiden Herstellerdaten, bestätigte Werte, Foto-, Scan- und Modellschätzungen sowie generische Annahmen. Sage und IKEA liefern Herstellermaße für die beiden identifizierten Produkte. Ihre 3D-Geometrie wurde anhand der veröffentlichten Produktdarstellung angenähert.

- [Sage Barista Express BES875 / SES875](https://www.sageappliances.com/de-de/product/bes875)
- [IKEA RIMFORSA 903.992.84](https://www.ikea.com/de/de/p/rimforsa-werkbank-edelstahl-bambus-90399284/)

Im Möbel-Editor stehen **Vorschaubild & 3D-Modell** und **Referenzfotos** nebeneinander. Du kannst ein Foto direkt aus der Zwischenablage einfügen. Für Teppiche und das Canvas lässt sich das Foto über vier Eckpunkte als entzerrte Oberflächentextur verwenden. Ein statisches GLB mit eingebetteten Texturen wird auf die Inventarmaße skaliert. Fotos, LiDAR- und RoomPlan-Dateien lassen sich als Referenzen anhängen. Der Studio-JSON-Export enthält auch die angehängten Dateien. Undo/Redo greift innerhalb der laufenden Sitzung.

### Licht und Drehspots

Unter **Licht → Drehvorschlag → Als Variante anlegen** entsteht eine eigene Variante auf Basis des Bestands. Die Vorschläge für Porträt, Kaffee und die Kommode öffnen Kamerapositionen im Rundgang. **Tageslicht** nutzt nach Auswahl einer Kamera das längste modellierte Sonnenfenster am Motiv oder eine passende Tageszeit. **Wohnabend** und **Drehabend** schalten die vorgeschlagenen Leuchten. Geometrie, Stoff und Lichtwerte können mit neuen Fotos und Messungen genauer modelliert werden.

**Licht** enthält Tag, Abend und Nacht, den Datum- und Zeitregler und die Schalter für die Leuchten der aktiven Variante. Pro Platzierung kannst du Licht schalten und bei dimmbaren Leuchten die Helligkeit verändern. Im Modell-Editor stehen Lichtstrom, Farbtemperatur, Kegel, Richtung, Quellposition und Schatten zur Verfügung. Lichtwerte ohne Produktdaten sind geschätzt. Ein IES-Profil vom Typ C mit `TILT=NONE` kann die Verteilung innerhalb des eingestellten Kegels vorgeben. Die Vorschau nutzt direktes Kunstlicht, qualitative Umgebungshelligkeit und bis zu vier Leuchtenschatten gleichzeitig. **24 h abspielen** zeigt einen Berliner Kalendertag in rund 24 Sekunden. Der Kamerarundflug lässt sich separat starten. Die Sonnenrichtung folgt den [NOAA-Gleichungen](https://gml.noaa.gov/grad/solcalc/solareqns.PDF). Die Standortkoordinaten und der geschätzte Fassadenazimut können angepasst werden. Zeitfenster für direkte Sonne an den Drehspots berücksichtigen modellierte Wände, Verglasungen und Dachflächen. Für Helligkeit in Lux und Schatten von Nachbargebäuden, Bäumen oder Dachüberständen fehlen Aufmaß und Materialdaten.

Die Bewölkung kann offline eingestellt werden. **Wetterdaten laden** fragt stündliche Bewölkung und Außenstrahlung für den gewählten Tag bei [Open-Meteo](https://open-meteo.com/en/docs) ab. Dazu werden das Datum und auf zwei Nachkommastellen gerundete Koordinaten übertragen. Die [DWD-Klimawerte](https://www.dwd.de/DWD/klima/beratung/ak/ak_103840_rw.pdf) für Berlin-Tempelhof sind als Vergleich im Wetterbereich hinterlegt.

### Kleinanzeigen und Raumfokus

**Kleinanzeigen** in der Möbelbibliothek übernimmt einen einzelnen Anzeigenlink als Quelle. Kopiere die Beschreibung in das Formular und wähle **Maße lesen**. Eindeutig zugeordnete Maße und ein eindeutiger Preis werden übernommen. Fehlende oder widersprüchliche Angaben kannst du ergänzen oder die Anzeige erst mal **merken**. Der **Möbeltyp** wird aus Titel und Beschreibung vorgeschlagen und lässt sich manuell wählen. Mit drei geprüften Maßen speichert **Speichern & platzieren** ein vereinfachtes 3D-Modell des gewählten Typs und sucht einen passenden Platz. Bei mehrdeutigen Angaben steht die Maßbox zur Verfügung. Wenn du unten in der Raumansicht einen Raum gewählt hast, sucht die App dort. Der Import arbeitet lokal mit manuell bereitgestelltem Text.

Wähle **Bad** im Raumfokus, um Wanne, WC und die geschätzte Platzierung des Waschbeckens näher zu sehen. **Raumdaten** enthält die separate Badschräge und das Dachfenster. **Bearbeiten** schaltet das Verschieben der Sanitärobjekte ein.

Ein Testablauf für Bibliothek und Varianten:

1. Wähle **Variante A**.
2. Öffne **Möbel hinzufügen**, füge den unten verlinkten IKEA-Produktlink ein und klicke **Link prüfen**. Der hinterlegte Datensatz liefert 1.200 × 635 × 920 mm mit Quellenbeleg.
3. Wähle **Hinzufügen** und **Im Raum platzieren**. Ziehe die Werkbank im Grundriss oder in der 3D-Ansicht. Positionsfelder erlauben millimetergenaue Eingaben.
4. Stelle die Werkbank an den niedrigen Kniestock im Schlafzimmer, um eine Dachkollision auszulösen. **Freie Position suchen** berechnet einen Vorschlag. **Anwenden** ändert die Platzierung.
5. Prüfe **Raumdaten**, **Vergleichen**, **Rückgängig** und **Exportieren**. Der Export enthält die Testwohnung, Varianten, Maße und ihre Belege.

[RIMFORSA Werkbank · IKEA Deutschland · 903.992.84](https://www.ikea.com/de/de/p/rimforsa-werkbank-edelstahl-bambus-90399284/)

## Was die erste Version abdeckt

- Synchroner 2D-Grundriss und orbitfähige 3D-Ansicht. Editierbare Wandpunkte, Wandstärke, Balkonpolygon, Tür-/Fenstermaße und Schwenkseite. Eine geneigte Deckenebene lässt sich in zwei Richtungen neigen. Die Flächenanzeige misst entlang der Wandachsen.
- Möbelbibliothek mit Fotos, Maßquellen pro Feld, erkennbaren Konflikten im Datenblatt und parametrischen, metrisch skalierten Platzhaltern. Andere URLs können gelesen werden, wenn die Seite Browserzugriff erlaubt. Bei blockierten Seiten funktionieren eingefügter Text und manuelle Maße. Fotos werden auf diesem Gerät verkleinert und im Projekt gespeichert.
- Rechnerische Checks gegen Dachfläche, Umriss, Wand, andere abgestellte Möbel und 90°-Drehflügel. Die Modellannahmen stehen in der Registerkarte **Prüfung**. Jede durch Anpassen, Platzieren oder Importieren gemachte Änderung kann in der laufenden Sitzung rückgängig gemacht werden.
- Der Studio-JSON-Import stellt eigene Exporte wieder her. Der OpenPlan3D-JSON-Adapter übernimmt die Raumkonturen, geraden Wände, Türen und Fenster einer Ebene. Er erzeugt eine markierte, 2,50 m hohe Ersatzdecke, bis die fertige Dachunterkante gemessen ist. Die Benchmarkdatei zum Ausprobieren liegt unter `tests/openplan3d-attic.json`.

Die Wohnung in Schöneberg steht als Aufmaß noch aus. Automatische Erfassung aus RoomPlan und LiDAR, automatische Foto-Identifikation, allgemeine Websuche, Image-to-3D und detailgetreue Dachflächen und quellenbasierte Einrichtungsberatung sind weitere Ausbauschritte. Der Vorschlag sucht in einem 24 × 24 m großen Ausschnitt um die aktuelle Position mit 200 mm Schrittweite. Die 3D-Deko der Testszene ist illustrativ.

## Entwicklung und Prüfung

Die private Ausgabe verwendet ohne lokale Konfiguration eine ungefähre Lage im Stadtteil. In der optionalen, von Git ignorierten Datei `src/studio.private.json` kannst du unter `location` die Werte `latitude` und `longitude` und unter `mattress` einen lokalen Objektnamen hinterlegen. Die portable Ausgabe lässt diese Angaben aus.

Die 3D-Darstellung verwendet Three.js r182 und dessen OrbitControls. Der Produktkern führt die Geometrie und ihre Provenienz in einem eigenen JSON-Format. Die Originaldateien der Three.js-Abhängigkeit und ihre MIT-Lizenz stehen in `vendor/`. Die Pascal-Integration bleibt austauschbar. Die ausgeführte Entscheidung für Three.js betrifft die Darstellung dieses Prototyps.

```sh
npm ci
npm test
npm run build
```

Alternativ akzeptiert `node build.mjs` einen absoluten Pfad zu einer vorhandenen esbuild-Binärdatei. Es schreibt `dist/index.html` und `dist/First-Floor-Studio.html`. Die Tests decken Sollhöhen, Möbelkonflikte, den Türschwenkbereich, Szenenvarianten, Montage, GLB- und IES-Import, widersprüchliche Maßquellen, IKEA und den OpenPlan3D-Import ab.

[Three.js r182](https://github.com/mrdoob/three.js/tree/r182)
