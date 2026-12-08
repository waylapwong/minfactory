# 1. Einleitung

## Inhaltsverzeichnis

- [1.1 Zweck und Geltungsbereich](#11-zweck-und-geltungsbereich)
- [1.2 Begriffe](#12-begriffe)

## 1.1 Zweck und Geltungsbereich

minRPS ist ein minimalistisches Schere-Stein-Papier-Spiel der minFactory für spontane Unterhaltung und Entscheidungen zwischen zwei Personen. Diese SRS definiert den in [Issue #328](https://github.com/waylapwong/minfactory/issues/328) abgestimmten fachlichen Soll-Zustand, nicht den Nachweis einer bereits erfolgten Implementierung. Abweichungen und noch ausstehende Nachweise sind in [Kapitel 4](04-verification.md) aufgeführt.

minRPS bietet Singleplayer gegen den Computergegner minRobo und öffentliche Multiplayer-Spiele mit zwei Spielerplätzen und Zuschauern. Beide Modi sind ohne Benutzerkonto nutzbar und benötigen eine Verbindung zum Server. Es gibt keinen Offline-Modus, keine abgeschlossenen Partien mit Gesamtsieger, keine Ranglisten und keine dauerhaften Spielerstatistiken.

Übergreifende Anforderungen gelten gemäß [minFactory](../minfactory/README.md); technische Entscheidungen sind Gegenstand der [arc42-Dokumentation](../../technical/minrps/README.md).

## 1.2 Begriffe

| Begriff           | Bedeutung                                                                                                                   |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Nutzer            | Person, die minRPS verwendet.                                                                                               |
| Multiplayer-Spiel | Öffentlich zugängliches, benanntes Spiel mit eigener dauerhafter Identität und zwei Spielerplätzen.                         |
| Teilnehmer        | Eigenständige Teilnahme an einem Multiplayer-Spiel, insbesondere pro Browser-Tab.                                           |
| Spieler           | Teilnehmer, der einen der beiden Spielerplätze belegt; im Singleplayer die menschliche oder computergesteuerte Spielpartei. |
| Zuschauer         | Teilnehmer ohne Spielerplatz.                                                                                               |
| Begegnung         | Zeitraum, in dem dieselben zwei Teilnehmer die beiden Spielerplätze belegen; im Singleplayer die aktuelle Spielansicht.     |
| Runde             | Ein Durchlauf von Gestenauswahl bis Ergebnisermittlung oder Abbruch.                                                        |
| Vollständig leer  | Kein Spielerplatz belegt und kein Zuschauer anwesend.                                                                       |
