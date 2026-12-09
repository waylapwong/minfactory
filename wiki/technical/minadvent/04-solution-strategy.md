# 4. Lösungsstrategie

## Inhaltsverzeichnis

- [4.1 Architektur und Zustandslogik](#41-architektur-und-zustandslogik)
  - [4.1.1 Einordnung in minFactory](#411-einordnung-in-minfactory)
  - [4.1.2 Kalender- und Türchenzustände](#412-kalender--und-türchenzustände)
  - [4.1.3 Kalenderjahr und Datum](#413-kalenderjahr-und-datum)
  - [4.1.4 Transaktions- und Konsistenzregeln](#414-transaktions--und-konsistenzregeln)
  - [4.1.5 Laufzeitszenarien](#415-laufzeitszenarien)
  - [4.1.6 Offene Umsetzungsdetails](#416-offene-umsetzungsdetails)

## 4.1 Architektur und Zustandslogik

> Technisches Soll-Konzept v1.0.0. [Übersicht](README.md). [Fachlicher Lebenszyklus](../../business/minadvent/03-specific-requirements.md)

### 4.1.1 Einordnung in minFactory

Es gelten die [Lösungsstrategie](../minfactory/04-solution-strategy.md), [Bausteinsicht](../minfactory/05-building-block-view.md) und [Randbedingungen](../minfactory/02-architecture-constraints.md) der Plattform. minAdvent ist ein eigenständiges Feature mit Kalender als fachlicher Konsistenzgrenze.

Erstellerzugriff folgt der [plattformweiten Authentication und Authorization](../minfactory/08-crosscutting-concepts.md); der öffentliche Empfängerlink darf keinen Login-Guard erfordern. minAdvent nutzt REST für Kalenderverwaltung und Empfängerzugriffe.

### 4.1.2 Kalender- und Türchenzustände

Die Zustandsübergänge stehen in der Laufzeitsicht: [Kalender- und Türchenzustände](06-runtime-view.md#62-kalender--und-türchenzustände).

### 4.1.3 Kalenderjahr und Datum

Der Kalenderstatus wird ausschließlich manuell geändert und persistent als `DRAFT`, `PUBLISHED` oder `ARCHIVED` gespeichert. Der 25. Dezember, vergangene Kalenderjahre und Türchenverteilungen lösen keine automatische Archivierung aus.

Das Kalenderjahr steuert weiterhin die Empfängeransicht und Türchen-Erstöffnung: Countdown bis zum 1. Dezember des ausgewählten Jahres, Türchen N ab N.12. 00:00 in `Europe/Berlin`. Bei `ARCHIVED` wird der Countdown übersprungen; die Übersicht ist stets sichtbar und nur `OPENED`-Türchen sind lesbar. Das Datum beschränkt weder Veröffentlichen noch Archivieren oder Wiederherstellen.

### 4.1.4 Transaktions- und Konsistenzregeln

Die gemeinsame Kalender-Konsistenzgrenze wird in den querschnittlichen Konzepten konkretisiert: [Transaktionen und Konsistenz](08-crosscutting-concepts.md#83-transaktionen-und-konsistenz).

### 4.1.5 Laufzeitszenarien

Die Sequenzen stehen in [Kapitel 6](06-runtime-view.md).

### 4.1.6 Offene Umsetzungsdetails

Die konkreten Transaktionshelfer, Pfadnamen für authentifizierte Ersteller-Ressourcen, interne Fehlerklassen können an vorhandene Patterns angepasst werden; ihre Semantik aus Fachkonzept und [API](03-system-scope-and-context.md) bleibt verbindlich. Keine neue Pflicht zu Socket.IO, Jobs oder NgRx.
