# Spielbank

Eine eigenständige elektronische Bank für Brettspiele mit physischem Spielgeld. Die Website verarbeitet ausschliesslich fiktive Spielwerte, keine echten Finanztransaktionen. Kein offizielles Produkt eines Brettspielherstellers.

## Spielen

1. Spiel erstellen (2–8 Spieler, eigene Namen, Farben und Symbole).
2. Elektronisches Startguthaben wählen. Wenn bereits Papiergeld verteilt wurde, ist 0 die sinnvolle Einstellung.
3. Die tatsächlich vorhandenen Banknoten der Bank zählen und eingeben.
4. Einzahlen, abheben oder elektronisch überweisen. Bei einem Einzahlungsbetrag werden passende Scheine vorgeschlagen; die physisch eingezahlten Scheine müssen exakt damit übereinstimmen. Alternativ können einzelne Werte gewählt werden.
5. In „Bankkasse“ können auch direkte Zahlungen mit Papiergeld gebucht werden, ohne elektronische Kontostände zu verändern.
6. Im Verlauf kann jeweils die letzte noch aktive Buchung inklusive Bankbestand rückgängig gemacht werden.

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
node --test tests/bank.test.cjs
```

Unit-Tests prüfen Stückelung, Einzahlung, Überweisung, Abhebung, fehlendes Guthaben, fehlende Scheine, Undo und direkte Bargeldbuchungen.

Optionaler Browser-Test (hierfür müssen Playwright und ein funktionsfähiger Chromium installiert sein):

```sh
npm install --no-save playwright
npx playwright install chromium
# local server must be running on port 8765
node tests/browser.cjs
```

Der Browser-Test ist für Desktop-/Tablet- und Smartphone-Ansicht angelegt. Er ist kein Test auf einem echten iPad.
