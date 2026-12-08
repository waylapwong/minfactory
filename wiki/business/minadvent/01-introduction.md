# 1. Einleitung

## Inhaltsverzeichnis

- [1.1 Ziel und Geltungsbereich](#11-ziel-und-geltungsbereich)
- [1.2 Zielgruppen und Rollen](#12-zielgruppen-und-rollen)
- [1.3 Abgrenzung](#13-abgrenzung)

## 1.1 Ziel und Geltungsbereich

minAdvent ist ein persönlich gestaltbarer Adventskalender innerhalb von minFactory. Ein **Ersteller** mit mindestens der Plattformrolle User legt beliebig viele voneinander unabhängige Kalender an, gestaltet bis zu 24 Türchen und veröffentlicht jeden Kalender ausdrücklich für **genau einen namentlich angesprochenen Empfänger**. Der Empfänger benötigt keinen Account. Wer den geheimen Freigabelink besitzt, kann den Kalender ansehen und freigeschaltete Türchen öffnen; die angegebene Empfängeridentität wird technisch nicht überprüft.

Die geplante technische Umsetzung ist unter [minAdvent – Technische Spezifikation](../../technical/minadvent/README.md) dokumentiert.

Diese SRS beschreibt den abgestimmten fachlichen Soll-Zustand v1.0.0, nicht den Implementierungsstand. Maßgeblich sind [Kapitel 3](03-specific-requirements.md) und die [Referenzen](02-references.md).

## 1.2 Zielgruppen und Rollen

| Rolle                     | Zugang                               | Berechtigungen                                                                                                                                                                                                                           |
| ------------------------- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ersteller                 | minFactory-User oder Admin           | Eigene Kalender anlegen, Titel und Empfängername ändern, ungeöffnete Türchen bearbeiten, geöffnete Türchen jederzeit schließen und danach bearbeiten, Freigabe verwalten und löschen; jeweils nur soweit der Kalenderzustand es erlaubt. |
| Empfänger                 | Aktiver Freigabelink, ohne Anmeldung | Kalender anzeigen, datumsbedingt verfügbare befüllte Türchen erstmals öffnen und bereits geöffnete Türchen lesen.                                                                                                                        |
| Andere angemeldete Nutzer | Kein Eigentümerzugriff               | Dürfen fremde Kalender nicht verwalten. Linkbesitz berechtigt nur zum Empfängerzugriff.                                                                                                                                                  |

Es gibt **keine separate Erstellervorschau**, keinen Testmodus und keine Duplizierungsfunktion. Empfänger können auf geöffnete Türchen mit einer optionalen Emoji-Reaktion antworten. Ein Testkalender ist ein gewöhnlicher Kalender mit denselben Regeln.

## 1.3 Abgrenzung

Die Anwendung ist **minimalistisch, mobile-first** und einheitlich gestaltet. Es gibt keine wählbaren Themes, keine individuelle Begrüßung und keinen Fortschrittsbalken für Empfänger. Empfänger sehen den Kalendertitel und – vor Dezember – den Countdown, danach das Türchenraster. Einzelne Türcheninhalte erscheinen in einem schließbaren Dialog ohne Navigation zwischen Türchen. Eine dezente Animation erscheint ausschließlich nach einer erfolgreichen erstmaligen Öffnung.

Die Erstellerverwaltung sortiert Kalender des aktuellen Jahres zuerst; Kalender vergangener Jahre sind nach Jahr gruppiert. Die Bearbeitungsansicht unterscheidet `EMPTY`, `FILLED` und `OPENED` sichtbar und zeigt unaufdringlich „X von 24 Türchen befüllt“ sowie den Öffnungsstand. Der Veröffentlichungszustand ist unabhängig davon sichtbar.

Die fachlichen Abläufe und verbindlichen Randfälle stehen in den verlinkten Detailseiten. Die technische Umsetzung (Datenbank, genaue DTO-Strukturen, Framework-Komponenten und konkrete API-Routen) ist Gegenstand von #176 und späteren Umsetzungstickets. Nicht Teil dieses Dokumentationstickets sind Frontend-/Backend-Implementierungen.
