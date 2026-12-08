# 1. Einleitung

## Inhaltsverzeichnis

- [1.1 Ziel und Geltungsbereich](#11-ziel-und-geltungsbereich)
- [1.2 Zielgruppen und Rollen](#12-zielgruppen-und-rollen)
- [1.3 Abgrenzung](#13-abgrenzung)

## 1.1 Ziel und Geltungsbereich

minPoker ist ein öffentliches Multiplayer-Pokerspiel für Freunde und Fremde. Es bietet einen einfachen Einstieg in authentisches No Limit Texas Hold’em in Form eines Single-Table-Sit-and-Go für zwei bis sechs menschliche Spieler. Zuschauer können Partien verfolgen. Gespielt wird ausschließlich mit virtuellen, turnierbezogenen Chips ohne Geldwert.

Diese SRS definiert den geplanten fachlichen Soll-Zustand. Sie ist Grundlage für die weitere technische Konzeption, Verifikation und Release-Planung. Sie behauptet nicht, dass die Anforderungen bereits umgesetzt sind. Die Zuordnung von Issue #310 zu v0.2.0 bezeichnet die Dokumentationsaufgabe, nicht einen Release sämtlicher beschriebener Funktionen.

## 1.2 Zielgruppen und Rollen

- User und Admins: können Partien erstellen sowie als Spieler oder Zuschauer teilnehmen.
- Guests: können öffentliche Partien finden und als Spieler oder Zuschauer teilnehmen, auch ohne Account.
- Ersteller: verwaltet seine Partien unabhängig von seiner eigenen Teilnahme.
- Spieler: belegt einen Sitzplatz und nimmt am Turnier teil.
- Zuschauer: verfolgt öffentliche Spielinformationen ohne aktive Pokeraktionen.

Die Erstellerrolle ist unabhängig von der Spieler- oder Zuschauerrolle. Ein ausgeschiedener Spieler kann Zuschauer sein.

## 1.3 Abgrenzung

Nicht Bestandteil des Zielprodukts sind Cash Games, weitere Pokervarianten, private Partien, Linkerneuerung, mehrere Tische pro Turnier, Computergegner, Echtgeld, partieübergreifendes Chipguthaben, Rebuys, Antes, individuelle Turniereinstellungen, Handhistorie, partieübergreifende Statistiken, öffentliche Ranglisten, Chat, Karten- und Chipanimationen sowie Soundeffekte.

Übergreifende Plattformanforderungen und Gestaltungsvorgaben werden nicht dupliziert; siehe [Referenzen](02-references.md).
