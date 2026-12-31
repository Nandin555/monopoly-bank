# Spielbank

Eine eigenständige elektronische Bank für Brettspiele mit physischem Spielgeld. Die Website verarbeitet ausschliesslich fiktive Spielwerte, keine echten Finanztransaktionen. Kein offizielles Produkt eines Brettspielherstellers.

## Spielen

1. Spiel erstellen (2–8 Spieler, eigene Namen, Farben und Symbole).
2. Standard: 1’500 elektronisches Startguthaben je Spieler. Wenn bereits Papiergeld verteilt wurde, kann alternativ 0 gewählt werden.
3. Die elektronische Bank hat unbegrenztes Spielgeld. Standardmässig ist auch der Bargeldmodus unbegrenzt (Papiergeld am Tisch bereitstellen). Alternativ kann der tatsächliche Bargeldbestand gezählt werden. Bestehende Spiele ohne Modusangabe werden auf unbegrenzt umgestellt; der alte Bestand bleibt gespeichert.
4. Einzahlen, abheben oder elektronisch überweisen. Bei einem Einzahlungsbetrag werden passende Scheine vorgeschlagen; die physisch eingezahlten Scheine müssen exakt damit übereinstimmen. Alternativ können einzelne Werte gewählt werden.
Überweisungen können mit jedem positiven, exakt darstellbaren ganzzahligen Betrag bis zum Kontoguthaben durchgeführt werden; es gibt kein spielbedingtes Überweisungslimit. Die technische Grenze ist JavaScripts grösste exakt darstellbare Ganzzahl.
5. In „Bankkasse“ können auch direkte Zahlungen mit Papiergeld gebucht werden, ohne elektronische Kontostände zu verändern.
6. **Spielaktionen:** Spieler auswählen und Über Los (+200), Einkommenssteuer (−200), Zusatzsteuer (−100) oder Gefängnisgebühr (−50) buchen. Abgaben landen standardmässig im freien Parkplatz (Hausregel, keine klassische Pflichtregel). Standardbeträge sind pro Spiel änderbar. Wer auf dem Parkplatz landet, erhält den gesamten Topf; danach ist er leer.
7. **Karten & Gruppen:** flexibel von der Bank erhalten, an Bank/Parkplatz zahlen, Einzelzahlungen und Zahlungen an/von allen Mitspielern. Der eingegebene Gruppenbetrag gilt pro Mitspieler. Die Gesamtzahlung wird vor Bestätigung angezeigt und ganz oder gar nicht ausgeführt.
8. Im Verlauf nach Spieler filtern und die letzte noch aktive Buchung beliebig oft inklusive Bankbestand, Gruppen und Parkplatz rückgängig machen. Ein neues Spiel setzt mit der Standardeinstellung alle Konten auf 1’500 zurück; die bisherigen Namen und Farben werden zur Einrichtung übernommen. Der alte Verlauf wird erst nach Bestätigung ersetzt.
9. Direkte Papiergeldbuchungen in den Parkplatz bleiben möglich: die Scheine werden in die Bankkasse gelegt und der Wert in den Topf gebucht. Für eine Papiergeldauszahlung werden Scheine aus der Kasse verwendet. Elektronische und physische Guthaben werden getrennt geführt.

## Gemeinsame Spielerauswahl
Die Spielerkarten bleiben in allen fünf Hauptansichten sichtbar. Tippe auf eine Karte, um diesen Spieler für Bankaktionen, Grundstücke und Freies Parken zu wählen; die Auswahl bleibt beim Neuladen erhalten. Die Überweisungsfelder erlauben weiterhin eine unabhängige Empfängerauswahl. Bei einem Spielerwechsel wird ein noch nicht bestätigter Zahlungsentwurf bewusst geleert, um versehentliche Buchungen zu vermeiden. Die Bargeldkasse befindet sich unter Bank; Karten- und Gruppenzahlungen ebenfalls. Die Grundstücksliste zeigt nur das Eigentum des gewählten Spielers.

## Grundstücke

Im Reiter Grundstücke Karten mit eigenen Namen, Kaufpreis, Pfandwert, Hauspreis, Hotel-Aufpreis und Zins erfassen. Bereits gekauftes Eigentum einschliesslich Gebäuden oder Pfand wird ohne erneute Zahlung erfasst. Beim elektronischen Kauf belastet die Bank das Konto.

