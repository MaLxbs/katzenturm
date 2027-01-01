# Katzenturm, Katzapult, Minigolf und Mäusealarm

Vier Browserspiele mit Avi, Kaya und Maja: https://malxbs.github.io/katzenturm/

- `spiel.js` Regeln, Ablauf, Zeichnen, Oberfläche; `kulisse.js` gemalte Umgebung; `ton.js` Geräusche; `gaeste.js` Himmelsgäste, Lichter, Feuerwerk
- `bestenliste.js` gemeinsame Bestenliste (Firebase); `laden.js` Katzensticks je Name und der Katzenladen; `tracht.js` alle Kleidungsstücke
- `joker.js` Joker, Zeitlupe, Erklärkarte; `station.js` Fragen, Minispiele, Boosts und das Sabotage-Rad; `fragen.js` Fragenliste; `memes.js` Memes
- `stimme.js` spielt die Aufnahmen aus `stimmen/` ab und bewegt den Mund nach `stimmen/lippen.js`; `musik.js` spielt das Lied aus `musik/`
- `katapult.js` das zweite Spiel; `flugspiele.js` und `flugfragen.js` dessen Minispiele und Fragen; `welten.js` Kulissen; `album.js` Fundstücke; `regeln.js` Regelkarten
- `golf.js` Minigolf: Ablauf, Zeichnen, Steuerung, Karten; `golfkern.js` nur die Physik; `bahnen.js` alle Bahnen; `loesungen.js` Schläge für den Schattenball; `golfzeug.js` Schläger und Bälle
- `alarm.js` Mäusealarm (Tower Defense, Testversion): Ablauf und Oberfläche; `alarmkern.js` nur das Rechnen; `alarmbild.js` Figuren und Karte; `meinung.js` freiwilliges Feedback, nachzulesen unter der Adresse mit `#feedback`
- `test/` Probefassung mit eigenen Spielständen
- `online.js` Wer ist gerade da und was spielt er: Meldung alle 40 Sekunden unter `rekorde/z1-<schluessel>`, kein Umbau der Datenbankregeln nötig
- `pupse.js` spielt die Aufnahmen aus `pupse/` (alle CC0, siehe `pupse/QUELLEN.md`)
- `firebase-regeln.json` gehört in Firebase unter Realtime Database, Regeln
- Beim Ändern der Skripte die Nummer hinter `?v=` in `index.html` erhöhen, damit Handys die neue Fassung laden (die Startseite prüft das selbst)

Die Stimmen sind künstlich erzeugt (Supertonic 3, MIT-Lizenz), auch der Gesang. Die Lieder sind selbst komponiert.
