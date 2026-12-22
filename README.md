# Autobattler – Römer gegen Gallier

Ein rundenbasierter Autobattler im 8-Bit-Pixel-Art-Look, der direkt im Browser läuft. Die Schlacht findet um 40 v. Chr. statt: Du kommandierst die Römer, der Computer die Gallier.

## Projektstatus

Dieses Repository enthält zunächst die Projektbeschreibung und das Spielkonzept. Die spielbare MVP-Version wird auf einem separaten Branch entwickelt und per Pull Request geliefert.

## MVP-Umfang

- 8×8-Schlachtfeld mit Aufstellungszonen für beide Fraktionen
- Römer als Spielerfraktion und Gallier als computergesteuerter Gegner
- Leichte Infanterie, schwere Infanterie, Bogenschützen und Kavallerie
- Runden mit Planungsphase und automatisierter Kampfauswertung
- 10-Karten-Deck mit 6 Karten auf der Hand
- Einheiten-Upgrades und Flankenbefehle
- Sieg durch Vernichtung der gegnerischen Armee oder Erreichen der gegnerischen Grundlinie
- Eigenständige Pixelgrafik ohne externe Assets oder Abhängigkeiten

## Geplanter Spielstart

Die MVP-Version wird ohne Build-Schritt aus reinem HTML, CSS und JavaScript bestehen. Nach ihrer Bereitstellung genügt es, `index.html` in einem modernen Browser zu öffnen. Alternativ kann im Projektverzeichnis ein lokaler Server gestartet werden:

```sh
python3 -m http.server 8000
```

## Dokumentation

Die grundlegenden Regeln und die technische Ausrichtung stehen im [Game Design Document](docs/GAME_DESIGN.md).
