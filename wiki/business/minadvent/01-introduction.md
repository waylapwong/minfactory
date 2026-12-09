# 1. Einleitung

## Inhaltsverzeichnis

- [1.1 Ziel und Geltungsbereich](#11-ziel-und-geltungsbereich)
- [1.2 Zielgruppen](#12-zielgruppen)
- [1.3 Rollen](#13-rollen)
- [1.4 Abgrenzung](#14-abgrenzung)

## 1.1 Ziel und Geltungsbereich

minAdvent ist ein persönlich gestaltbarer Adventskalender innerhalb von minFactory. Ein Ersteller mit mindestens der Plattformrolle User legt beliebig viele voneinander unabhängige Kalender an, gestaltet bis zu 24 Türchen und veröffentlicht jeden Kalender ausdrücklich für genau einen namentlich angesprochenen Empfänger. Der Empfänger benötigt keinen Account. Wer den geheimen Freigabelink besitzt, kann den Kalender ansehen und freigeschaltete Türchen öffnen; die angegebene Empfängeridentität wird technisch nicht überprüft.

Die geplante technische Umsetzung ist unter [minAdvent – Technische Spezifikation](../../technical/minadvent/README.md) dokumentiert.

Die Spezifikation beschreibt den abgestimmten Soll-Zustand. Sie trifft keine Aussage über den vollständigen Lieferumfang einer einzelnen Version oder den aktuellen Implementierungsstand. Der dokumentierte fachliche Geltungsbereich ist v1.0.0. Maßgeblich sind [Kapitel 3](03-specific-requirements.md) und die [Referenzen](02-references.md).

## 1.2 Zielgruppen

minAdvent richtet sich an Ersteller persönlicher Adventskalender und deren Empfänger.

## 1.3 Rollen

| Rolle                     | Zugang                               | Berechtigungen                                                                                                                                                                                                                           |
| ------------------------- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ersteller                 | minFactory-User oder Admin           | Eigene Kalender anlegen, Titel und Empfängername ändern, ungeöffnete Türchen bearbeiten, geöffnete Türchen jederzeit schließen und danach bearbeiten, Freigabe verwalten und löschen; jeweils nur soweit der Kalenderzustand es erlaubt. |
| Empfänger                 | Aktiver Freigabelink, ohne Anmeldung | Kalender anzeigen, datumsbedingt verfügbare befüllte Türchen erstmals öffnen und bereits geöffnete Türchen lesen.                                                                                                                        |
| Andere angemeldete Nutzer | Kein Eigentümerzugriff               | Dürfen fremde Kalender nicht verwalten. Linkbesitz berechtigt nur zum Empfängerzugriff.                                                                                                                                                  |

## 1.4 Abgrenzung

Es gibt keine separate Erstellervorschau, keinen Testmodus und keine Duplizierungsfunktion. Empfänger können auf geöffnete Türchen mit einer optionalen Emoji-Reaktion antworten. Ein Testkalender ist ein gewöhnlicher Kalender mit denselben Regeln.

Die Anwendung ist minimalistisch, mobile-first und einheitlich gestaltet. Es gibt keine wählbaren Themes, keine individuelle Begrüßung und keinen Fortschrittsbalken für Empfänger. Empfänger sehen den Kalendertitel und – vor Dezember – den Countdown, danach das Türchenraster. Einzelne Türcheninhalte erscheinen in einem schließbaren Dialog ohne Navigation zwischen Türchen. Eine dezente Animation erscheint ausschließlich nach einer erfolgreichen erstmaligen Öffnung.

Die Erstellerverwaltung sortiert Kalender des aktuellen Jahres zuerst; Kalender vergangener Jahre sind nach Jahr gruppiert. Die Bearbeitungsansicht unterscheidet `EMPTY`, `FILLED` und `OPENED` sichtbar und zeigt unaufdringlich „X von 24 Türchen befüllt“ sowie den Öffnungsstand. Der Veröffentlichungszustand ist unabhängig davon sichtbar.

Die verbindlichen Anforderungen stehen in [Kapitel 3](03-specific-requirements.md), die Prüfgrundlage in [Kapitel 4](04-verification.md). Gestaltung und technische Realisierung sind Gegenstand von minDesign beziehungsweise arc42. Technische Details zu Datenbank, DTO-Strukturen, Framework-Komponenten und API-Routen sind nicht Gegenstand der SRS; siehe [Kapitel 2](02-references.md).
