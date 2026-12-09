# 3. Kontextabgrenzung

## Inhaltsverzeichnis

- [3.1 Fachlicher und technischer Kontext](#31-fachlicher-und-technischer-kontext)
- [3.2 REST-Vertrag (Ziel)](#32-rest-vertrag-ziel)
- [3.3 Socket.IO-Vertrag (Ziel)](#33-socketio-vertrag-ziel)
  - [3.3.1 Snapshot-Vertrag](#331-snapshot-vertrag)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/03-system-scope-and-context.md).

## 3.1 Fachlicher und technischer Kontext

```mermaid
flowchart LR
    U["Spieler / Zuschauer"] --> B["Browser: minFactory / minRPS"]
    B -->|"HTTPS REST"| API["NestJS REST API"]
    B <-->|"Socket.IO über TLS"| GW["minRPS Gateway"]
    API --> S["minRPS Services"]
    GW --> S
    S --> DB[("MariaDB: Spielmetadaten")]
    S --> M[("Flüchtiger Match-Zustand")]
    B --> H["Gemeinsamer minFactory Health-Endpunkt"]
```

minRPS ist ein isoliertes Feature der Plattform, kein eigener Deployment-Service. minRobo ist serverseitige Spiellogik, kein externer Dienst. Firebase-Authentifizierung ist keine Voraussetzung für minRPS. Die Plattformmechanismen für Routing, API-Zugriff, Logging und UI bleiben maßgeblich.

## 3.2 REST-Vertrag (Ziel)

Die aufgeführten Operationen und Pfade bilden den REST-Vertrag. DTOs und Fehlerantworten werden über den [plattformweiten OpenAPI-Vertrag](../minfactory/08-crosscutting-concepts.md) beschrieben.

| Methode und Pfad         | Eingabe                      | Erfolg                         | Fachliche Ablehnung                              |
| ------------------------ | ---------------------------- | ------------------------------ | ------------------------------------------------ |
| GET /minrps/games        | Keine                        | 200, vollständige Liste        | —                                                |
| GET /minrps/games/:id    | UUID                         | 200, einzelner Eintrag         | 404 unbekannt                                    |
| POST /minrps/games       | name                         | 201, neuer Eintrag             | 400 ungültig, 409 Namenskonflikt                 |
| DELETE /minrps/games/:id | UUID, erwartete Spielversion | 204                            | 404 unbekannt, 409 nicht leer / Versionskonflikt |
| POST /minrps/play        | player1Move                  | 201, beide Gesten und Ergebnis | 400 ungültiger Zug                               |
| GET /health              | Keine                        | 200, Backend erreichbar        | Technischer Fehler                               |

Spielübersichtseinträge enthalten ID, Name, Erstellungszeitpunkt, Anzahl belegter Spielerplätze (0–2), Zuschaueranzahl und Spielversion. Keine Teilnehmeridentitäten oder Gesten. Bei eindeutig abgelehnter Löschung wegen Belegung darf die Fehlerantwort den aktuellen zulässigen Eintrag enthalten; bei Versionskonflikt wird der Eintrag erst auf ausdrückliche Nutzeraktion neu geladen. Bei 404 wird er entfernt. Ein Ladefehler führt zum seitenweiten Fehlerzustand. Unbekannte Ausgänge von Schreiboperationen folgen Kapitel 6.

REST verwendet die plattformweiten Request-ID-, DTO- und Fehlerkonventionen. Der [gemeinsame Health-Endpunkt](../minfactory/07-deployment-view.md#74-betrieb-und-wiederherstellung) dient der öffentlichen, zustandslosen Erreichbarkeitsprüfung ohne Datenbankzugriff und ohne Spielzug.

## 3.3 Socket.IO-Vertrag (Ziel)

Namespace /minrps. Eine Verbindung besitzt genau eine serverseitig erzeugte Teilnehmer-ID und höchstens eine aktive Spielzuordnung. Kein Command vertraut einer vom Client übermittelten Teilnehmer-ID. Die folgenden Bezeichnungen sind logische Vertragsnamen; konkrete Event-Namen folgen den Plattformkonventionen und sind noch nicht abschließend festgelegt (MINRPS-O-003).

| Command              | Payload                                         | Wirkung bei Erfolg                                      |
| -------------------- | ----------------------------------------------- | ------------------------------------------------------- |
| minrps.match.join    | matchId (UUID)                                  | Existierendes Spiel als Zuschauer betreten              |
| minrps.match.seat    | seat (1 oder 2), expectedVersion                | Freien Platz einnehmen                                  |
| minrps.match.release | expectedVersion                                 | Eigenen Platz freigeben, Zuschauer bleiben              |
| minrps.match.play    | move, encounterId, roundNumber, expectedVersion | Eigenen Zug genau einmal bestätigen                     |
| minrps.match.sync    | Keine                                           | Aktuellen zulässigen Snapshot an den Anfragenden senden |

Kein separates Leave-Command; Disconnect beendet die Teilnahme. Die Zuordnung zu Spiel und Akteur wird nach Join ausschließlich aus dem serverseitigen Verbindungskontext abgeleitet. Gesten sind rock, paper oder scissors; none ist kein gültiger Command-Wert. Jeder Command erhält ein natives Socket.IO-Acknowledgement mit eindeutigem Erfolg oder Fehlercode (ggf. sichere Zusatzinformationen). Der fachliche Zustand wird separat als vollständiges Event übertragen. Ein Connected-Event kann die eigene serverseitige Teilnehmer-ID mitteilen; es ersetzt keine Join-Bestätigung.

```mermaid
flowchart LR
    C["Socket-Client"] -->|"Join: Spiel-ID"| G["Gateway"]
    C -->|"Seat / Release / Play / Sync"| G
    G -->|"ACK: Erfolg oder Fehler"| C
    G --> S["Multiplayer-Service"]
    S --> E["Geordneter Zustandsstream"]
    E --> G
    G --> P["Empfängerprojektion"]
    P -->|"Updated: vollständiger erlaubter Snapshot"| C
```

### 3.3.1 Snapshot-Vertrag

| Feldgruppe  | Inhalt                                                                                           |
| ----------- | ------------------------------------------------------------------------------------------------ |
| Kontext     | Spiel-ID, Spielversion, eigene Rolle bzw. eigener Platz, optional eigene Teilnehmer-ID           |
| Belegung    | Spielerplätze 1/2 belegt oder frei, Zuschaueranzahl                                              |
| Runde       | Phase WAITING / PLAYING / RESULT, Begegnungs-ID und Rundennummer (in WAITING nicht gesetzt)      |
| Bestätigung | Bestätigungsstatus für beide Plätze                                                              |
| Gesten      | Vor RESULT ausschließlich eigene bestätigte Geste; in RESULT beide Gesten; sonst nicht vorhanden |
| Ergebnis    | Neutraler Gewinnerplatz oder Unentschieden in RESULT                                             |
| Historie    | Bis zu zehn neutrale Ergebnisse, ältestes zuerst, keine Gesten oder Zeitpunkte                   |

Keine Zuschauerliste, keine vollständigen internen Domain-Objekte, keine verborgenen gegnerischen Gesten, keine Ergebnis-Restzeit. Perspektivische Darstellung ist Aufgabe des Frontends. Jeder Snapshot ersetzt den vorherigen gültigen Zustand vollständig. Fehler-ACKs und Sync unterliegen denselben Geheimhaltungsregeln.

Die Spielversion ist gemäß MINFACTORY-ADR-015 eine serverseitig vergebene, monoton steigende Ganzzahl (`version`). Auch bei Entfernen und Neuerzeugen des flüchtigen Matches oder einem Neustart darf eine alte Version nicht erneut gültig werden. Zum Vergabeverfahren siehe MINRPS-O-001. Sie ist für REST-Übersicht und Socket-Snapshot desselben Spiels identisch. Jede erfolgreiche Änderung von Belegung, Teilnahme, Bestätigung, Begegnung oder Runde erhöht die Version genau einmal; lesende Anfragen und abgelehnte Aktionen verändern sie nicht. Die erwartete Version von DELETE, Seat, Release und Play wird unter derselben Spiel-ID-Sperre wie die fachliche Mutation geprüft; veraltete Versionen werden ohne Mutation abgelehnt. Join ist eine eigenständige Aufnahme ohne vorausgesetzten Snapshot und prüft Existenz und Teilnahme atomar. Disconnect und Timer sind serverseitige Ereignisse mit eigener Kontextprüfung. Ein Versionskonflikt erfordert Hinweis und ausdrückliches Neuladen; die ursprüngliche Mutation wird nicht automatisch wiederholt. Begegnungs-ID und Rundennummer bleiben zusätzlich zur Versionsprüfung erforderlich.
