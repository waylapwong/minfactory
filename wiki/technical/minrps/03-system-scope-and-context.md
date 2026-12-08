# 3. Kontextabgrenzung

## Fachlicher und technischer Kontext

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

## REST-Vertrag (Ziel)

Die bestehenden Operationen und Pfade bleiben erhalten. Änderungen an DTOs und dokumentierten Fehlern werden über Swagger/OpenAPI und die bestehende Generierung übernommen.

| Methode und Pfad         | Eingabe     | Erfolg                         | Fachliche Ablehnung              |
| ------------------------ | ----------- | ------------------------------ | -------------------------------- |
| GET /minrps/games        | Keine       | 200, vollständige Liste        | —                                |
| GET /minrps/games/:id    | UUID        | 200, einzelner Eintrag         | 404 unbekannt                    |
| POST /minrps/games       | name        | 201, neuer Eintrag             | 400 ungültig, 409 Namenskonflikt |
| DELETE /minrps/games/:id | UUID        | 204                            | 404 unbekannt, 409 nicht leer    |
| POST /minrps/play        | player1Move | 201, beide Gesten und Ergebnis | 400 ungültiger Zug               |
| GET /health              | Keine       | 200, Backend erreichbar        | Technischer Fehler               |

Spielübersichtseinträge enthalten ID, Name, Erstellungszeitpunkt, Anzahl belegter Spielerplätze (0–2) und Zuschaueranzahl. Keine Teilnehmeridentitäten oder Gesten. Bei DELETE-Konflikt wegen Belegung wird der betroffene Eintrag über GET nachgeladen; bei 404 wird er entfernt. Schlägt das Nachladen technisch fehl, bleibt der letzte Stand als solcher erkennbar und manuelle Aktualisierung ist möglich. Unbekannte Ausgänge von Schreiboperationen folgen Kapitel 6.

REST verwendet die bestehenden Request-ID-, DTO- und Fehlerkonventionen. Der Health-Endpunkt ist eine geplante gemeinsame, öffentliche, zustandslose Erreichbarkeitsprüfung ohne Datenbankzugriff und ohne Spielzug.

## Socket.IO-Vertrag (Ziel)

Namespace /minrps. Eine Verbindung besitzt genau eine serverseitig erzeugte Teilnehmer-ID und höchstens eine aktive Spielzuordnung. Kein Command vertraut einer vom Client übermittelten Teilnehmer-ID. Die folgenden Bezeichnungen sind logische Vertragsnamen; bestehende Event-Namenskonventionen werden fortgeführt (neue Namen sind hier als Zielvorschläge beschrieben).

| Command              | Payload                        | Wirkung bei Erfolg                                      |
| -------------------- | ------------------------------ | ------------------------------------------------------- |
| minrps.match.join    | matchId (UUID)                 | Existierendes Spiel als Zuschauer betreten              |
| minrps.match.seat    | seat (1 oder 2)                | Freien Platz einnehmen                                  |
| minrps.match.release | Keine                          | Eigenen Platz freigeben, Zuschauer bleiben              |
| minrps.match.play    | move, encounterId, roundNumber | Eigenen Zug genau einmal bestätigen                     |
| minrps.match.sync    | Keine                          | Aktuellen zulässigen Snapshot an den Anfragenden senden |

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

### Snapshot-Vertrag

| Feldgruppe  | Inhalt                                                                                           |
| ----------- | ------------------------------------------------------------------------------------------------ |
| Kontext     | Spiel-ID, eigene Rolle bzw. eigener Platz, optional eigene Teilnehmer-ID                         |
| Belegung    | Spielerplätze 1/2 belegt oder frei, Zuschaueranzahl                                              |
| Runde       | Phase WAITING / PLAYING / RESULT, Begegnungs-ID und Rundennummer (in WAITING nicht gesetzt)      |
| Bestätigung | Bestätigungsstatus für beide Plätze                                                              |
| Gesten      | Vor RESULT ausschließlich eigene bestätigte Geste; in RESULT beide Gesten; sonst nicht vorhanden |
| Ergebnis    | Neutraler Gewinnerplatz oder Unentschieden in RESULT                                             |
| Historie    | Bis zu zehn neutrale Ergebnisse, ältestes zuerst, keine Gesten oder Zeitpunkte                   |

Keine Zuschauerliste, keine vollständigen internen Domain-Objekte, keine verborgenen gegnerischen Gesten, keine zusätzliche Zustandsversion oder Ergebnis-Restzeit. Perspektivische Darstellung ist Aufgabe des Frontends. Jeder Snapshot ersetzt den vorherigen gültigen Zustand vollständig. Fehler-ACKs und Sync unterliegen denselben Geheimhaltungsregeln.