- Verpfänden zahlt den eingegebenen Pfandwert aus; Einlösen kostet Pfandwert plus Zins (Standard 10 %, aufgerundet). Verpfändete Grundstücke zeigen an, dass keine Miete erhoben wird.
- Häuser und Hotels können gekauft und verkauft werden. Ein Hotel ersetzt vier Häuser, der Rückbau ergibt vier Häuser. Verkauf zum halben jeweiligen Baupreis (abgerundet); auch alle Gebäude auf einmal verkaufen.
- Handel über frei wählbaren Preis transferiert Geld und Eigentum gemeinsam. Vor Handel sind Gebäude zu verkaufen und Pfand aufzulösen. Farbsatzregeln, verfügbare physische Gebäude und Miete bleiben auf dem echten Spielbrett zu kontrollieren.
- Alle Grundstücksbuchungen lassen sich im Verlauf rückgängig machen. Papiergeld bleibt getrennt von elektronischen Buchungen; bestehende Spielstände erhalten beim Update eine leere Grundstücksliste.

Alle Spieldaten und optionale eigene Fotos bleiben lokal im Browser (localStorage). Keine Synchronisierung zwischen Geräten. Es werden keine geschützten Banknotengrafiken mitgeliefert. Neutrale Wertfelder stehen standardmässig zur Verfügung; eigene Bilder können in den Einstellungen lokal hinzugefügt werden.

## Auf GitHub Pages veröffentlichen

Repository Settings → Pages → Build and deployment → Deploy from a branch → main → / (root) → Save. Nach dem Deployment ist die Projekt-URL https://nandin555.github.io/monopoly-bank/ .

## Entwickeln

Keine Laufzeit-Abhängigkeiten oder Build-Schritte.

```sh
python3 -m http.server 8765
```

Im lokalen Browser http://localhost:8765 öffnen.

## Tests

```sh
node --test tests/bank.test.cjs free-parking.test.cjs
```

Unit-Tests prüfen Stückelung, Einzahlung, Überweisung, Abhebung, fehlendes Guthaben, fehlende Scheine, Undo, direkte Bargeldbuchungen, Parkplatz, Gruppenüberweisungen, ungültige Zahlen, Migration und Spielneustart.

Optionaler Browser-Test (hierfür müssen Playwright und ein funktionsfähiger Chromium installiert sein):

```sh
npm install --no-save playwright
npx playwright install chromium
# local server must be running on port 8765
node tests/browser.cjs
```

Der Browser-Test ist für Desktop-/Tablet- und Smartphone-Ansicht angelegt. Er ist kein Test auf einem echten iPad.

## QUARTIER – digitaler Spielmodus
Die ursprüngliche elektronische Bank bleibt unter `./` erreichbar; der neue eigenständige Stadtspielmodus liegt unter `./city/`. Er ist für 2–6 Personen an demselben Gerät ausgelegt. Alle Werte sind fiktive Spielwährung. Das Brett, die Grundstücke, Mietwerte, Figuren und Karten sind eine eigene Stadtedition und keine offizielle Monopoly-Ausgabe.

- 40 Felder, 28 Objekte, 32 Karten, animierte Würfel und Figuren
- Kauf, automatische Mieten, Versteigerung, Handel, Gebäude mit begrenztem Bestand, Hypotheken, Kontrolle, Parktopf und Insolvenz
- Getrennte Spielstände: Die Bank verwendet weiterhin `spielbank.v1`; QUARTIER verwendet `quartier.digital.v1`. Beim Wechsel zwischen den Modi wird nichts konvertiert oder gelöscht.
- Spielmotor ohne DOM-Abhängigkeit in `city/engine.js`, eigene Daten in `city/data.js`.
- Lokaler Spielstand wird vor einer Animation gespeichert; Service Worker ermöglicht Offline-Nutzung nach erfolgreichem erstem Laden.
- Startguthaben standardmässig 1’500, digitale Bank unbegrenzt. Hausregeln und Beträge sind vor Spielbeginn einstellbar.
- Regeln über «Regeln» im Spielmenü; insbesondere unterscheiden sich die Mietstaffeln und Sonderkarten von klassischen kommerziellen Brettspielen.

