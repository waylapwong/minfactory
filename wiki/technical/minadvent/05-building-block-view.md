# 5. Bausteinsicht

## Inhaltsverzeichnis

- [5.1 REST-API-Vertrag](#51-rest-api-vertrag)
  - [5.1.1 Endpunkte](#511-endpunkte)
  - [5.1.2 DTOs und Beispiel-Payloads](#512-dtos-und-beispiel-payloads)
  - [5.1.3 Fehlervertrag und Priorität](#513-fehlervertrag-und-priorität)
  - [5.1.4 Konflikt und atomare Mutationen](#514-konflikt-und-atomare-mutationen)
- [5.2 Datenmodell und Migrationen](#52-datenmodell-und-migrationen)
  - [5.2.1 Relationales Modell (Vorschlag)](#521-relationales-modell-vorschlag)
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

> **Implementierter API-Vertrag.** [Übersicht](README.md). DTO-Beispiele zeigen den fachlichen Kern.

### 5.1.1 Endpunkte

| Methode | Pfad                                           | Authentifizierung | Verhalten                                                                         |
| ------- | ---------------------------------------------- | ----------------- | --------------------------------------------------------------------------------- |
| POST    | `/minadvent/calendars`                         | Ersteller         | Kalender anlegen, genau 24 EMPTY erzeugen; Jahr Pflichtfeld                       |
| GET     | `/minadvent/calendars`                         | Ersteller         | Nur eigene Kalender, aktuelle zuerst / vergangene gruppiert                       |
| GET     | `/minadvent/calendars/:id`                     | Ersteller         | Eigene Kalenderdetails mit Status, Türen und `version`                            |
| PUT     | `/minadvent/calendars/:id`                     | Ersteller         | `title`, `recipientName`, `dedication` und `expectedVersion`; Jahr nicht änderbar |
| PUT     | `/minadvent/calendars/:id/status`              | Ersteller         | Manuell `PUBLISHED → ARCHIVED` oder `ARCHIVED → PUBLISHED`; globales CAS          |
| PUT     | `/minadvent/calendars/:id/doors/:day`          | Ersteller         | Türchentext vollständig ersetzen, maximal 512 Zeichen                             |
| PUT     | `/minadvent/calendars/:id/doors/:day/status`   | Ersteller         | Ressourcenorientierte Zustandsänderung `OPENED → FILLED` (ohne `/close`)          |
| PUT     | `/minadvent/calendars/:id/sharing`             | Ersteller         | Veröffentlichung oder Widerruf; globales CAS                                      |
| PUT     | `/minadvent/calendars/:id/sharing/token`       | Ersteller         | Tokenrotation, wenn veröffentlicht                                                |
| DELETE  | `/minadvent/calendars/:id`                     | Ersteller         | Endgültig löschen nach UI-Sicherheitsbestätigung, erwartete Version               |
| GET     | `/minadvent/shared/:token`                     | Anonym + Token    | Metadaten, Status, Version und Türstatus, **kein Türchentext**                    |
| GET     | `/minadvent/shared/:token/doors/:day`          | Anonym + Token    | Türchentext ausschließlich falls **aktuell OPENED**, keine Mutation               |
| PUT     | `/minadvent/shared/:token/doors/:day`          | Anonym + Token    | Erste Öffnung, `expectedVersion`, bei Erfolg `firstOpened`                        |
| PUT     | `/minadvent/shared/:token/doors/:day/reaction` | Anonym + Token    | Reaktion setzen, ändern oder mit `null` entfernen; `expectedVersion`              |

Authentifizierte Ersteller-Routen verwenden vorhandene Firebase/minFactory-Guards und prüfen Eigentümerschaft **serverseitig**. Öffentliche Shared-Routen erfordern keinen Login. Erfolgsantworten mutierender Operationen enthalten Status und aktuelle globale Version.

### 5.1.2 DTOs und Beispiel-Payloads

Kalender erstellen (`year` ist Pflicht, im UI mit aktuellem Jahr vorbelegt):

```json
POST /minadvent/calendars
{"title":"Dein Advent","recipientName":"Alex","year":2026}
```

```json
{
  "id": "7c5a8069-5df0-46b1-a746-eb071986a6b4",
  "title": "Dein Advent",
  "recipientName": "Alex",
  "dedication": null,
  "year": 2026,
  "version": 1,
  "status": "DRAFT",
  "published": false,
  "doors": [{ "day": 1, "status": "EMPTY" }]
}
```

Die `doors`-Liste enthält in echten Antworten **alle 24** Positionen (hier aus Platzgründen gekürzt). `year` ist **nie** Teil eines Update-DTOs. Beispiel separate Stammdatenaktualisierung:

```json
PUT /minadvent/calendars/:id
{"title":"Dein Dezember","recipientName":"Alex","dedication":"Für dich!\n\nFrohe Weihnachten","expectedVersion":1}
```

`dedication` ist optional; fehlt das Feld, bleibt die Widmung unverändert. Ein leerer oder nur aus Whitespace bestehender Wert entfernt sie. Die Grenze beträgt 512 Zeichen; Zeilenumbrüche bleiben erhalten. Jede tatsächliche Änderung verwendet die globale Kalender-Version und ist in `ARCHIVED` gesperrt.

Türchentext speichern (maximal 512 Zeichen):

```json
PUT /minadvent/calendars/:id/doors/3
{
  "expectedVersion": 2,
  "text": "Schönen Dezember!\n\nEin Lied: https://example.org/song"
}
```

```json
{ "day": 3, "status": "FILLED", "version": 3 }
```

Leerer oder nur aus Whitespace bestehender Text setzt das Türchen auf `EMPTY`; sonst wird es `FILLED`. Frontend und Backend begrenzen neue beziehungsweise geänderte Inhalte auf 512 Zeichen. Die Datenmigration erhält überlange Bestandsinhalte vollständig; vor einer späteren Speicherung müssen sie gekürzt werden.

Schließen:

```json
PUT /minadvent/calendars/:id/doors/3/status
{"status":"FILLED","expectedVersion":3}
```

Türchen schließen ist nur in `PUBLISHED` möglich, sofern Türchenstatus `OPENED` und globale Version aktuell sind. Die Mutation setzt `FILLED` und erhöht die Version atomar.

Kalender archivieren und wiederherstellen:

```json
PUT /minadvent/calendars/:id/status
{"status":"ARCHIVED","expectedVersion":4}
```

Nur `PUBLISHED → ARCHIVED` und `ARCHIVED → PUBLISHED` sind über diesen Endpunkt erlaubt. Der aktive Link, Inhalte und Türchenzustände bleiben dabei unverändert. `ARCHIVED` erlaubt dem Ersteller nur Wiederherstellen oder Löschen und sperrt Empfänger-Erstöffnungen.

Veröffentlichen, Widerrufen, Erneuern:

```json
PUT /minadvent/calendars/:id/sharing
{"published":true,"expectedVersion":3}
```

```json
{
  "published": true,
  "status": "PUBLISHED",
  "sharedUrl": "https://<host>/minadvent/shared/<token>",
  "version": 4
}
```

`published:false` widerruft; erneut `true` erzeugt immer neuen Token. `PUT /.../sharing/token` mit `{"expectedVersion":4}` ersetzt vorhandenen Token atomar. Das Beispielformat `sharedUrl` ist symbolisch; die tatsächliche Browserroute ist im Frontend festzulegen. Aus Sicherheitsgründen ist der Token nicht in Listen- oder Logging-Antworten enthalten, soweit nicht für Linkverwaltung erforderlich.

Shared-Kalender:

```json
GET /minadvent/shared/:token
{"title":"Dein Advent","recipientName":"Alex","dedication":"Für dich!\n\nFrohe Weihnachten","year":2026,"version":4,"status":"PUBLISHED","doors":[{"day":3,"status":"FILLED","reaction":null}]}
```

Die Widmung ist nullable und wird als Klartext übertragen. Auch diese `doors`-Liste ist hier abgekürzt; reale Antwort enthält alle 24 **ohne Inhalte**, jeweils mit optionaler Reaktion.

Erstöffnung:

```json
PUT /minadvent/shared/:token/doors/3
{"expectedVersion":4}
```

```json
{
  "day": 3,
  "status": "OPENED",
  "version": 5,
  "firstOpened": true,
  "text": "Schönen Dezember!\n\nEin Lied: https://example.org/song"
}
```

Bereits OPENED: bei **aktueller** Version `200`, `firstOpened:false` und denselben Text ohne Versionsänderung; bei **veralteter** Version ausnahmslos `409 VERSION_CONFLICT`, **kein** idempotenter Erfolg. Wiederansehen erfolgt über GET; GET liefert niemals Inhalt von FILLED/EMPTY.

Reaktion setzen oder entfernen:

```json
PUT /minadvent/shared/:token/doors/3/reaction
{"expectedVersion":5,"reaction":"❤️"}
```

```json
{ "day": 3, "reaction": "❤️", "version": 6 }
```

Nur `❤️`, `😍`, `😂`, `🥹`, `😭` oder `null` zum Entfernen sind zulässig. Die Mutation erfordert einen gültigen Shared Token, Status `PUBLISHED`, eine aktuelle globale Version und ein `OPENED`-Türchen. Eine unveränderte Auswahl ist idempotent und erhöht die Version nicht; andernfalls wird die Kalender-Version atomar genau einmal erhöht. Bei `ARCHIVED` bleibt die Reaktion über Shared-GET lesbar, ist aber nicht änderbar.

### 5.1.3 Fehlervertrag und Priorität

```json
{
  "statusCode": 409,
  "code": "VERSION_CONFLICT",
  "message": "Der Kalender wurde zwischenzeitlich geändert."
}
```

| HTTP | Fachcode (Beispiel)           | Fall                                                                               |
| ---- | ----------------------------- | ---------------------------------------------------------------------------------- |
| 409  | `VERSION_CONFLICT`            | Veraltete globale Version, auch bei OPENED und ARCHIVED; **Vorrang bei jedem PUT** |
| 409  | `CALENDAR_ARCHIVED`           | Mutationen am archivierten Kalender, einschließlich neuer Türchenöffnungen         |
| 409  | `INVALID_STATUS_TRANSITION`   | Unzulässiger manueller Kalenderstatuswechsel                                       |
| 409  | `DOOR_EMPTY`                  | Öffnen einer leeren Tür                                                            |
| 409  | `DOOR_NOT_YET_UNLOCKED`       | Öffnen vor dem ausgewählten Dezembertag                                            |
| 409  | `INVALID_CONTENT`             | Türchentext überschreitet die fachliche Längengrenze                               |
| 403 | `FORBIDDEN` | Fehlende Aktionsberechtigung bei berechtigt bekanntem Kalender |
| 400  | `INVALID_REQUEST`             | Struktureller Fehler, Tag außerhalb 1–24                                           |
| 404 | Neutraler Nichtverfügbarkeitscode (Shared Link: `SHARED_CALENDAR_UNAVAILABLE`) | Unbekannter, gelöschter oder nicht zugänglicher privater Kalender bzw. ungültiger, widerrufener oder ersetzter Token; keine Offenlegung geschützter Existenz |

Zugriffskontrolle und Tokenvalidität werden vorausgesetzt, bevor Informationen über die Ressource preisgegeben werden. **Bei vorhandenem Zugriff** prüft jeder PUT die erwartete Version vor sonstigen fachlichen Konflikten. `GET` ohne OPENED liefert keinen Türchentext (fachlicher 409, z. B. `DOOR_NOT_OPENED`). 403 ist ausdrücklich fehlender Aktionsberechtigung bei berechtigt bekannter Ressource vorbehalten, nicht fachlichen Sperren. Geschützte Existenz wird durch denselben neutralen 404 wie bei unbekanntem Kalender verborgen (MINFACTORY-ADR-013). Serverseitige Fehlerantworten dürfen keine Tokens, privaten Inhalte oder Existenzinformationen bei ungültigen Freigabelinks verraten.

### 5.1.4 Konflikt und atomare Mutationen

Bei `409 VERSION_CONFLICT`: Empfänger informiert; Übersicht erst nach ausdrücklicher Zustimmung nachladen. Wenn die angeklickte Tür inzwischen OPENED ist, deren Inhalt per **GET ohne Animation** abrufen; ist sie weiter FILLED, erst nach erneutem Klick PUT. **Keine automatischen PUT-Retries**. Bei Erstellerkonflikten Eingaben bis zur bestätigten Aktualisierung lokal bewahren. Jede Mutation prüft Version, Status und Türzustand **innerhalb derselben synchronisierten DB-Transaktion**; jede erfolgreiche Statusänderung und erste Öffnung erhöht die globale Version genau einmal. Ein Linkwiderruf darf gleichzeitig laufende PUTs nicht auf halb-gültigem Link fortsetzen.

Konkrete DTO-Klassennamen sind an etablierte Repo-Konventionen anzupassen; für OpenAPI werden die vorgesehenen Felder und Fehlermodelle vollständig annotiert.

---

## 5.2 Datenmodell und Migrationen

> **Soll-Konzept v1.0.0** · [Übersicht](README.md)

### 5.2.1 Relationales Modell (Vorschlag)

| Tabelle / Aggregat    | Wichtige Spalten                                                                                                                                                                                                                                                                                             | Integrität                                                                                                        |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| `minadvent_calendars` | `id UUID PK`, `owner_id` (bestehende minFactory-User-Relation), `year INT NOT NULL`, `title VARCHAR(50)`, `recipient_name VARCHAR(50)`, `dedication TEXT NULL`, `version INT/ BIGINT NOT NULL`, `status VARCHAR(10)` (`DRAFT`, `PUBLISHED`, `ARCHIVED`), `active_token` nullable, `created_at`, `updated_at` | Owner-FK, Index (owner,year), Status-/Tokeninvariante, maximal ein aktiver Token, Jahr nach Create unveränderlich |
| `minadvent_doors`     | `id UUID PK`, `calendar_id FK`, `day INT`, `status ENUM/VARCHAR`, `text LONGTEXT NOT NULL`, `opened_at DATETIME(3) NULL`, `reaction VARCHAR(10) NULL`                                                                                                                                                        | UNIQUE(calendar_id, day), CHECK day 1–24, pro Kalender genau 24 durch atomare Create-Transaktion                  |

Ein Türchen speichert seinen Text direkt; eine Türchen→Block-Beziehung, Inhaltstypen und Sortierpositionen existieren nicht mehr. `EMPTY` entspricht leerem beziehungsweise ausschließlich aus Whitespace bestehendem Text, `FILLED` nicht-leerem Text, `OPENED` behält den Text bei.

**Genau 24 Türen** entstehen zusammen mit dem Kalender in einer Transaktion. Bei Fehler wird alles zurückgerollt. Delete-Cascade: Kalender → Türchen; Accountlöschung entfernt sämtliche kalenderbezogenen Daten. Owner-FK an bestehende minFactory-Nutzeridentität anpassen, keine separate Empfängertabelle nötig.

Der Shared Token ist bewusst **im Klartext** gespeichert (vereinbarter Soll-Zustand, sicherheitssensibel). Er existiert in `PUBLISHED` und `ARCHIVED`; bei Widerruf wird er NULL, bei Neupublikation/Rotation atomar ersetzt. Ein einzelnes Tokenfeld am Kalender genügt: UNIQUE für nicht-null Token, keine Tokenhistorie nötig.

### 5.2.2 Globale Version und Zeitfelder

`version` wird beim Erstellen initialisiert (z. B. 1), bei **jeder tatsächlich erfolgreichen Mutation einmal** inkrementiert: Titel/Empfänger, kompletter Türcheninhalt, Reaktionsänderung, Kalenderstatusübergang, erste Öffnung und Veröffentlichungsaktionen. Kein eigener Versionswert für Türchen oder Link. Bloßer GET und erfolgreich wiederholter PUT auf OPENED mit **korrekter** Version verändern nichts. Eine unveränderte Reaktionsauswahl ist ebenfalls idempotent. Explizites Löschen prüft die erwartete Version; nach Löschung existiert kein Objekt zum Inkrementieren.

Der persistierte Status wechselt ausschließlich durch Erstelleraktionen. Eine neue versionierte Migration bildet bestehende Statuswerte `CLOSED` auf `ARCHIVED` ab und lässt alle übrigen Werte und Kalenderdaten unverändert; die Down-Migration bildet `ARCHIVED` zurück auf `CLOSED`. Der Statuswechsel `PUBLISHED ↔ ARCHIVED` behält den vorhandenen Token bei. Widerruf aus `PUBLISHED` setzt Status auf `DRAFT` und Token auf NULL.

Die nullable Widmungsspalte wird additiv migriert; bestehende Kalender erhalten `NULL`. Widmungstext bleibt Klartext und wird weder beim Speichern noch in Shared-Antworten als HTML interpretiert.

Zeitstempel `created_at` / `updated_at` UTC, keine einzelnen `openedAt`-Felder. Kalenderjahr ist ein fachliches Integerfeld und **kein** Datum, das beim Jahreswechsel geändert wird. Die lokale Berlin-Zeit wird zur Entscheidungszeit berechnet.

`opened_at` speichert ausschließlich den Zeitpunkt der letzten erfolgreichen Erstöffnung (UTC). Wiederholtes Ansehen ändert ihn nicht; `OPENED → FILLED` setzt ihn atomar auf NULL. Die Reaktion ist pro Türchen nullable; `OPENED → FILLED` setzt sie ebenfalls atomar auf NULL. Die additive Migration lässt Bestandswerte NULL. Owner- und Shared-DTOs geben die Reaktion aus; die Admin-Ansicht zeigt sie am Türchen. Der Öffnungszeitpunkt bleibt owner-only, wird minutengenau in `Europe/Berlin` dargestellt und kennzeichnet geöffnete Bestands-Türchen ohne Wert als „Öffnungszeitpunkt unbekannt“. Reaktionen und Öffnungszeitpunkte haben keine Historie.

### 5.2.3 TypeORM-/MariaDB-Migration

1. Als versionierte TypeORM-Migration die Tabellen, passenden FKs, Indizes, Constraints und Löschkaskaden anlegen; Schema nicht über `synchronize` ausliefern.
2. Es gelten die [plattformweiten Migrations- und Deploymentregeln](../minfactory/07-deployment-view.md); Schema-Synchronisierung ist in allen Umgebungen ausgeschlossen.
3. Eine versionierte Migration führt bestehende Inhalte je Türchen nach `position` geordnet mit Absatztrennung zusammen. Textformatierungen werden als Klartext mit Zeilenumbrüchen übernommen, Links als Titel und URL und Gutscheine als Titel und Beschreibung. Die Migration erhält Überlängen und Türchenzustände; anschließend wird die Blocktabelle entfernt.

4. Eine neue versionierte Migration ändert `CLOSED` verlustfrei zu `ARCHIVED`; ihre Down-Migration kehrt genau diese Zuordnung um. Historische Migrationen bleiben unverändert. Up-/Down-Anweisungen und betroffene Bestandsdaten prüfen; keine Migration-Unit-Tests anlegen, da TypeORM diese über die Migrations-Discovery laden kann.
5. FK-Löschkaskaden und die 24-Türchen-Transaktion mit Unit-Tests und gemocktem TypeORM-`QueryRunner`/`EntityManager` abdecken und gezielte manuelle Systemprüfungen gemäß [Plattform-Teststrategie](../minfactory/10-quality-requirements.md) durchführen.

---

## 5.3 Angular-Frontend

> **Soll-Konzept v1.0.0** · [Übersicht](README.md)

### 5.3.1 Integration und Routen

Neues lazy geladenes Angular-Standalone-Feature unter `client/src/app/features/`, in `APP_ROUTES` registriert. Technologiestack und Dependency-Versionen richten sich nach den [Plattformrandbedingungen](../minfactory/02-architecture-constraints.md) und den Paketkonfigurationen. Gemeinsame UI-Vorgaben siehe [minDesign](../../design/README.md).

Beispielrouten: `/minadvent` (authentifizierte Erstellerverwaltung), `/minadvent/calendars/new`, `/minadvent/calendars/:id`, `/minadvent/shared/:token` (anonym). Die Tokenroute darf nicht mit Auth-Guard gesperrt werden. Routebezeichner können an bestehende Angular-Konventionen angepasst werden.

### 5.3.2 Ersteller-Ansichten

- **Verwaltung:** aktive Kalender nach Jahr gruppiert, aktuelles Jahr zuerst und danach absteigend; archivierte Kalender erscheinen darunter separat nach Erstellungsdatum absteigend. Jeder Kalender zeigt Titel, Jahr und Status (`DRAFT`, `PUBLISHED`, `ARCHIVED`).
- **Create-Form:** Titel/Empfängername (je max. 50 Zeichen) und **Pflichtfeld Kalenderjahr**, initial aktuelles Jahr, Vergangenheit/Zukunft erlaubt.
- **Editor:** 24er-Raster mit `EMPTY`, `FILLED`, `OPENED`, „X von 24 Türchen befüllt“ und geöffneter Gesamtzahl. Jahr nur lesbar, Titel und Empfängername getrennt speicherbar; pro Türchen ein mehrzeiliges Textfeld mit maximal 512 Zeichen. Leere und Whitespace-only Inhalte gelten als `EMPTY`. Ein migrierter überlanger Text bleibt vollständig sichtbar und muss vor dem nächsten Speichern manuell gekürzt werden.
- **Speichern:** ein einzelner `PUT` speichert den Türchentext. Entwurfsdirty-State, Verlassenwarnung und Bestätigung vor Verwerfen.
- **Archiviert:** `ARCHIVED` sperrt Inhalte, Stammdaten und Freigabeänderungen. Wiederherstellen führt mit unverändertem Token zurück nach `PUBLISHED`; Löschen bleibt aktiv.
- **Freigabe:** ausdrückliche Veröffentlichung (auch leere Kalender), Kopieren und natives Teilen des Links, Widerruf, Rotation und Wiederveröffentlichung. Archivieren/Wiederherstellen erhält den aktiven Link. In `ARCHIVED` bleiben Freigabeänderungen gesperrt.
- **Löschen:** explizite Sicherheitsabfrage, danach Verwaltung aktualisieren.

### 5.3.3 Empfänger-Ansicht

- Anonymous Freigabelink, keine Anmeldung. Vor 1.12. des **ausgewählten Jahres** bei `PUBLISHED` nur Titel und Countdown; bei `ARCHIVED` stets das Raster mit lesbaren `OPENED`-Türchen.
- Kalenderüberblick enthält Status und Version, **keine Inhalte**. Geöffnete Türchen erhalten grüne, freigegebene ungeöffnete Türchen blaue und gesperrte Türchen gelbe Flächen und Status-Icons; eine gemeinsame Legende erklärt die Icons. `EMPTY` und `FILLED` sind vor dem Öffnen visuell sowie über zugängliche Beschriftungen nicht unterscheidbar. Zeitlich freigegebene leere Türchen zeigen beim Öffnen eine neutrale Rückmeldung.
- Während des 1.–24. Dezembers im Kalenderjahr wird bei `PUBLISHED` das heutige Türchen zusätzlich mit blauem Rahmen hervorgehoben und das aktuelle Datum unter dem Titel angezeigt; die Statusfläche bleibt dabei erhalten und weder Status noch Öffnungslogik ändern sich. Türchen außerhalb ihres Freigabetags und bei `ARCHIVED` sind gesperrt und optisch zurückgenommen.
- Nach erfolgreichem Erstöffnungs-`PUT` (nur `firstOpened: true`) kurze dezente Animation und Inhaltsdialog. Geöffnetes Türchen wiederansehen immer mit **GET ohne Animation**; der Dialog zeigt „Türchen N“, Klartext ohne eingabefeldähnlichen Rahmen und eine bestehende Schließen-Aktion, ohne Vor/Zurück-Navigation oder Fortschrittsanzeige. Eine gespeicherte Reaktion erscheint wie in der Erstellersicht oben links auf dem Türchen. Die fünf kompakten Reaktionsbuttons mit Auswahlzustand bleiben erhalten; Setzen, Ändern und Entfernen sind in `PUBLISHED` möglich, in `ARCHIVED` bleibt die Reaktion nur lesbar.
- Bei `409 VERSION_CONFLICT` zeigt UI Hinweis und lädt **erst nach ausdrücklicher Bestätigung** den Überblick neu. Tür inzwischen OPENED → GET; weiter FILLED → erneuter Klick erforderlich; kein stiller PUT-Retry. Trifft GET zwischenzeitlich auf wieder geschlossenes Türchen, keine alten Inhalte zeigen, Übersicht nach bestätigter Aktualisierung neu laden.
- Nach verlorener Öffnungsantwort oder Netzwerkausfall Zustand zunächst durch Übersicht feststellen; keine blinden Wiederholungen. `409`-Fehlercodes differenzieren fachliche Meldungen. Ungültige Links zeigen nur neutrale Nichtverfügbarkeit.

### 5.3.4 Technische Zustandsführung

Signals für kalenderlokalen Snapshot (`version`, `status`, `published`, Türenstatus) und Lade-/Fehlerzustände; Signal Forms für Entwürfe und Validierung. Aus OpenAPI generierte Services liefern bestehende RxJS Observables, bei Bedarf an der Konsumstelle in Signals umwandeln. Nach **jeder** bestätigten Mutation lokale globale Version aus Response übernehmen, nicht clientseitig schätzen; weder NgRx noch automatisches Polling oder automatische Netzwerk-Retries.

Bei Ersteller-409 lokale Entwürfe und Fokus erhalten, Dialog zur explizit bestätigten Aktualisierung/Verwerfung; nach Reload gegebenenfalls den Schreibschutz für `ARCHIVED` darstellen. Normale Aktionen haben Loading, Success, Error und Empty States. Im Layout berücksichtigen, dass ein veröffentlichter Kalender parallel vom Empfänger geändert werden kann.

### 5.3.5 Client-Generierung

Backend-Dekoratoren bilden sämtliche DTOs, Auth-Schemata und Fehlerresponses in Swagger/OpenAPI ab (`server/src/main.ts` exponiert `/openapi-json`). Aktualisiertes JSON in `client/openapi.json` übernehmen und **`npm --prefix client run api`** ausführen; Dateien in `client/src/app/core/generated/` niemals manuell ändern. Diese Dokumentation erstellt keine Clients.

Der API-Wechsel von `CLOSED`/`CALENDAR_CLOSED` zu `ARCHIVED`/`CALENDAR_ARCHIVED` ist nicht rückwärtskompatibel. Backend und Frontend müssen mit dem aktualisierten OpenAPI-Client koordiniert ausgeliefert werden; gemischte Versionen dürfen nicht als kompatibel vorausgesetzt werden.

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

| Baustein | Verantwortung |
| --- | --- |
| Ersteller-Ansichten | Kalenderliste, Anlage, Editor und Freigabeverwaltung |
| Empfänger-Ansicht | Linkgebundene Übersicht, Türchenöffnung, Inhaltsdialog und Reaktionen |
| Feature-Services | Kalender-Snapshot, Version, Lade- und Fehlerzustände, Koordination bestätigter Aktionen |
| REST-Datenzugriff | Kapselung der Ersteller- und Empfänger-Schnittstellen |

### 5.4.2 Backend

```mermaid
flowchart TD
    E["Geschützte Ersteller-Schnittstelle"] --> S["Kalender-Anwendungsfälle"]
    R["Öffentliche Empfänger-Schnittstelle"] --> S
    S --> D["Kalender-Aggregat mit 24 Türchen"]
    S --> P["Persistenz-Repository"]
    P --> DB[("Kalender- und Türchendaten")]
```

| Baustein | Verantwortung |
| --- | --- |
| Ersteller-Schnittstelle | Authentifizierte Kalenderverwaltung und Freigabe |
| Empfänger-Schnittstelle | Tokengebundene Lese- und Öffnungsaktionen sowie Reaktionen |
| Kalender-Anwendungsfälle | Eigentümer- und Tokenprüfung, Versionskontrolle, Transaktionskoordination |
| Kalender-Aggregat | Kalenderstatus, Türchenzustände und fachliche Datumsregeln |
| Persistenz-Repository | Laden und atomare Speicherung des Kalenderzustands |

Die konkreten Schnittstellen, Datenmodelle und Frontend-Vorgaben stehen in den vorangehenden Abschnitten; offene technische Festlegungen bleiben unverändert.
