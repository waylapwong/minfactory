# 5. Bausteinsicht

## Inhaltsverzeichnis

- [5.1 REST-API-Vertrag](#51-rest-api-vertrag)
- [5.2 Datenmodell und Migrationen](#52-datenmodell-und-migrationen)
  - [5.2.1 Relationales Modell (Entwurf)](#521-relationales-modell-entwurf)
  - [5.2.2 Globale Version und Zeitfelder](#522-globale-version-und-zeitfelder)
  - [5.2.3 TypeORM-/MariaDB-Migration](#523-typeorm-mariadb-migration)
- [5.3 Angular-Frontend](#53-angular-frontend)
  - [5.3.1 Integration und Routen](#531-integration-und-routen)
  - [5.3.2 Ersteller-Ansichten](#532-ersteller-ansichten)
  - [5.3.3 Empfänger-Ansicht](#533-empfänger-ansicht)
  - [5.3.4 Technische Zustandsführung](#534-technische-zustandsführung)
  - [5.3.5 Client-Generierung](#535-client-generierung)
- [5.4 Fachliche Bausteine im Überblick](#54-fachliche-bausteine-im-überblick)
  - [5.4.1 Frontend](#541-frontend)
  - [5.4.2 Backend](#542-backend)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/05-building-block-view.md).

## 5.1 REST-API-Vertrag

Die Schnittstellenverträge sind in [Kapitel 3](03-system-scope-and-context.md#31-rest-api-vertrag) beschrieben.

<a id="511-endpunkte"></a>

- [Endpunkte](03-system-scope-and-context.md#311-endpunkte)
  <a id="512-dtos-und-beispiel-payloads"></a>
- [DTOs und Beispiel-Payloads](03-system-scope-and-context.md#312-dtos-und-beispiel-payloads)
  <a id="513-fehlervertrag-und-priorität"></a>
- [Fehlervertrag und Priorität](03-system-scope-and-context.md#313-fehlervertrag-und-priorität)
  <a id="514-konflikt-und-atomare-mutationen"></a>
- [Konflikt und atomare Mutationen](03-system-scope-and-context.md#314-konflikt-und-atomare-mutationen)

## 5.2 Datenmodell und Migrationen

> Soll-Konzept v1.0.0 · [Übersicht](README.md)

### 5.2.1 Relationales Modell (Entwurf)

| Tabelle / Aggregat    | Wichtige Spalten                                                                                                                                                                                                                                                                                             | Integrität                                                                                                        |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| `minadvent_calendars` | `id UUID PK`, `owner_id` (bestehende minFactory-User-Relation), `year INT NOT NULL`, `title VARCHAR(50)`, `recipient_name VARCHAR(50)`, `dedication TEXT NULL`, `version INT/ BIGINT NOT NULL`, `status VARCHAR(10)` (`DRAFT`, `PUBLISHED`, `ARCHIVED`), `active_token` nullable, `created_at`, `updated_at` | Owner-FK, Index (owner,year), Status-/Tokeninvariante, maximal ein aktiver Token, Jahr nach Create unveränderlich |
| `minadvent_doors`     | `id UUID PK`, `calendar_id FK`, `day INT`, `status ENUM/VARCHAR`, `text LONGTEXT NOT NULL`, `opened_at DATETIME(3) NULL`, `reaction VARCHAR(10) NULL`                                                                                                                                                        | UNIQUE(calendar_id, day), CHECK day 1–24, pro Kalender genau 24 durch atomare Create-Transaktion                  |

Ein Türchen speichert seinen Text direkt; eine Türchen→Block-Beziehung, Inhaltstypen und Sortierpositionen existieren nicht mehr. `EMPTY` entspricht leerem beziehungsweise ausschließlich aus Whitespace bestehendem Text, `FILLED` nicht-leerem Text, `OPENED` behält den Text bei.

Genau 24 Türen entstehen zusammen mit dem Kalender in einer Transaktion. Bei Fehler wird alles zurückgerollt. Delete-Cascade: Kalender → Türchen; Accountlöschung entfernt sämtliche kalenderbezogenen Daten. Der Owner-FK referenziert die minFactory-Accountidentität; eine separate Empfängertabelle ist nicht erforderlich.

Der Shared Token ist bewusst im Klartext gespeichert (vereinbarter Soll-Zustand, sicherheitssensibel). Er existiert in `PUBLISHED` und `ARCHIVED`; bei Widerruf wird er NULL, bei Neupublikation/Rotation atomar ersetzt. Ein einzelnes Tokenfeld am Kalender genügt: UNIQUE für nicht-null Token, keine Tokenhistorie nötig.

### 5.2.2 Globale Version und Zeitfelder

`version` wird beim Erstellen initialisiert (z. B. 1), bei jeder tatsächlich erfolgreichen Mutation einmal inkrementiert: Titel/Empfänger, kompletter Türcheninhalt, Reaktionsänderung, Kalenderstatusübergang, erste Öffnung und Veröffentlichungsaktionen. Kein eigener Versionswert für Türchen oder Link. Bloßer GET und erfolgreich wiederholter PUT auf OPENED mit korrekter Version verändern nichts. Eine unveränderte Reaktionsauswahl ist ebenfalls idempotent. Explizites Löschen prüft die erwartete Version; nach Löschung existiert kein Objekt zum Inkrementieren.

Der persistierte Status wechselt ausschließlich durch Erstelleraktionen. Eine neue versionierte Migration bildet bestehende Statuswerte `CLOSED` auf `ARCHIVED` ab und lässt alle übrigen Werte und Kalenderdaten unverändert; die Down-Migration bildet `ARCHIVED` zurück auf `CLOSED`. Der Statuswechsel `PUBLISHED ↔ ARCHIVED` behält den vorhandenen Token bei. Widerruf aus `PUBLISHED` setzt Status auf `DRAFT` und Token auf NULL.

Die nullable Widmungsspalte wird additiv migriert; bestehende Kalender erhalten `NULL`. Widmungstext bleibt Klartext und wird weder beim Speichern noch in Shared-Antworten als HTML interpretiert.

Zeitstempel `created_at` / `updated_at` UTC, keine einzelnen `openedAt`-Felder. Kalenderjahr ist ein fachliches Integerfeld und kein Datum, das beim Jahreswechsel geändert wird. Die lokale Berlin-Zeit wird zur Entscheidungszeit berechnet.

`opened_at` speichert ausschließlich den Zeitpunkt der letzten erfolgreichen Erstöffnung (UTC). Wiederholtes Ansehen ändert ihn nicht; `OPENED → FILLED` setzt ihn atomar auf NULL. Die Reaktion ist pro Türchen nullable; `OPENED → FILLED` setzt sie ebenfalls atomar auf NULL. Die additive Migration lässt Bestandswerte NULL. Owner- und Shared-DTOs geben die Reaktion aus; die Erstelleransicht ordnet sie dem Türchen zu. Der Öffnungszeitpunkt bleibt owner-only, wird gemäß MINADVENT-REQ-011 aufbereitet. Reaktionen und Öffnungszeitpunkte haben keine Historie.

### 5.2.3 TypeORM-/MariaDB-Migration

1. Als versionierte TypeORM-Migration die Tabellen, passenden FKs, Indizes, Constraints und Löschkaskaden anlegen; Schema nicht über `synchronize` ausliefern.
2. Es gelten die [plattformweiten Migrations- und Deploymentregeln](../minfactory/07-deployment-view.md); Schema-Synchronisierung ist in allen Umgebungen ausgeschlossen.
3. Eine versionierte Migration führt bestehende Inhalte je Türchen nach `position` geordnet mit Absatztrennung zusammen. Textformatierungen werden als Klartext mit Zeilenumbrüchen übernommen, Links als Titel und URL und Gutscheine als Titel und Beschreibung. Die Migration erhält Überlängen und Türchenzustände; anschließend wird die Blocktabelle entfernt.

4. Eine neue versionierte Migration ändert `CLOSED` verlustfrei zu `ARCHIVED`; ihre Down-Migration kehrt genau diese Zuordnung um. Historische Migrationen bleiben unverändert. Up-/Down-Anweisungen und betroffene Bestandsdaten prüfen; keine Migration-Unit-Tests anlegen, da TypeORM diese über die Migrations-Discovery laden kann.
5. FK-Löschkaskaden und die 24-Türchen-Transaktion mit Unit-Tests und gemocktem TypeORM-`QueryRunner`/`EntityManager` abdecken und gezielte manuelle Systemprüfungen gemäß [Plattform-Teststrategie](../minfactory/10-quality-requirements.md) durchführen.

---

## 5.3 Angular-Frontend

> Soll-Konzept v1.0.0 · [Übersicht](README.md)

### 5.3.1 Integration und Routen

Neues lazy geladenes Angular-Standalone-Feature unter `client/src/app/features/`, in `APP_ROUTES` registriert. Technologiestack und Dependency-Versionen richten sich nach den [Plattformrandbedingungen](../minfactory/02-architecture-constraints.md) und den Paketkonfigurationen. Gemeinsame UI-Vorgaben siehe [minDesign](../../design/README.md).

Beispielrouten: `/minadvent` (authentifizierte Erstellerverwaltung), `/minadvent/calendars/new`, `/minadvent/calendars/:id`, `/minadvent/shared/:token` (anonym). Die Tokenroute darf nicht mit Auth-Guard gesperrt werden. Die konkreten Routebezeichner folgen den Plattformkonventionen; siehe MINADVENT-O-001.

### 5.3.2 Ersteller-Ansichten

- Verwaltung: aktive Kalender nach Jahr gruppiert, aktuelles Jahr zuerst und danach absteigend; archivierte Kalender erscheinen darunter separat nach Erstellungsdatum absteigend. Jeder Kalender zeigt Titel, Jahr und Status (`DRAFT`, `PUBLISHED`, `ARCHIVED`).
- Create-Form: Titel/Empfängername (je max. 50 Zeichen) und Pflichtfeld Kalenderjahr, initial aktuelles Jahr, Vergangenheit/Zukunft erlaubt.
- Editor: Türchenübersicht mit `EMPTY`, `FILLED`, `OPENED`, „X von 24 Türchen befüllt“ und geöffneter Gesamtzahl. Jahr nur lesbar, Titel und Empfängername getrennt speicherbar; pro Türchen ein mehrzeiliges Textfeld mit maximal 512 Zeichen. Leere und Whitespace-only Inhalte gelten als `EMPTY`. Ein migrierter überlanger Text bleibt vollständig sichtbar und muss vor dem nächsten Speichern manuell gekürzt werden.
- Speichern: ein einzelner `PUT` speichert den Türchentext. Entwurfsdirty-State, Verlassenwarnung und Bestätigung vor Verwerfen.
- Archiviert: `ARCHIVED` sperrt Inhalte, Stammdaten und Freigabeänderungen. Wiederherstellen führt mit unverändertem Token zurück nach `PUBLISHED`; Löschen bleibt aktiv.
- Freigabe: ausdrückliche Veröffentlichung (auch leere Kalender), Kopieren und natives Teilen des Links, Widerruf, Rotation und Wiederveröffentlichung. Archivieren/Wiederherstellen erhält den aktiven Link. In `ARCHIVED` bleiben Freigabeänderungen gesperrt.
- Löschen: explizite Sicherheitsabfrage, danach Verwaltung aktualisieren.

### 5.3.3 Empfänger-Ansicht

- Anonymous Freigabelink, keine Anmeldung. Vor 1.12. des ausgewählten Jahres bei `PUBLISHED` nur Titel und Countdown; bei `ARCHIVED` stets die Türchenübersicht mit lesbaren `OPENED`-Türchen.
- Kalenderüberblick enthält Status und Version, keine Inhalte. Die UI leitet die fachlichen Türchenzustände für die Darstellung gemäß [MINADVENT-REQ-004 und MINADVENT-REQ-048](../../business/minadvent/03-specific-requirements.md) ab; die Gestaltung folgt [minDesign](../../design/README.md). `EMPTY` und `FILLED` sind vor dem Öffnen visuell sowie über zugängliche Beschriftungen nicht unterscheidbar. Zeitlich freigegebene leere Türchen zeigen beim Öffnen eine neutrale Rückmeldung.
- Während des 1.–24. Dezembers im Kalenderjahr wird bei `PUBLISHED` das heutige Türchen gemäß MINADVENT-REQ-049 hervorgehoben und das aktuelle Datum unter dem Titel angezeigt; die Statusfläche bleibt dabei erhalten und weder Status noch Öffnungslogik ändern sich. Türchen außerhalb ihres Freigabetags und bei `ARCHIVED` sind gesperrt und optisch zurückgenommen.
- Der Erstöffnungs-`PUT` liefert `firstOpened: true`; erneutes Ansehen erfolgt mit GET. Die Inhaltsansicht erhält Klartext und den aktuellen Reaktionszustand. Setzen, Ändern und Entfernen sind in `PUBLISHED` möglich, in `ARCHIVED` bleibt die Reaktion nur lesbar. Die fachlichen Berechtigungen ergeben sich aus der [minAdvent-SRS](../../business/minadvent/03-specific-requirements.md).
- Bei `409 VERSION_CONFLICT` zeigt UI Hinweis und lädt erst nach ausdrücklicher Bestätigung den Überblick neu. Tür inzwischen OPENED → GET; weiter FILLED → erneuter Klick erforderlich; kein stiller PUT-Retry. Trifft GET zwischenzeitlich auf wieder geschlossenes Türchen, keine alten Inhalte zeigen, Übersicht nach bestätigter Aktualisierung neu laden.
- Nach verlorener Öffnungsantwort oder Netzwerkausfall Zustand zunächst durch Übersicht feststellen; keine blinden Wiederholungen. `409`-Fehlercodes differenzieren fachliche Meldungen. Ungültige Links zeigen nur neutrale Nichtverfügbarkeit.

### 5.3.4 Technische Zustandsführung

Signals für kalenderlokalen Snapshot (`version`, `status`, `published`, Türenstatus) und Lade-/Fehlerzustände; Signal Forms für Entwürfe und Validierung. REST-Zugriffe und Zustandsführung folgen den [Plattformkonzepten](../minfactory/08-crosscutting-concepts.md). Nach jeder bestätigten Mutation lokale globale Version aus Response übernehmen, nicht clientseitig schätzen; weder NgRx noch automatisches Polling oder automatische Netzwerk-Retries.

Bei Ersteller-409 lokale Entwürfe erhalten und Aktualisierung oder Verwerfung erst nach Bestätigung ausführen; nach Reload gegebenenfalls den Schreibschutz für `ARCHIVED` darstellen. Normale Aktionen haben Loading, Success, Error und Empty States.

### 5.3.5 Client-Generierung

Für die Client-Generierung gilt der gemeinsame OpenAPI-Vertrag gemäß [Plattformkapitel 8](../minfactory/08-crosscutting-concepts.md).

Die Umstellung von `CLOSED`/`CALENDAR_CLOSED` auf `ARCHIVED`/`CALENDAR_ARCHIVED` ist eine Vertragsänderung. Die Git-SHA-Kompatibilitätsprüfung gemäß MINFACTORY-ADR-020 gilt.

## 5.4 Fachliche Bausteine im Überblick

Die folgende Whitebox konkretisiert die Feature-Ebene der [Plattform-Bausteinsicht](../minfactory/05-building-block-view.md). Die Bezeichnungen beschreiben logische Verantwortlichkeiten, keine zusätzlich vorgeschriebenen Klassen.

### 5.4.1 Frontend

```mermaid
flowchart TD
    E["Ersteller-Ansichten"] --> S["Feature-Services und Kalenderzustand"]
    R["Empfänger-Ansicht"] --> S
    S --> A["REST-Datenzugriff / Repository"]
    A --> C["Generierter OpenAPI-Client"]
```

| Baustein            | Verantwortung                                                                           |
| ------------------- | --------------------------------------------------------------------------------------- |
| Ersteller-Ansichten | Kalenderliste, Anlage, Editor und Freigabeverwaltung                                    |
| Empfänger-Ansicht   | Linkgebundene Übersicht, Türchenöffnung, Inhaltsabruf und Reaktionen                    |
| Feature-Services    | Kalender-Snapshot, Version, Lade- und Fehlerzustände, Koordination bestätigter Aktionen |
| REST-Datenzugriff   | Kapselung der Ersteller- und Empfänger-Schnittstellen                                   |

### 5.4.2 Backend

```mermaid
flowchart TD
    E["Geschützte Ersteller-Schnittstelle"] --> S["Kalender-Anwendungsfälle"]
    R["Öffentliche Empfänger-Schnittstelle"] --> S
    S --> D["Kalender-Aggregat mit 24 Türchen"]
    S --> P["Persistenz-Repository"]
    P --> DB[("Kalender- und Türchendaten")]
```

| Baustein                 | Verantwortung                                                             |
| ------------------------ | ------------------------------------------------------------------------- |
| Ersteller-Schnittstelle  | Authentifizierte Kalenderverwaltung und Freigabe                          |
| Empfänger-Schnittstelle  | Tokengebundene Lese- und Öffnungsaktionen sowie Reaktionen                |
| Kalender-Anwendungsfälle | Eigentümer- und Tokenprüfung, Versionskontrolle, Transaktionskoordination |
| Kalender-Aggregat        | Kalenderstatus, Türchenzustände und fachliche Datumsregeln                |
| Persistenz-Repository    | Laden und atomare Speicherung des Kalenderzustands                        |

Die konkreten Schnittstellen, Datenmodelle und Frontend-Vorgaben stehen in den vorangehenden Abschnitten; offene technische Festlegungen bleiben unverändert.
