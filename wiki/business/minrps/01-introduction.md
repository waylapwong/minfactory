# 1. Einleitung

## Inhaltsverzeichnis

- [1.1 Ziel und Geltungsbereich](#11-ziel-und-geltungsbereich)
- [1.2 Zielgruppen](#12-zielgruppen)
- [1.3 Rollen](#13-rollen)
- [1.4 Abgrenzung](#14-abgrenzung)

## 1.1 Ziel und Geltungsbereich

minRPS ist ein minimalistisches Schere-Stein-Papier-Spiel der minFactory für spontane Unterhaltung und Entscheidungen zwischen zwei Personen. Die Spezifikation beschreibt den abgestimmten Soll-Zustand. Sie trifft keine Aussage über den vollständigen Lieferumfang einer einzelnen Version oder den aktuellen Implementierungsstand. Zur fachlichen Ausarbeitung siehe [Kapitel 2](02-references.md).

minRPS bietet Singleplayer gegen den Computergegner minRobo und öffentliche Multiplayer-Spiele mit zwei Spielerplätzen und Zuschauern. Beide Modi sind ohne Benutzerkonto nutzbar und benötigen eine Verbindung zum Server. Es gibt keinen Offline-Modus, keine abgeschlossenen Partien mit Gesamtsieger, keine Ranglisten und keine dauerhaften Spielerstatistiken.

Übergreifende Anforderungen gelten gemäß [minFactory](../minfactory/README.md); technische Entscheidungen sind Gegenstand der [arc42-Dokumentation](../../technical/minrps/README.md).

## 1.2 Zielgruppen

minRPS richtet sich an Nutzer aller Plattformrollen.

## 1.3 Rollen

Im Multiplayer sind Teilnehmer entweder Spieler oder Zuschauer. Die Rollen und Berechtigungen sind in [Kapitel 3](03-specific-requirements.md#36-multiplayer-teilnahme-und-rollen) definiert.

## 1.4 Abgrenzung

Die verbindlichen Anforderungen stehen in [Kapitel 3](03-specific-requirements.md), die Prüfgrundlage in [Kapitel 4](04-verification.md). Gestaltung und technische Realisierung sind Gegenstand von minDesign beziehungsweise arc42. Begriffe und bewusst akzeptierte Einschränkungen stehen in [Kapitel 5](05-appendices.md).
