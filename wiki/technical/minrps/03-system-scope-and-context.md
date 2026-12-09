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

minRPS ist ein isoliertes Feature der Plattform, kein eigener Deployment-Service. minRobo ist serverseitige Spiellogik, kein externer Dienst. Firebase-Authentifizierung ist bei zulässigem öffentlichem Zugriff keine Voraussetzung; bei eingeschränktem Plattformzugriff gelten die gemeinsamen Berechtigungsregeln. Die Plattformmechanismen für Routing, API-Zugriff, Logging und UI bleiben maßgeblich.

## 3.2 REST-Vertrag (Ziel)

Die aufgeführten Operationen und Pfade bilden den REST-Vertrag. DTOs und Fehlerantworten werden über den [plattformweiten OpenAPI-Vertrag](../minfactory/08-crosscutting-concepts.md) beschrieben.

| Methode und Pfad         | Eingabe                      | Erfolg                         | Fachliche Ablehnung                              |
| ------------------------ | ---------------------------- | ------------------------------ | ------------------------------------------------ |
| GET /minrps/games        | Keine                        | 200, vollständige Liste        | —                                                |
| GET /minrps/games/:id    | UUID                         | 200, einzelner Eintrag         | 404 unbekannt                                    |
| POST /minrps/games       | name                         | 201, neuer Eintrag             | 400 ungültig, 409 Namenskonflikt                 |
| DELETE /minrps/games/:id | UUID | 204                            | 404 unbekannt, 409 nicht leer |
| POST /minrps/play        | player1Move                  | 201, beide Gesten und Ergebnis | 400 ungültiger Zug                               |
| GET /health              | Keine                        | 200, Backend erreichbar        | Technischer Fehler                               |

Spielübersichtseinträge enthalten ID, Name, Erstellungszeitpunkt, Anzahl belegter Spielerplätze (0–2), Zuschaueranzahl. Keine Teilnehmeridentitäten oder Gesten. Bei zustandsbedingter Löschablehnung (Belegung oder 404) Hinweis ohne eigenen Löscherfolg; gesamte Übersicht nur auf ausdrückliche Nutzeraktion neu laden. Erstellung und Löschung bis erfolgreichem Laden sperren. Ein Ladefehler führt zum seitenweiten Fehlerzustand. Unbekannte Ausgänge von Schreiboperationen folgen Kapitel 6.

