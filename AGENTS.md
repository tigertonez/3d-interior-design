# First Floor Studio

- Dieses Projekt enthält den lokalen 2D-/3D-Editor für die Schöneberger Dachgeschosswohnung im 5. OG. Die README erklärt Start, Projektstand und Referenzablage.
- Die Vorschau startet mit `npm run dev` unter http://127.0.0.1:4173/. Nutze einen laufenden Server dieses Ordners. `npm run build` aktualisiert `dist/index.html`, worauf der offene Tab automatisch neu lädt. Führe nach Änderungen `npm test` und `npm run build` aus.
- Bearbeite den Quellcode unter `src/`. Die Wohnungsgeometrie und vorläufigen Maße stehen in `src/schoeneberg.mjs`, der Renderer in `src/view.mjs`, der Sonnenstand in `src/sunlight.mjs` und der Kleinanzeigen-Import in `src/listing.mjs`.
- Lies bei Geometrieänderungen `references/README.md` und die zur Aufgabe passenden Referenzen. Nutze aktuelle Referenzmessungen als Maßquelle und kennzeichne Schätzwerte als vorläufig. Halte Geometrie, Öffnungen und bewegliche Objekte unabhängig editierbar.
- Endnutzeränderungen liegen im Browser oder als Studio-JSON-Export. Bewahre die Import-Kompatibilität mit vorhandenen Einrichtungsvarianten. Behandle Aufnahmen, Scans und Projektstände als private lokale Referenzen.
