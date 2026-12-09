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

| Baustein            | Verantwortung                                                                                        |
| ------------------- | ---------------------------------------------------------------------------------------------------- |
| Pages / Components  | Darstellung, lokale Gestenauswahl, Nutzerinteraktion, Bestätigungen, minDesign-Zustände              |
| GameService         | Übersichtscache, Suche, Filter, Sortierung, zentraler REST-Verarbeitungszustand und Fehlerbehandlung |
| SingleplayerService | Lokale Begegnung, Runde, Versuch, Ergebnisphase, Historie, Verfügbarkeit                             |
| MultiplayerService  | Verbindungs- und Join-Lifecycle, Snapshot, ACK/Sync, ausstehende Aktionen, Rollen-ViewModel          |
| Repositories        | HTTP über generierte Services bzw. Socket.IO kapseln; Timeout und kontrollierter Lifecycle           |
| Mapper              | DTO/Event zu Domain; Domain zu DTO/ViewModel gemäß Repository-Konventionen                           |
| Shared Guard        | Bestätigung bei Verlassen aktiver Spielansichten                                                     |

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
        number version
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

Das Diagramm beschreibt logische Verantwortlichkeiten, nicht zwingend einzelne Klassen. Metadaten und Match sind getrennte Aggregate bzw. Modelle. Nur Metadaten werden als Entity gespeichert. Der Match-Zustand entsteht beim ersten erfolgreichen Beitritt und wird nach dem letzten Teilnehmer inklusive Timer entfernt. Spieler sind nicht zugleich Zuschauer; die Zuschaueranzahl ist aus der Rollenverteilung ableitbar. Eine Begegnung existiert genau bei zwei belegten Plätzen, hat eine neue UUID und beginnt mit Rundennummer 1. Die Nummer wächst innerhalb der Begegnung. Historie enthält höchstens zehn neutrale Resultate. WAITING besitzt keine aktive Begegnung. Persistente IDs werden serverseitig neu erzeugt und niemals absichtlich wiederverwendet. Die REST-Version schützt die Löschung anhand des aktuellen Belegungszustands; auch leere Spiele besitzen eine Version. Sie ist monoton steigend und darf nach Neustart oder Neuerzeugung eines Matches nicht erneut gültig werden. Belegungsrelevante Änderungen erhöhen sie unter der Spiel-ID-Sperre; keine Ressourcenversion in Socket-Verträgen. Zum Vergabeverfahren siehe MINRPS-O-001.

```mermaid
erDiagram
    MINRPS_GAMES {
        varchar id PK
        varchar name UK
        datetime createdAt
    }
```

name: Bei Neuerstellung 2–64 wahrnehmbare Zeichen und gemeinsame Namensregeln gemäß MINFACTORY-REQ-092. Bestehende Namen unverändert erhalten und bei der Eindeutigkeitsprüfung neuer Namen berücksichtigen. Case-insensitiver, akzentsensitiver Vergleich mit kanonischer Unicode-Äquivalenz und unveränderten inneren Leerzeichen. Die technische Durchsetzung trotz möglicher Altdatenkonflikte und die konkrete Kollation sind gemäß MINRPS-O-002 zu klären. Migration siehe Kapitel 8.