REST verwendet die plattformweiten Request-ID-, DTO- und Fehlerkonventionen. Der [gemeinsame Health-Endpunkt](../minfactory/07-deployment-view.md#74-betrieb-und-wiederherstellung) dient der öffentlichen, zustandslosen Erreichbarkeitsprüfung ohne Datenbankzugriff und ohne Spielzug.

## 3.3 Socket.IO-Vertrag (Ziel)

Namespace /minrps. Eine Verbindung besitzt genau eine serverseitig erzeugte Teilnehmer-ID und höchstens eine aktive Spielzuordnung. Kein Command vertraut einer vom Client übermittelten Teilnehmer-ID. Die folgenden Namen sind verbindlich gemäß dem gemeinsamen Socket-Vertrag.

| Command              | Payload                                         | Wirkung bei Erfolg                                      |
| -------------------- | ----------------------------------------------- | ------------------------------------------------------- |
| minrps.match.join    | matchId (UUID)                                  | Existierendes Spiel als Zuschauer betreten              |
| minrps.match.seat    | seat (1 oder 2)                | Freien Platz einnehmen                                  |
| minrps.match.release | keine                                            | Eigenen Platz freigeben, Zuschauer bleiben              |
| minrps.match.play    | move, encounterId, roundNumber | Eigenen Zug genau einmal bestätigen                     |
| minrps.match.sync    | Keine                                           | Aktuellen zulässigen Snapshot an den Anfragenden senden |

Kein separates Leave-Command; Disconnect beendet die Teilnahme. Die Zuordnung zu Spiel und Akteur wird nach Join ausschließlich aus dem serverseitigen Verbindungskontext abgeleitet. Gesten sind rock, paper oder scissors; none ist kein gültiger Command-Wert. Jeder Command erhält den typisierten Plattform-ACK. Join und Sync liefern im Erfolgs-ACK `data` mit vollständigem empfängerbezogenem Snapshot; Seat, Release und Play liefern Erfolg ohne fachliche Daten. `minrps.match.updated` überträgt vollständige reguläre Snapshots. Kein Connected-Event. Join-ACK ist initialer Zustand; Sync-ACK ist ausdrücklich angeforderter Zustand. Alle fünf Commands tragen die gemeinsame Korrelations-ID (UUID), die keine fachliche Ressourcenversion ist. `matchId` und `encounterId` sind UUID-Strings, `seat` ist 1 oder 2, `roundNumber` positive Ganzzahl, `move` ist rock/paper/scissors. Release und Sync haben keine fachliche Payload.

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
| Kontext     | Spiel-ID und eigener Platz (null für Zuschauer)           |
| Belegung    | Spielerplätze 1/2 belegt oder frei, Zuschaueranzahl                                              |
| Runde       | Phase WAITING / PLAYING / RESULT, Begegnungs-ID und Rundennummer (in WAITING null)      |
| Bestätigung | Bestätigungsstatus für beide Plätze                                                              |
| Gesten      | Vor RESULT ausschließlich eigene bestätigte Geste; in RESULT beide Gesten; sonst nicht vorhanden |
| Ergebnis    | Neutraler Gewinnerplatz oder Unentschieden in RESULT                                             |
| Historie    | Bis zu zehn neutrale Ergebnisse, ältestes zuerst, keine Gesten oder Zeitpunkte                   |

Keine Zuschauerliste, keine vollständigen internen Domain-Objekte, keine verborgenen gegnerischen Gesten, keine Ergebnis-Restzeit. Perspektivische Darstellung ist Aufgabe des Frontends. Jeder Snapshot ersetzt den vorherigen gültigen Zustand vollständig. Fehler-ACKs und Sync unterliegen denselben Geheimhaltungsregeln.

minRPS verwendet keine REST- oder Socket-Ressourcenversionen. DELETE prüft Spielidentität, Existenz und tatsächliche Leere atomar unter der gemeinsamen Spiel-ID-Sperre. Zwischenzeitliche Belegung ist unerheblich, wenn das Spiel beim Löschen leer ist. Join, Seat, Release, Play, Disconnect, Timer und Sync verwenden dieselbe Konsistenzgrenze. Begegnungs-ID und Rundennummer schützen vor verspäteten Spielzügen. Bei jeder serverseitigen Play-Ablehnung sowie zustandsbedingter Ablehnung anderer Commands oder unklarem Ausgang ist manuelle Zustandsabfrage erforderlich.

Für alle Zugangswege gelten die Plattform-Zugriffs- und Lebenszyklusregeln. Teilnahme ist accountunabhängig; Änderungen von Sitzung, Rolle oder Profil dürfen einen weiterhin berechtigten Teilnehmer nicht trennen, solange die Spielansicht erhalten bleibt. Entfällt die Berechtigung, Teilnahme beenden und Plattform-Fehler-/Navigationsregeln anwenden.

**Snapshot-Felder:** `matchId: UUID`, `ownSeat: 1 | 2 | null` (null = Zuschauer), `seats` als genau zwei Einträge in Reihenfolge Spieler 1, Spieler 2 mit `occupied: boolean`, `confirmed: boolean` und optional `move: rock | paper | scissors` gemäß Projektion, `spectatorCount: nonnegative integer`, `phase: WAITING | PLAYING | RESULT`, `encounterId: UUID | null`, `roundNumber: positive integer | null`, `result: 1 | 2 | draw | null`, `history: (1 | 2 | draw)[]` (maximal zehn). In WAITING encounterId, roundNumber und result null, history leer, confirmed false und move nicht vorhanden; in PLAYING Ergebnis null; in RESULT beide bestätigten Gesten und Ergebnis. Keine fremden verdeckten Gesten oder Teilnehmer-IDs. Keine Restzeit. Alle Felder außer `move` erforderlich. Plattform-Auth-Kontext und technische SHA-/Korrelationsinformationen gemäß Plattformvertrag, keine fachliche Identität daraus ableiten.

**Fehler:** `MINRPS_MATCH_NOT_FOUND` (Join: Spielmetadaten fehlen; Sync: aktive Spielzuordnung fehlt), `MINRPS_ALREADY_JOINED`, `MINRPS_JOIN_PENDING`, `MINRPS_NOT_JOINED`, `MINRPS_SEAT_OCCUPIED`, `MINRPS_INVALID_ROLE`, `MINRPS_INVALID_PHASE`, `MINRPS_STALE_ROUND`, `MINRPS_ALREADY_CONFIRMED`, `MINRPS_GAME_NOT_EMPTY`, `MINRPS_NAME_CONFLICT`. Strukturelle Validierung, Zugriff und Kompatibilität nutzen gemeinsame Plattformcodes. Explizite fachliche Ablehnungen haben keine Mutation; Rollen-/Phasen-/Platz-/Rundenkonflikte erfordern Sync, jede Play-Ablehnung ohnehin. Verlorener Zugriff führt zur Beendigung statt Sync. Unklassifizierbare Fehler gelten als unbekannter Ausgang. REST-404/409 bei Löschung erfordern manuelle Listenaktualisierung.
