# 1. Einleitung

## Inhaltsverzeichnis

- [1.1 Zweck und Geltungsbereich](#11-zweck-und-geltungsbereich)
- [1.2 Zielgruppen und Rollen](#12-zielgruppen-und-rollen)
- [1.3 Abgrenzung](#13-abgrenzung)

## 1.1 Zweck und Geltungsbereich

minRPS ist ein minimalistisches Schere-Stein-Papier-Spiel der minFactory für spontane Unterhaltung und Entscheidungen zwischen zwei Personen. Diese SRS definiert den in [Issue #328](https://github.com/waylapwong/minfactory/issues/328) abgestimmten fachlichen Soll-Zustand, nicht den Nachweis einer bereits erfolgten Implementierung. Fachliche Prüffälle stehen in [Kapitel 4](04-verification.md). Der Soll-Ist-Abgleich erfolgt separat.

minRPS bietet Singleplayer gegen den Computergegner minRobo und öffentliche Multiplayer-Spiele mit zwei Spielerplätzen und Zuschauern. Beide Modi sind ohne Benutzerkonto nutzbar und benötigen eine Verbindung zum Server. Es gibt keinen Offline-Modus, keine abgeschlossenen Partien mit Gesamtsieger, keine Ranglisten und keine dauerhaften Spielerstatistiken.

Übergreifende Anforderungen gelten gemäß [minFactory](../minfactory/README.md); technische Entscheidungen sind Gegenstand der [arc42-Dokumentation](../../technical/minrps/README.md).

## 1.2 Zielgruppen und Rollen

minRPS richtet sich an Nutzer aller Plattformrollen. Im Multiplayer sind Teilnehmer entweder Spieler oder Zuschauer. Die Rollen und Berechtigungen sind in [Kapitel 3](03-specific-requirements.md#36-multiplayer-teilnahme-und-rollen) definiert.

## 1.3 Abgrenzung

Die fachlichen Produktgrenzen sind in [Kapitel 3](03-specific-requirements.md) beschrieben; Begriffe und bewusst akzeptierte Einschränkungen stehen in [Kapitel 5](05-appendices.md).