Tests: `node --test tests/bank.test.cjs free-parking.test.cjs tests/city.test.cjs`. Browser-Tests: HTTP-Server auf Port 8765 starten; mit installiertem Playwright und Chromium `node tests/browser.cjs && node tests/city-browser.cjs` ausführen.

### QUARTIER 2.0 – Grafik und Animation

Der digitale Modus unter `city/` behält den Spielmotor, die 40 Feld-IDs und das Speicherformat `quartier.digital.v1`. Neue, lokale UI-Einstellungen unter `quartier.ui.v2` steuern Theme, Tempo, Effekte und Audio. SVG-Grafiken, statische und dynamische Brett-Ebenen, CSS-3D-Würfel und ein rein visuelles Animationsmodul arbeiten mit dem bereits gespeicherten Ergebnis; sie führen keine Spieltransaktionen aus.

Entwicklungstests: `node --test tests/bank.test.cjs free-parking.test.cjs tests/city.test.cjs tests/city-graphics.test.cjs`. Die GitHub-Actions-Browserprüfung führt die bestehenden Browser-Szenarien und die neuen Grafikprüfungen (36 sichtbare Würfelorientierungen, acht Bildschirmgrössen, Touch, Animation und Reload) aus. Screenshots werden als CI-Artefakt gespeichert. Die getesteten Browser-Viewports ersetzen keinen Test auf physischen iOS-Geräten.

## Zürich Online (v3)

The local bank and digital game retain their existing storage keys, field IDs and economic rules. The Zürich edition uses original isometric vector miniatures, twelve downloadable GLB models with rendered WebP cards, and adds six animal pieces while retaining the eight original IDs. The four transit assets are Tram Zürich, Polybahn, Seilbahn Rigiblick and Stadtbus Zürich. Refer to `city/art/REFERENCES.md` for architectural references and limitations.

Online rooms use a separate Supabase Edge Function and service-only tables. Guest identity is a random 256-bit local session secret; only its SHA-256 hash is stored in the room. The room code is an invitation, not an identity. Each state-changing request is checked against a room revision. A single conditional PostgreSQL update commits the complete game, offer and action receipts together. Clients automatically fetch authenticated snapshots every 1.6 seconds; animations are locally reproduced from the authoritative state. This is automatic polling, not a WebSocket-based Realtime subscription. Local and online state are distinct; online requires internet.

**Deployment:** apply the isolated SQL migration in `supabase/migrations/` and deploy `supabase/functions/quartier-online/` with JWT gateway verification disabled (the function validates its own guest session on every authenticated room operation). The server-only service-role secret is provided by Supabase; it is not in the frontend. Keep copied shared rules synchronized with browser files; the test suite checks this. The frontend is configured for the connected QUARTIER backend. Inactive rooms cannot be resumed after 30 days; automatic physical deletion and cross-device session recovery are not yet implemented.

Tests: run `node --test tests/bank.test.cjs free-parking.test.cjs tests/city.test.cjs tests/city-graphics.test.cjs tests/city-online.test.cjs`. For a live smoke run, set `QUARTIER_TEST_URL` to the staging Edge Function endpoint and run `node tests/city-online-live.cjs` (creates a test room). Existing browser tests use Playwright.


## QUARTIER 3D (v5)

The original browser engine and online protocol are unchanged. A lightweight WebGL scene displays the twelve original GLB landmark and vehicle models, real geometry for player pieces and buildings, lighting and contact shadows, on a tilted interactive SVG tabletop. The field coordinates remain shared with the original accessible board. The **3D/2D** button remembers the view preference; unsupported or failed WebGL/model loading falls back to the existing board. No external graphics CDN or new server is required. Offline caching includes the model files. The renderer is intentionally a stylised tabletop, not a photogrammetric simulation of Zürich.

Tests: `node --test tests/city-3d.test.cjs`; `node tests/city-3d-browser.cjs` with the development HTTP server at port 8765 and Playwright Chromium.

## QUARTIER 6 – interaktiver Spieltisch

Die bestehende Zürich Edition erhält eine frei dreh- und neigbare orthografische Kamera. Die gleiche mathematische Transformation wird sowohl für die WebGL-Geometrie als auch für die weiterhin antippbaren SVG-Felder verwendet. Auf dem Spielbrett lässt sich bei Übersicht drehen, beim Zoomen verschieben; zwei Finger zoomen, Ctrl-/Cmd-Mausrad zoomt am Mauspunkt. Die Kamera-Schaltflächen sind auch per Tastatur erreichbar. **Gesamt** setzt die Ansicht zurück. Die optional aktivierbare Kameraführung folgt wichtigen Bewegungen und respektiert reduzierte Animationen.

