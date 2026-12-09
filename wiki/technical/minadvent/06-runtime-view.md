# 6. Laufzeitsicht

## Inhaltsverzeichnis

- [6.1 Kritische Kalenderabläufe](#61-kritische-kalenderabläufe)
- [6.2 Kalender- und Türchenzustände](#62-kalender--und-türchenzustände)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/06-runtime-view.md).

## 6.1 Kritische Kalenderabläufe

```mermaid
sequenceDiagram
    participant U as Empfänger
    participant A as Shared API
    participant D as MariaDB
    U->>A: PUT shared/{token}/doors/24 (expectedVersion=8)
    A->>D: BEGIN und Kalenderzeile sperren
    A->>D: Status PUBLISHED, Token, Version, FILLED + Datum prüfen
    A->>D: OPENED setzen und calendar.version=9
    D-->>A: COMMIT
    A-->>U: 200, firstOpened=true, version=9, text
```

```mermaid
sequenceDiagram
    participant E as Ersteller
    participant R as Empfänger
    participant A as API
    participant D as MariaDB
    par Archivieren
        E->>A: Kalender archivieren, version=12
    and Öffnung
        R->>A: PUT Türchen, version=12
    end
    A->>D: Transaktion, Kalendersperre
    Note over A,D: Erste gültige Änderung erhöht auf 13
    D-->>A: COMMIT
    Note over A: Zweite Anfrage prüft neu
    A-->>E: 200 oder 409 VERSION_CONFLICT
    A-->>R: 409 CALENDAR_ARCHIVED oder 409 VERSION_CONFLICT
```

Das zweite Diagramm zeigt alternative Ausgänge, **keinen** Ablauf, in dem beide Requests denselben Versionsstand erfolgreich mutieren.

## 6.2 Kalender- und Türchenzustände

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
