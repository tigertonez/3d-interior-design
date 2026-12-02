# First Floor Studio

Eine lokale 2D-/3D-App für die Schöneberger Dachgeschosswohnung im 5. OG. Modellmaße, Dachprofil, Fensterlagen und Türanschläge sind vorläufig. Die synthetische Geometrie bleibt als Testfixture erhalten.

## Auf dem Mac einrichten

1. Entpacke den Projektordner und öffne `Lokal_installieren.command`. Das Skript kopiert den Ordner nach `~/Projects/First-Floor-Studio` und öffnet ihn im Finder. Ein vorhandener Zielordner wird dabei respektiert.
2. Öffne im Zielordner `Vorschau_starten.command`. Der Browser öffnet die App unter [127.0.0.1:4173](http://127.0.0.1:4173/). Node.js muss installiert sein. Falls noch die Vorschau der alten Kopie läuft, beende sie mit Ctrl+C und starte die Vorschau aus dem neuen Ordner.
3. Lege in Codex über **Projects → + → Local** ein Projekt namens **First Floor Studio** an und füge den Zielordner als Quellordner hinzu. Starte weitere Chats im Projekt. Die Datei `AGENTS.md` gibt ihnen den Einstieg in Code, Vorschau und Referenzen.

Lege Fotos, LiDAR-Dateien, Aufmaße und Recherche in [`references/`](references/README.md) ab. Nenne in einem neuen Chat bei Bedarf den Dateinamen. Sichere deine Möbelvarianten und Geometrie über **Projekt → Projekt exportieren** als Studio-JSON in `references/projektstaende/`. Die Vorschau lädt deinen Browserstand für dieselbe Adresse automatisch. Der JSON-Export erlaubt auch die Wiederherstellung in einem anderen Browser.

## Lokale Vorschau

Starte im Projektordner `npm run dev`. Der Tab unter http://127.0.0.1:4173/ lädt neu, wenn der Build `dist/index.html` aktualisiert. Die Vorschau hört nur auf diesem Gerät. Einen Browserstand aus einer separat geöffneten HTML-Datei kannst du als Studio-JSON exportieren und in der Vorschau importieren.

Im Modus **Bearbeiten** sind Wand- und Balkonecken sowie Öffnungen im Grundriss direkt ziehbar. Möbel und Bauteile lassen sich auch in 3D bewegen. Ausgewählte Teile drehen sich mit **−90°**, **+90°**, **Wenden** oder den Tasten **Q** und **E** für 15°-Schritte.

## Direkt öffnen

Öffne `dist/index.html` in Chrome oder einem anderen aktuellen Browser. Das gebündelte HTML enthält alle für den Editor benötigten Dateien. Es braucht weder eine Installation noch einen Account. Falls WebGL 2 fehlt, öffnet sich der Grundriss. Der Speicher des Browsers hält die jeweils letzte Fassung. Der JSON-Export macht die Fassung unabhängig von Browser und Dateipfad.

Mit **Rundflug** startet in der 3D-Ansicht ein kompletter Kameraschwenk um das Modell. Manuelle Kamerabewegungen stoppen ihn. Unter **Raumdaten** bearbeitest du Wandpunkte, Öffnungen, die Schlafzimmerschräge, Dachfenster und Bauteile.

### Rundgang und Wandmarkierungen

**Rundgang** zeigt die aktive Einrichtungsvariante aus der Innenperspektive. **WASD** bewegt die Kamera. Mit den **Pfeiltasten** oder durch Ziehen mit der Maus schaust du dich um. Die Kamera kann durch modellierte freie Türöffnungen gehen und respektiert Wände, Möbelkörper und die Dachschrägen. Die virtuelle Brennweite reicht von 8 bis 48 mm und startet bei 12 mm. **Tag**, **Abend** und **Nacht** verwenden den gewählten Tag aus den Lichteinstellungen. **PNG** speichert den aktuellen Ausschnitt mit bis zu 2.400 Pixeln an der längeren Bildkante.

Der Rundgang nutzt feinere Materialien und eine angenäherte Umgebung für Reflexionen. Raumoberflächen und ungemessene Bauteile sind vorläufig.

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

**Licht** enthält Tag, Abend und Nacht, den Datum- und Zeitregler und die Schalter für die Leuchten der aktiven Variante. Pro Platzierung kannst du Licht schalten und bei dimmbaren Leuchten die Helligkeit verändern. Im Modell-Editor stehen Lichtstrom, Farbtemperatur, Kegel, Richtung, Quellposition und Schatten zur Verfügung. Lichtwerte ohne Produktdaten sind geschätzt. Ein IES-Profil vom Typ C mit `TILT=NONE` kann die Verteilung innerhalb des eingestellten Kegels vorgeben. Die Vorschau nutzt direktes Kunstlicht, qualitative Umgebungshelligkeit und bis zu vier Leuchtenschatten gleichzeitig. **24 h abspielen** zeigt einen Berliner Kalendertag in rund 24 Sekunden. Der Kamerarundflug lässt sich separat starten. Die Sonnenrichtung folgt den [NOAA-Gleichungen](https://gml.noaa.gov/grad/solcalc/solareqns.PDF). Die Vorschau startet mit ungefähren Koordinaten für Schöneberg. Standort und geschätzter Fassadenazimut können lokal angepasst werden. Zeitfenster für direkte Sonne an den Drehspots berücksichtigen modellierte Wände, Verglasungen und Dachflächen. Für Helligkeit in Lux und Schatten von Nachbargebäuden, Bäumen oder Dachüberständen fehlen Aufmaß und Materialdaten.

Die Bewölkung kann offline eingestellt werden. **Wetterdaten laden** fragt stündliche Bewölkung und Außenstrahlung für den gewählten Tag bei [Open-Meteo](https://open-meteo.com/en/docs) ab. Dazu werden das Datum und auf zwei Nachkommastellen gerundete Koordinaten übertragen. Die [DWD-Klimawerte](https://www.dwd.de/DWD/klima/beratung/ak/ak_103840_rw.pdf) für Berlin-Tempelhof sind als Vergleich im Wetterbereich hinterlegt.

### Kleinanzeigen und Raumfokus

**Kleinanzeigen** in der Möbelbibliothek übernimmt einen einzelnen Anzeigenlink als Quelle. Kopiere die Beschreibung in das Formular und wähle **Maße lesen**. Eindeutig zugeordnete Maße und ein eindeutiger Preis werden übernommen. Fehlende oder widersprüchliche Angaben kannst du ergänzen oder die Anzeige erst mal **merken**. Der **Möbeltyp** wird aus Titel und Beschreibung vorgeschlagen und lässt sich manuell wählen. Mit drei geprüften Maßen speichert **Speichern & platzieren** ein vereinfachtes 3D-Modell des gewählten Typs und sucht einen passenden Platz. Bei mehrdeutigen Angaben steht die Maßbox zur Verfügung. Wenn du unten in der Raumansicht einen Raum gewählt hast, sucht die App dort. Der Import arbeitet lokal mit manuell bereitgestelltem Text.

Wähle **Bad** im Raumfokus, um Wanne, WC und die geschätzte Platzierung des Waschbeckens näher zu sehen. **Raumdaten** enthält die separate Badschräge und das Dachfenster. **Bearbeiten** schaltet das Verschieben der Sanitärobjekte ein.

Ein Testablauf für Bibliothek und Varianten:

1. Wähle **Variante A**.
2. Öffne **Möbel hinzufügen**, füge den unten verlinkten IKEA-Produktlink ein und klicke **Link prüfen**. Der hinterlegte Datensatz liefert 1.200 × 635 × 920 mm mit Quellenbeleg.
3. Wähle **Hinzufügen** und **Im Raum platzieren**. Ziehe die Werkbank im Grundriss oder in der 3D-Ansicht. Positionsfelder erlauben millimetergenaue Eingaben.
4. Stelle die Werkbank an den niedrigen Kniestock im Schlafzimmer, um eine Dachkollision auszulösen. **Freie Position suchen** berechnet einen Vorschlag. **Anwenden** ändert die Platzierung.
5. Prüfe **Raumdaten**, **Vergleichen**, **Rückgängig** und **Projekt → Projekt exportieren**. Der Export enthält die Testwohnung, Varianten, Maße und ihre Belege.

[RIMFORSA Werkbank · IKEA Deutschland · 903.992.84](https://www.ikea.com/de/de/p/rimforsa-werkbank-edelstahl-bambus-90399284/)

## Was die erste Version abdeckt

- Synchroner 2D-Grundriss und orbitfähige 3D-Ansicht. Editierbare Wandpunkte, Wandstärke, Balkonpolygon, Tür-/Fenstermaße und Schwenkseite. Eine geneigte Deckenebene lässt sich in zwei Richtungen neigen. Die Flächenanzeige misst entlang der Wandachsen.
- Möbelbibliothek mit Fotos, Maßquellen pro Feld, erkennbaren Konflikten im Datenblatt und parametrischen, metrisch skalierten Platzhaltern. Andere URLs können gelesen werden, wenn die Seite Browserzugriff erlaubt. Bei blockierten Seiten funktionieren eingefügter Text und manuelle Maße. Fotos werden auf diesem Gerät verkleinert und im Projekt gespeichert.
- Rechnerische Checks gegen Dachfläche, Umriss, Wand, andere abgestellte Möbel und 90°-Drehflügel. Die Modellannahmen stehen in der Registerkarte **Prüfung**. Jede durch Anpassen, Platzieren oder Importieren gemachte Änderung kann in der laufenden Sitzung rückgängig gemacht werden.
- Der Studio-JSON-Import stellt eigene Exporte wieder her. Der OpenPlan3D-JSON-Adapter übernimmt die Raumkonturen, geraden Wände, Türen und Fenster einer Ebene. Er erzeugt eine markierte, 2,50 m hohe Ersatzdecke, bis die fertige Dachunterkante gemessen ist. Die Benchmarkdatei zum Ausprobieren liegt unter `tests/openplan3d-attic.json`.

Die Wohnung in Schöneberg steht als Aufmaß noch aus. Automatische Erfassung aus RoomPlan und LiDAR, freie Raumneuanlage im Editor, automatische Foto-Identifikation, allgemeine Websuche, Image-to-3D und detailgetreue Dachflächen und quellenbasierte Einrichtungsberatung sind weitere Ausbauschritte. Der Vorschlag sucht in einem 24 × 24 m großen Ausschnitt um die aktuelle Position mit 200 mm Schrittweite. Die 3D-Deko der Testszene ist illustrativ.

## Entwicklung und Prüfung

Die 3D-Darstellung verwendet Three.js r182 und dessen OrbitControls. Der Produktkern führt die Geometrie und ihre Provenienz in einem eigenen JSON-Format. Die Originaldateien der Three.js-Abhängigkeit und ihre MIT-Lizenz stehen in `vendor/`. Die Pascal-Integration bleibt austauschbar. Die ausgeführte Entscheidung für Three.js betrifft die Darstellung dieses Prototyps.

```sh
npm ci
npm test
npm run build
```

Alternativ akzeptiert `node build.mjs` einen absoluten Pfad zu einer vorhandenen esbuild-Binärdatei. Es schreibt `dist/index.html`. Die Tests decken Sollhöhen, Möbelkonflikte, den Türschwenkbereich, Szenenvarianten, Montage, GLB- und IES-Import, widersprüchliche Maßquellen, IKEA und den OpenPlan3D-Import ab.

[Three.js r182](https://github.com/mrdoob/three.js/tree/r182)
