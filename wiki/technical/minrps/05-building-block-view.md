# 5. Bausteinsicht

## Inhaltsverzeichnis

- [5.1 Frontend](#51-frontend)
- [5.2 Backend](#52-backend)
- [5.3 Logisches Datenmodell](#53-logisches-datenmodell)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/05-building-block-view.md).

## 5.1 Frontend

Referenzstruktur: [client/src/app/features/minrps](../../../client/src/app/features/minrps).

```mermaid
flowchart TD
    Routes["Lazy Feature-Routes"] --> Home["Home"]
    Routes --> Overview["Overview"]
    Routes --> SP["Singleplayer"]
    Routes --> MP["Multiplayer"]
    Overview --> GS["MinRpsGameService"]
    MP --> MS["MinRpsMultiplayerService"]
    SP --> SS["MinRpsSingleplayerService"]
    GS --> GR["Game Repository"]
    SS --> PR["Play Repository"]
    MS --> SR["Socket Repository"]
    GS --> VM["Mapper / computed ViewModels"]
    SS --> VM
    MS --> VM
    GR --> API["Generierter OpenAPI-Client"]
    PR --> API
    SR --> Socket["Socket.IO-Client"]
    SP --> Guard["Shared leaveGameGuard"]
    MP --> Guard
```

| Baustein            | Verantwortung                                                                                                     |
| ------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Pages / Components  | Darstellung, Nutzerinteraktion, Bestätigungen, minDesign-Zustände                                                 |
| GameService         | Übersichtscache, Suche, Filter, Sortierung, zentraler REST-Verarbeitungszustand und Fehlerbehandlung              |
| SingleplayerService | Lokale Gestenauswahl, Begegnung, Runde, Versuch, Ergebnisphase, Historie, Verfügbarkeit                           |
| MultiplayerService  | Verbindungs- und Join-Lifecycle, Snapshot, lokale Gestenauswahl, ACK/Sync, ausstehende Aktionen, Rollen-ViewModel |
| Repositories        | HTTP über generierte Services bzw. Socket.IO kapseln; Timeout und kontrollierter Lifecycle                        |
| Mapper              | DTO/Event zu Domain; Domain zu DTO/ViewModel gemäß Repository-Konventionen                                        |
| Shared Guard        | Bestätigung bei Verlassen aktiver Spielansichten                                                                  |

Root-Services bleiben bestehen. Veränderbarer State ist privat, öffentliche Signals readonly oder computed. Initialisierung und Reset sind explizit und invalidieren ausstehende Requests, Timer und Listener. Suche und Filter bleiben innerhalb des Multiplayer-Bereichs erhalten; beim Verlassen oder Reload werden sie zurückgesetzt. Komponenten verwenden keine direkten generierten API-Aufrufe.

## 5.2 Backend

Referenzstruktur: [server/src/features/minrps](../../../server/src/features/minrps).

```mermaid
flowchart TD
    Mod["MinRpsModule"] --> GC["Game Controller"]
    Mod --> SC["Singleplayer Controller"]
    Mod --> GW["Gateway"]
    GC --> GS["Game Service"]
    SC --> SS["Singleplayer Service"]
    GW --> MS["Multiplayer Service"]
    GS --> GR["Game Repository / TypeORM"]
    GS --> MR["Match Repository"]
    MS --> GR
    MS --> MR
    GS --> L["Gemeinsame Spiel-ID-Sperre"]
    MS --> L
    MS --> T["Runden-Timer"]
    MS --> D["Match Domain"]
    SS --> R["Reine Ergebnisregel"]
    D --> R
    MS --> E["Zustandsstream"]
    E --> GW
    GW --> P["Projektionsservice"]
    GR --> DB[("minrps_games")]
    MR --> RAM[("Map nach Spiel-ID")]
```

| Baustein                  | Verantwortung                                                                                                                                   |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Game Controller / Service | Validierung, öffentliche CRUD-Anwendungsfälle, Metadaten plus Live-Belegung, Konflikte                                                          |
| Game Repository           | TypeORM-Persistenzzugriff; keine Match-Logik                                                                                                    |
| Singleplayer Service      | Gleichverteilte, unabhängige minRobo-Geste wählen und gemeinsame Ergebnisregel aufrufen; zustandslos                                            |
| Multiplayer Service       | Teilnahme, Rollen, Runden, Timer, Sperren, Zustandsänderungen und lesender Sync                                                                 |
| Match Repository          | Flüchtige Matches nach Spiel-ID; kein Match bei null Teilnehmern                                                                                |
| Match Domain              | Invarianten und Zustandsübergänge ohne Framework-/Transportabhängigkeit                                                                         |
| Ergebnisregel             | Reine deterministische Funktion für alle neun gültigen Gestenkombinationen                                                                      |
| Projektionsservice        | Einziger ausgehender Multiplayer-Zustandsmapper mit empfängerabhängiger Sichtbarkeit                                                            |
| Gateway                   | DTO-/Command-Validierung anbinden, Socket-Kontext und Rooms verwalten, Service aufrufen, ACK und Events versenden; keine Spielregeln oder Timer |

Native Socket.IO-Rooms sind die Transportmitgliedschaft. Typisiertes socket.data enthält playerId und matchId (anfangs null); die Rolle liegt ausschließlich in der Match-Domain. Ein optionaler schlanker Room-Adapter darf native Operationen kapseln, aber keinen zweiten Mitgliederbestand führen. Separate Player-ID- und Room-Maps sind für minRPS nicht vorgesehen. Dies entspricht MINFACTORY-ADR-011 und den plattformweiten Socket.IO-Konventionen.

## 5.3 Logisches Datenmodell

```mermaid
classDiagram
    class GameMetadata {
        UUID id
        string name
        datetime createdAt
    }
    class Match {
        UUID gameId
        Phase phase
    }
    class Participant {
        UUID playerId
    }
    class Seat {
        int number
        Move confirmedMove
    }
    class Encounter {
        UUID encounterId
    }
    class Round {
        int roundNumber
        Result result
    }
    class History {
        Result[] results
    }
    class ConnectionContext {
        UUID playerId
        UUID matchId
    }
    GameMetadata "1" -- "0..1" Match
    Match "1" *-- "1..*" Participant
    Match "1" *-- "2" Seat
    Seat "0..1" --> "0..1" Participant : occupant
    Match "1" *-- "0..1" Encounter
    Encounter "1" *-- "1" Round
    Encounter "1" *-- "1" History
    ConnectionContext "1" --> "0..1" Participant
```

Das Diagramm beschreibt logische Verantwortlichkeiten, nicht zwingend einzelne Klassen. Metadaten und Match sind getrennte Aggregate bzw. Modelle. Nur Metadaten werden als Entity gespeichert. Der Match-Zustand entsteht beim ersten erfolgreichen Beitritt und wird nach dem letzten Teilnehmer inklusive Timer entfernt. Spieler sind nicht zugleich Zuschauer; die Zuschaueranzahl ist aus der Rollenverteilung ableitbar. Eine Begegnung existiert genau bei zwei belegten Plätzen, hat eine neue UUID und beginnt mit Rundennummer 1. Die Nummer wächst innerhalb der Begegnung. Historie enthält höchstens zehn neutrale Resultate. WAITING besitzt keine aktive Begegnung. Persistente IDs werden serverseitig neu erzeugt und niemals absichtlich wiederverwendet. Keine Ressourcenversion; Existenz und tatsächliche Leere atomar unter der Spiel-ID-Sperre prüfen.

```mermaid
erDiagram
    MINRPS_GAMES {
        varchar id PK
        varchar(64) name UK
        datetime createdAt
    }
```

name: VARCHAR(64) mit Unique-Constraint. Zeichensatz und Vergleichsverhalten folgen den Datenbank- und Tabellenvorgaben; es gibt keine spaltenspezifischen Overrides. Neue Namen werden im Frontend und Backend mit `trim()` an den Rändern bereinigt und danach mit Standard-Längenvalidierung auf 2–64 Zeichen geprüft. Der zulässige Zeichenvorrat und innere Leerzeichen richten sich nach MINFACTORY-REQ-092. Suche bleibt gemäß MINRPS-REQ-048 case-insensitive. Bestehende Namen bleiben unverändert; Migrationsvoraussetzungen siehe Kapitel 8 und 11.

Frontend verwendet drei getrennte Multiplayer-Zustandsdimensionen: Verbindung (IDLE, CONNECTING, JOINING, JOINED, JOIN_ERROR, NOT_FOUND), fachlicher Snapshot (WAITING, PLAYING, RESULT) und Aktion (READY, PENDING, SYNC_REQUIRED, SYNCING). Keine optimistischen Mutationen. Unbestätigte Geste im jeweiligen Spielservice; Reset bei Runde, Begegnung, Rollenwechsel oder Verlassen, bei Fehler gültige Auswahl erhalten. ViewModels über computed ableiten; keine redundant gespeicherten Zustände. Root-Service-Reset invalidiert lokale Verbindungs-, Begegnungs-, Runden- und Versuchskontexte. Gemeinsame Signal-/RxJS-Konventionen siehe Plattform-arc42.