Die zwölf bereits vorhandenen, stilisierten Zürich-GLB-Modelle werden im überarbeiteten Stadtmodell und in separaten drehbaren Besitzkarten-Vorschauen genutzt. Neue Strassen, Ufer, Brücken, Häuser, Bäume und Spielstein-Details sind eigenständige prozedurale Geometrie. Grafikqualität regelt die Renderauflösung; Tag und Abend sind Beleuchtungsvarianten, nicht Spielregeln. Ohne WebGL bleibt die zugängliche zweidimensionale Ansicht verfügbar. Keine Fotogrammetrie oder vollständige 3D-Engine, keine Änderungen an Grundstücks-IDs, Preisen, Regeln oder Backend-Protokoll.

Das HUD zeigt in der mobilen Ansicht alle Spieler ohne Überlagerung mit dem Parktopf. Die Handelsübersicht fasst die ausgewählten Güter live zusammen; Transaktionseffekte zeigen Zahlungsausgang und -eingang. In einer unterbrochenen Online-Verbindung sind neue Aktionen bis zum nächsten erfolgreichen Serverabgleich gesperrt. Die bisherige Gastidentität und der Spielplatz bleiben erhalten. Animationen verändern keine Spielbeträge.

Tests: `node --test tests/city-3d.test.cjs` (Kamera-Mathematik, invertierbare Projektion, Modell- und Gebäuderegeln). `node tests/city-3d-browser.cjs` bei laufendem lokalen HTTP-Server auf Port 8765; echte WebGL-Software-Rendering-Tests in Chromium, zusätzlich die bestehenden Bank/City/Online-Browser-Regressionstests.

## QUARTIER – vereinfachtes 3D-Brett (v7)

Nur das Spielbrett und die animierten Würfel sind räumlich. Die Holzseiten des
Bretts werden aus dreidimensionalen Eckkoordinaten auf die SVG-Ansicht projiziert,
während alle Figuren, Häuser, Hotels, Zürcher Illustrationen und Besitzkarten
zweidimensional bleiben. Drehen, Neigen, Zoomen und die flache Brettansicht
bleiben verfügbar. Keine WebGL-Pflicht, keine GLB-Downloads beim Spielen.
Die früheren Modelle bleiben als Archiv im Repository, werden aber nicht
mehr durch das Spiel geladen. Spielregeln, lokale Speicherstände, Bank und
Online-Protokoll bleiben unverändert. Der Browser-Test prüft auch Geräte ohne
WebGL sowie die sichtbaren 2D-Marken und die getrennten CSS-3D-Würfel.

## QUARTIER 8 – Original 3D-Spielfiguren

Alle 14 vorhandenen Figuren (acht ursprüngliche Symbole und sechs Tiere)
haben jetzt eigenständige, echte 3D-Dreiecksnetze mit modellierten Formen,
farbigen Sockeln, Beleuchtung, Normalen und Tiefenberechnung.
`city/ui/token-models.js` definiert die Geometrie; `token-renderer.js`
projiziert sie bei Kameraänderungen mit einem Software-Z-Puffer und
zwischenspeichert die kleinen Renderings. Figurenporträts verwenden dieselben
Modelle. Kein externer Grafikdienst oder WebGL erforderlich; eine flache
Vektor-Ersatzfigur bleibt bei fehlendem Canvas-2D verfügbar. Die übrige
v7-Darstellung (3D-Brett und Würfel, 2D-Stadt, Häuser, Karten und UI) und
sämtliche Spielregeln, IDs, Datenbank- und Speicherformate bleiben unverändert.

Die Kamera dreht auch die Miniaturen; ihre Projektion bleibt am tatsächlichen
Spielstein verankert. Neue Ansichten werden bei Bedarf gestaffelt, nicht in
einer dauerhaft laufenden Render-Schleife erzeugt. Tests:
`node --test tests/city-token-models.test.cjs`, ergänzt durch die
Chromium-/WebKit-Browserprüfungen bei normalen und sechs überlagerten Spielern.
