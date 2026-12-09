# 3. Kontextabgrenzung

## Inhaltsverzeichnis

- [3.1 REST-API-Vertrag](#31-rest-api-vertrag)
  - [3.1.1 Endpunkte](#311-endpunkte)
  - [3.1.2 DTOs und Beispiel-Payloads](#312-dtos-und-beispiel-payloads)
  - [3.1.3 Fehlervertrag und Priorität](#313-fehlervertrag-und-priorität)
  - [3.1.4 Konflikt und atomare Mutationen](#314-konflikt-und-atomare-mutationen)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/03-system-scope-and-context.md).

## 3.1 REST-API-Vertrag

> API-Vertrag. [Übersicht](README.md). DTO-Beispiele zeigen den fachlichen Kern.

### 3.1.1 Endpunkte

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
| DELETE  | `/minadvent/calendars/:id`                     | Ersteller         | Endgültig löschen mit erwarteter Version gemäß MINADVENT-REQ-022                  |
| GET     | `/minadvent/shared/:token`                     | Anonym + Token    | Metadaten, Status, Version und Türstatus, kein Türchentext                        |
| GET     | `/minadvent/shared/:token/doors/:day`          | Anonym + Token    | Türchentext ausschließlich falls aktuell OPENED, keine Mutation                   |
| PUT     | `/minadvent/shared/:token/doors/:day`          | Anonym + Token    | Erste Öffnung, `expectedVersion`, bei Erfolg `firstOpened`                        |
| PUT     | `/minadvent/shared/:token/doors/:day/reaction` | Anonym + Token    | Reaktion setzen, ändern oder mit `null` entfernen; `expectedVersion`              |

Authentifizierte Ersteller-Routen verwenden vorhandene Firebase/minFactory-Guards und prüfen Eigentümerschaft serverseitig. Öffentliche Shared-Routen erfordern keinen Login. Erfolgsantworten mutierender Operationen enthalten Status und aktuelle globale Version.

### 3.1.2 DTOs und Beispiel-Payloads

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

Die `doors`-Liste enthält in echten Antworten alle 24 Positionen (hier aus Platzgründen gekürzt). `year` ist nie Teil eines Update-DTOs. Beispiel separate Stammdatenaktualisierung:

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

Die Widmung ist nullable und wird als Klartext übertragen. Auch diese `doors`-Liste ist hier abgekürzt; reale Antwort enthält alle 24 ohne Inhalte, jeweils mit optionaler Reaktion.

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

Bereits OPENED: bei aktueller Version `200`, `firstOpened:false` und denselben Text ohne Versionsänderung; bei veralteter Version ausnahmslos `409 VERSION_CONFLICT`, kein idempotenter Erfolg. Wiederansehen erfolgt über GET; GET liefert niemals Inhalt von FILLED/EMPTY.

Reaktion setzen oder entfernen:

```json
PUT /minadvent/shared/:token/doors/3/reaction
{"expectedVersion":5,"reaction":"❤️"}
```

```json
{ "day": 3, "reaction": "❤️", "version": 6 }
```

Nur `❤️`, `😍`, `😂`, `🥹`, `😭` oder `null` zum Entfernen sind zulässig. Die Mutation erfordert einen gültigen Shared Token, Status `PUBLISHED`, eine aktuelle globale Version und ein `OPENED`-Türchen. Eine unveränderte Auswahl ist idempotent und erhöht die Version nicht; andernfalls wird die Kalender-Version atomar genau einmal erhöht. Bei `ARCHIVED` bleibt die Reaktion über Shared-GET lesbar, ist aber nicht änderbar.

### 3.1.3 Fehlervertrag und Priorität

Es gilt der gemeinsame Fehlervertrag gemäß MINFACTORY-ADR-013 und [Plattform-REST-Vertrag](../minfactory/08-crosscutting-concepts.md#84-rest-und-openapi). Die folgenden Zuordnungen konkretisieren die Kalenderdomäne.

| HTTP | Fachcode (Beispiel)                                                            | Fall                                                                                                                                                         |
| ---- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 409  | `VERSION_CONFLICT`                                                             | Veraltete globale Version, auch bei OPENED und ARCHIVED; Vorrang bei jedem PUT                                                                               |
| 409  | `CALENDAR_ARCHIVED`                                                            | Mutationen am archivierten Kalender, einschließlich neuer Türchenöffnungen                                                                                   |
| 409  | `INVALID_STATUS_TRANSITION`                                                    | Unzulässiger manueller Kalenderstatuswechsel                                                                                                                 |
| 409  | `DOOR_EMPTY`                                                                   | Öffnen einer leeren Tür                                                                                                                                      |
| 409  | `DOOR_NOT_YET_UNLOCKED`                                                        | Öffnen vor dem ausgewählten Dezembertag                                                                                                                      |
| 409  | `INVALID_CONTENT`                                                              | Türchentext überschreitet die fachliche Längengrenze                                                                                                         |
| 403  | `FORBIDDEN`                                                                    | Fehlende Aktionsberechtigung bei berechtigt bekanntem Kalender                                                                                               |
| 400  | `INVALID_REQUEST`                                                              | Struktureller Fehler, Tag außerhalb 1–24                                                                                                                     |
| 404  | Neutraler Nichtverfügbarkeitscode (Shared Link: `SHARED_CALENDAR_UNAVAILABLE`) | Unbekannter, gelöschter oder nicht zugänglicher privater Kalender bzw. ungültiger, widerrufener oder ersetzter Token; keine Offenlegung geschützter Existenz |

Zugriffskontrolle und Tokenvalidität werden vorausgesetzt, bevor Informationen über die Ressource preisgegeben werden. Bei vorhandenem Zugriff prüft jeder PUT die erwartete Version vor sonstigen fachlichen Konflikten. `GET` ohne OPENED liefert keinen Türchentext (fachlicher 409, z. B. `DOOR_NOT_OPENED`). Die Zuordnung von Berechtigungs- und Existenzfehlern folgt MINFACTORY-ADR-013. Fachliche Sperren verwenden `409`, nicht `422`. Inhalts- und Feldvalidierung verwenden `409`; strukturell ungültige Requests verwenden `400`. Serverseitige Fehlerantworten dürfen keine Tokens, privaten Inhalte oder Existenzinformationen bei ungültigen Freigabelinks verraten.

### 3.1.4 Konflikt und atomare Mutationen

Bei `409 VERSION_CONFLICT`: Empfänger informiert; Übersicht erst nach ausdrücklicher Zustimmung nachladen. Wenn die angeklickte Tür inzwischen OPENED ist, deren Inhalt per GET abrufen; ist sie weiter FILLED, erst nach erneut ausdrücklich ausgelöster Öffnung PUT. Wiederholungen folgen MINFACTORY-ADR-013. Bei Erstellerkonflikten Eingaben bis zur bestätigten Aktualisierung lokal bewahren. Jede Mutation prüft Version, Status und Türzustand innerhalb derselben synchronisierten DB-Transaktion; jede erfolgreiche Statusänderung und erste Öffnung erhöht die globale Version genau einmal. Ein Linkwiderruf darf gleichzeitig laufende PUTs nicht auf halb-gültigem Link fortsetzen.

DTO-Bezeichner gemäß MINADVENT-O-001; OpenAPI gemäß [Plattformvertrag](../minfactory/08-crosscutting-concepts.md#84-rest-und-openapi).

---
