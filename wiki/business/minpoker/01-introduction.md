# 1. Einleitung

## Inhaltsverzeichnis

- [1.1 Ziel und Geltungsbereich](#11-ziel-und-geltungsbereich)
- [1.2 Zielgruppen](#12-zielgruppen)
- [1.3 Rollen](#13-rollen)
- [1.4 Abgrenzung](#14-abgrenzung)

## 1.1 Ziel und Geltungsbereich

minPoker ist ein öffentliches Multiplayer-Pokerspiel für Freunde und Fremde. Es bietet einen einfachen Einstieg in authentisches No Limit Texas Hold’em in Form eines Single-Table-Sit-and-Go für zwei bis sechs menschliche Spieler. Zuschauer können Partien verfolgen. Gespielt wird ausschließlich mit virtuellen, turnierbezogenen Chips ohne Geldwert.

Die Spezifikation beschreibt den abgestimmten Soll-Zustand. Sie trifft keine Aussage über den vollständigen Lieferumfang einer einzelnen Version oder den aktuellen Implementierungsstand. Sie ist Grundlage für die weitere technische Konzeption, Verifikation und Release-Planung. Zur fachlichen Ausarbeitung siehe [Kapitel 2](02-references.md).

## 1.2 Zielgruppen

minPoker richtet sich an Freunde und Fremde, die Poker spielen oder Partien beobachten möchten.

## 1.3 Rollen

- User und Admins: können Partien erstellen sowie als Spieler oder Zuschauer teilnehmen.
- Guests: können öffentliche Partien finden und als Spieler oder Zuschauer teilnehmen, auch ohne Account.
- Ersteller: verwaltet seine Partien unabhängig von seiner eigenen Teilnahme.
- Spieler: belegt einen Sitzplatz und nimmt am Turnier teil.
- Zuschauer: verfolgt öffentliche Spielinformationen ohne aktive Pokeraktionen.

Die Erstellerrolle ist unabhängig von der Spieler- oder Zuschauerrolle. Ein ausgeschiedener Spieler kann Zuschauer sein.

## 1.4 Abgrenzung

Nicht Bestandteil des Zielprodukts sind Cash Games, weitere Pokervarianten, private Partien, Linkerneuerung, mehrere Tische pro Turnier, Computergegner, Echtgeld, partieübergreifendes Chipguthaben, Rebuys, Antes, individuelle Turniereinstellungen, Handhistorie, partieübergreifende Statistiken, öffentliche Ranglisten, Chat, Karten- und Chipanimationen sowie Soundeffekte.

Übergreifende Plattformanforderungen und Gestaltungsvorgaben werden nicht dupliziert; siehe [Referenzen](02-references.md).

Die verbindlichen Anforderungen stehen in [Kapitel 3](03-specific-requirements.md), die Prüfgrundlage in [Kapitel 4](04-verification.md). Gestaltung und technische Realisierung sind Gegenstand von minDesign beziehungsweise arc42.
