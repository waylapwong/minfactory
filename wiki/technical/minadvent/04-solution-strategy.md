# 4. Lösungsstrategie

## minAdvent | Architektur und Zustandslogik

> **Soll-Konzept v1.0.0** · [Übersicht](README.md) · [Fachlicher Lebenszyklus](../../business/minadvent/03-specific-requirements.md)

#### 1. Einordnung in minFactory

Das Repository ist ein Monorepo mit `client/` (Angular 20 Standalone, Signals, Reactive Forms, TailwindCSS 4) und `server/` (NestJS 12, TypeORM 0.3, MySQL). Derzeit importiert `server/src/app.module.ts` ein gemeinsames `FeaturesModule`, in das andere Featuremodule eingebunden werden. Das neue minAdvent-Modul wird dort wie minRPS/minPoker registriert. Fachliche Domänenobjekte (Aggregate Root, Value Objects), Services, Repository und richtungsgetrennte Mapper folgen `AGENTS.md`; triviale reine Durchreichungen benötigen keine Mapper. Controllerebene validiert und delegiert, Services entscheiden fachlich und verwalten Transaktionen, Repositories kapseln TypeORM. Keine neue Zustandsbibliothek oder Event-Infrastruktur.

Die Angular-Seite ergänzt die bestehenden `APP_ROUTES` mit lazy geladenem Standalone-Feature. Erstellerzugriff nutzt vorhandene Firebase/minFactory-Authentifizierung und Autorisierung; öffentlicher Linkzugriff darf keinen Login-Guard erfordern. Gemeinsame Dialoge, Ladezustände und Übersetzungsmuster wiederverwenden. Keine Änderung an generiertem `client/src/app/core/generated/` von Hand: OpenAPI aus NestJS aktualisieren und `npm --prefix client run api` zum Generieren verwenden.

#### 2. Kalender- und Türchenzustände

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

#### 3. Kalenderjahr und Datum

Der Kalenderstatus wird ausschließlich manuell geändert und persistent als `DRAFT`, `PUBLISHED` oder `ARCHIVED` gespeichert. Der 25. Dezember, vergangene Kalenderjahre und Türchenverteilungen lösen keine automatische Archivierung aus.

Das Kalenderjahr steuert weiterhin die Empfängeransicht und Türchen-Erstöffnung: Countdown bis zum 1. Dezember des ausgewählten Jahres, Türchen N ab N.12. 00:00 in `Europe/Berlin`. Bei `ARCHIVED` wird der Countdown übersprungen; die Übersicht ist stets sichtbar und nur `OPENED`-Türchen sind lesbar. Das Datum beschränkt weder Veröffentlichen noch Archivieren oder Wiederherstellen.

#### 4. Transaktions- und Konsistenzregeln

Alle mutierenden Requests werden gegen den **einen** Kalender-Aggregatzustand serialisiert (Kalenderzeile per `SELECT ... FOR UPDATE` in einer MySQL/TypeORM-Transaktion). Nach Autorisierung und Tokenprüfung erfolgt die erwartete Versionskontrolle **vor** fachlichen Zustandsverletzungen. Veraltete Versionen liefern ohne Seiteneffekt `409 VERSION_CONFLICT`, auch bei einem PUT auf bereits `OPENED`. Danach wird der aktuelle Status geprüft: Änderungen an einem `ARCHIVED`-Kalender liefern `409 CALENDAR_ARCHIVED`; ungültige Statuswechsel liefern `409 INVALID_STATUS_TRANSITION`. Erlaubte Statuswechsel erhöhen die Version genau einmal. Löschen bleibt in jedem Zustand möglich.

Eine Shared-GET-Abfrage akzeptiert `PUBLISHED` und `ARCHIVED`. Eine Türchen-Erstöffnung prüft die Version und lehnt `ARCHIVED` mit `409 CALENDAR_ARCHIVED` ab. `OPENED`-Inhalte bleiben über GET verfügbar. Widerruf setzt `activeToken` auf NULL und Status auf `DRAFT` atomar; dadurch kann ein parallel laufender PUT nicht mit einem teilweise gültigen Link fortfahren.

#### 5. Sequenzen

```mermaid
sequenceDiagram
    participant U as Empfänger
    participant A as Shared API
    participant D as MySQL
    U->>A: PUT shared/{token}/doors/24 (expectedVersion=8)
    A->>D: BEGIN; Kalenderzeile sperren
    A->>D: Status PUBLISHED, Token, Version, FILLED + Datum prüfen
    A->>D: OPENED setzen; calendar.version=9
    D-->>A: COMMIT
    A-->>U: 200, firstOpened=true, version=9, text
```

```mermaid
sequenceDiagram
    participant E as Ersteller
    participant R as Empfänger
    participant A as API
    participant D as MySQL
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

#### 6. Offene Umsetzungsdetails

Die konkreten Transaktionshelfer, Pfadnamen für **authentifizierte Ersteller-Ressourcen**, interne Error-Klassen können an vorhandene Patterns angepasst werden; ihre Semantik aus Fachkonzept und [API](05-building-block-view.md) bleibt verbindlich. Keine neue Pflicht zu Socket.IO, Jobs oder NgRx.
