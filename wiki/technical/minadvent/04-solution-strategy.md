# 4. Lösungsstrategie

## Inhaltsverzeichnis

- [Inhaltsverzeichnis](#inhaltsverzeichnis)
- [4.1 Architektur und Zustandslogik](#41-architektur-und-zustandslogik)
  - [4.1.1 Einordnung in minFactory](#411-einordnung-in-minfactory)
  - [4.1.2 Kalender- und Türchenzustände](#412-kalender--und-türchenzustände)
  - [4.1.3 Kalenderjahr und Datum](#413-kalenderjahr-und-datum)
  - [4.1.4 Transaktions- und Konsistenzregeln](#414-transaktions--und-konsistenzregeln)
  - [4.1.5 Laufzeitszenarien](#415-laufzeitszenarien)
  - [4.1.6 Offene Umsetzungsdetails](#416-offene-umsetzungsdetails)

## Inhaltsverzeichnis

- [4.1 Architektur und Zustandslogik](#41-architektur-und-zustandslogik)
  - [4.1.1 Einordnung in minFactory](#411-einordnung-in-minfactory)
    - [4.1.1.1 Kalender- und Türchenzustände](#4111-kalender--und-türchenzustände)
    - [4.1.1.2 Kalenderjahr und Datum](#4112-kalenderjahr-und-datum)
    - [4.1.1.3 Transaktions- und Konsistenzregeln](#4113-transaktions--und-konsistenzregeln)
    - [4.1.1.4 Laufzeitszenarien](#4114-laufzeitszenarien)
    - [4.1.1.5 Offene Umsetzungsdetails](#4115-offene-umsetzungsdetails)

## 4.1 Architektur und Zustandslogik

> **Soll-Konzept v1.0.0** · [Übersicht](README.md) · [Fachlicher Lebenszyklus](../../business/minadvent/03-specific-requirements.md)

### 4.1.1 Einordnung in minFactory

Es gelten die [Lösungsstrategie](../minfactory/04-solution-strategy.md), [Bausteinsicht](../minfactory/05-building-block-view.md) und [Randbedingungen](../minfactory/02-architecture-constraints.md) der Plattform. minAdvent ist ein eigenständiges Feature mit Kalender als fachlicher Konsistenzgrenze. Die bisherige Festlegung auf Reactive Forms in [Kapitel 5](05-building-block-view.md) bleibt bis zur Abstimmung des Konflikts mit Signal Forms erhalten.

Erstellerzugriff folgt der [plattformweiten Authentication und Authorization](../minfactory/08-crosscutting-concepts.md); der öffentliche Empfängerlink darf keinen Login-Guard erfordern. minAdvent nutzt REST für Kalenderverwaltung und Empfängerzugriffe.

### 4.1.2 Kalender- und Türchenzustände

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> PUBLISHED: Ersteller veröffentlicht
    PUBLISHED --> DRAFT: Ersteller widerruft
    PUBLISHED --> ARCHIVED: Ersteller archiviert
    ARCHIVED --> PUBLISHED: Ersteller stellt wieder her
```

`DRAFT` hat keinen aktiven Token. `PUBLISHED` und `ARCHIVED` behalten jeweils einen aktiven Token; beim Wechsel `PUBLISHED ↔ ARCHIVED` bleiben Token, Inhalte und Türchenzustände unverändert. Im Zustand `ARCHIVED` sind alle Mutationen außer Wiederherstellen und Löschen gesperrt.

| Türchen von | Türchen nach      | Akteur und Voraussetzung                                                                 |
| ----------- | ----------------- | ---------------------------------------------------------------------------------------- |
| EMPTY       | FILLED            | Ersteller speichert nicht-leeren Text, Kalender nicht `ARCHIVED`                         |
| FILLED      | EMPTY oder FILLED | Ersteller ändert Text, Kalender nicht `ARCHIVED`                                         |
| FILLED      | OPENED            | Empfänger, Status `PUBLISHED`, aktiver Link, freigegebener Dezembertag, aktuelle Version |
| OPENED      | FILLED            | Ersteller, Status `PUBLISHED`, aktuelle Version                                          |
| OPENED      | OPENED            | GET lesend; wiederholter PUT nur bei aktueller Version, ohne Mutation                    |

Geöffnete Türchen können nicht direkt editiert werden. Nur der Empfängerzugriff setzt OPENED. `openedAt` speichert den letzten erfolgreichen Öffnungszeitpunkt in UTC; Schließen setzt ihn zurück. Er wird ausschließlich im Owner-DTO bereitgestellt und in der Admin-Ansicht als Europe/Berlin-Zeit angezeigt.

### 4.1.3 Kalenderjahr und Datum

Der Kalenderstatus wird ausschließlich manuell geändert und persistent als `DRAFT`, `PUBLISHED` oder `ARCHIVED` gespeichert. Der 25. Dezember, vergangene Kalenderjahre und Türchenverteilungen lösen keine automatische Archivierung aus.

Das Kalenderjahr steuert weiterhin die Empfängeransicht und Türchen-Erstöffnung: Countdown bis zum 1. Dezember des ausgewählten Jahres, Türchen N ab N.12. 00:00 in `Europe/Berlin`. Bei `ARCHIVED` wird der Countdown übersprungen; die Übersicht ist stets sichtbar und nur `OPENED`-Türchen sind lesbar. Das Datum beschränkt weder Veröffentlichen noch Archivieren oder Wiederherstellen.

### 4.1.4 Transaktions- und Konsistenzregeln

Alle mutierenden Requests werden gegen den **einen** Kalender-Aggregatzustand serialisiert (Kalenderzeile per `SELECT ... FOR UPDATE` in einer MySQL/TypeORM-Transaktion). Nach Autorisierung und Tokenprüfung erfolgt die erwartete Versionskontrolle **vor** fachlichen Zustandsverletzungen. Veraltete Versionen liefern ohne Seiteneffekt `409 VERSION_CONFLICT`, auch bei einem PUT auf bereits `OPENED`. Danach wird der aktuelle Status geprüft: Änderungen an einem `ARCHIVED`-Kalender liefern `409 CALENDAR_ARCHIVED`; ungültige Statuswechsel liefern `409 INVALID_STATUS_TRANSITION`. Erlaubte Statuswechsel erhöhen die Version genau einmal. Löschen bleibt in jedem Zustand möglich.

Eine Shared-GET-Abfrage akzeptiert `PUBLISHED` und `ARCHIVED`. Eine Türchen-Erstöffnung prüft die Version und lehnt `ARCHIVED` mit `409 CALENDAR_ARCHIVED` ab. `OPENED`-Inhalte bleiben über GET verfügbar. Widerruf setzt `activeToken` auf NULL und Status auf `DRAFT` atomar; dadurch kann ein parallel laufender PUT nicht mit einem teilweise gültigen Link fortfahren.

### 4.1.5 Laufzeitszenarien

Die Sequenzen stehen in [Kapitel 6](06-runtime-view.md).

### 4.1.6 Offene Umsetzungsdetails

Die konkreten Transaktionshelfer, Pfadnamen für **authentifizierte Ersteller-Ressourcen**, interne Error-Klassen können an vorhandene Patterns angepasst werden; ihre Semantik aus Fachkonzept und [API](05-building-block-view.md) bleibt verbindlich. Keine neue Pflicht zu Socket.IO, Jobs oder NgRx.
