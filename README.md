# Schildi's

Ein Tower-Defense-Spiel unter Wasser: Schildkröten verteidigen das Riff gegen mehrschichtige Quallen und Quallenschiffe.

## Spielen

Einfach `index.html` über einen lokalen Webserver öffnen, zum Beispiel:

```bash
python3 -m http.server 8765
```

Dann im Browser `http://localhost:8765` aufrufen.

Auf dem Handy läuft es im Browser, am besten im Querformat: Tippe eine Schildkröte im Shop an, tippe auf die Karte für die Vorschau und tippe nochmal (oder auf ✓) zum Platzieren.

## Inhalt

- 18 Schildkröten mit je drei Upgrade-Pfaden à vier Stufen, darunter Heli, Floß und Flieger
- 10 Karten in vier Schwierigkeitsstufen, teils mit Wasserflächen
- Spielmodi: Standard, Apokalypse, Ebbe, Halbe Perlen, Gegenströmung, Nur Primär
- Extras (Stachelstraße, Klebefalle, Kugelfisch-Bombe, Schiffsmine, Eiswelle, Perlenregen, Schildkrötensturm)
- Schildi-Stadt in Iso-3D: Panzerhalle und 12 Gebäude mit je 5 Stufen, gebaut mit Korallen, für dauerhafte Boni
- Schildi-Akademie: Skills pro Schildkröte und eine goldene Meisterstufe 5 in jedem Upgrade-Pfad
- Rang mit Freischaltungen, Medaillen, 17 Erfolge und eine tägliche Herausforderung

## Bedienung

- Hauptmenü als Insel: Akademie-Hütte, Stadttor, Statue (Spielen) und Schatzkiste (Tagesaufgabe) sind antippbar
- Gatling: Zielmodus „Fixiert“ über den Knopf „🎯 Richtung“, oder „Maus/Finger“

## Aufbau

- `index.html`: Oberfläche und Stile
- `js/data.js`: Quallen, Schildkröten, Upgrades, Karten, Runden
- `js/render.js`: Zeichnen von Karten, Quallen, Schildkröten, Geschossen und Effekten
- `js/game.js`: Spiellogik
- `js/extras.js`: Modi, Extras, Profil, Erfolge, Freischaltungen, Stadt-Gebäude, Skills, Meisterstufe
- `js/city.js`: Stadtansicht und Akademie
- `js/hub.js`: Hauptmenü-Szene
- `js/ui.js`: Menüs, Shop, Eingabe und Hauptschleife

Reines HTML5-Canvas und JavaScript, ohne Build-Schritt und ohne Abhängigkeiten.
