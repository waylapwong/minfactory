# Historischer Soll-Ist-Abgleich

Referenzstand: [1343a24](https://github.com/waylapwong/minfactory/commit/1343a249aea1b125eda7c1f844904cf1df62aaa5).

## Historische Befunde

Stand siehe README. Prioritäten sind technische Einschätzungen, keine neuen Milestones oder Issue-Felder.

| ID   | Ist-Befund / Quelle                                                                                                             | Ziel / Risiko                                                                      | Priorität |
| ---- | ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | --------- |
| [MINPOKER-R-001](11-risks-and-technical-debt.md#111-architekturrisiken) | GameEntity/Migration: Name 32, Visibility private/public, Blinds 1/2; CreateGameDto 2–32                                        | Name 1–64, öffentlich, feste Konfiguration; Altbestand migrieren                   | Hoch      |
| [MINPOKER-R-002](11-risks-and-technical-debt.md#111-architekturrisiken) | GameController schützt auch Liste; Gateway verlangt Firebase-User                                                               | Gastzugang und öffentliche Summary fehlen; Principal/Policy trennen                | Hoch      |
| [MINPOKER-R-003](11-risks-and-technical-debt.md#111-architekturrisiken) | GamePolicy erlaubt Admin-Delete, GameService prüft keinen Status; löscht nur DB-Metadaten                                       | Nur berechtigter Ersteller, erlaubte Status, atomare Löschung inkl. Live-Zustand   | Hoch      |
| [MINPOKER-R-004](11-risks-and-technical-debt.md#111-architekturrisiken) | MinPokerGame.seatPlayer erlaubt Sitzwechsel und prüft keinen Waiting-Status                                                     | Keine Sitzwechsel/späte aktive Teilnahme; eindeutige Namen und Avatarvalidierung   | Hoch      |
| [MINPOKER-R-005](11-risks-and-technical-debt.md#111-architekturrisiken) | MinPokerGame.start prüft Anzahl belegter Sitze, nicht verbundene Spieler; Player-Stack 200                                      | Startvoraussetzung, 1.000 Chips, Dealer-Ziehung, Blindplan                         | Hoch      |
| [MINPOKER-R-006](11-risks-and-technical-debt.md#111-architekturrisiken) | GameStatus nur Waiting/Active/Paused; kein vollständiger Wett-/Handablauf                                                       | Finished/Aborted, vollständige Domain-Regeln, Summary                              | Hoch      |
| [MINPOKER-R-007](11-risks-and-technical-debt.md#111-architekturrisiken) | MatchRepository und DeckRepository sind Maps; Entity speichert nur Metadaten                                                    | Neustart verliert Partie; dauerhafte Turnierstände an Handgrenzen                  | Kritisch  |
| [MINPOKER-R-008](11-risks-and-technical-debt.md#111-architekturrisiken) | TournamentService entfernt bei Disconnect Spieler und löscht Match/Deck ohne Teilnehmer                                         | Sitzreservierung, Reconnect, Sit-out; ausdrückliche Aufgabe gesondert              | Hoch      |
| [MINPOKER-R-009](11-risks-and-technical-debt.md#111-architekturrisiken) | PlayerIdRepository bindet Socket→User, findByPlayerId nimmt erste Zuordnung; Join entfernt Räume vor Laden der Partie           | Exklusive Session/Teilnahme, sichere Join-Reihenfolge, alte Verbindung entziehen   | Hoch      |
| [MINPOKER-R-010](11-risks-and-technical-debt.md#111-architekturrisiken) | Gateway sendet private Hände gezielt, aber loggt JSON; Client loggt HandDealt und Domain; öffentliche Events enthalten User-IDs | Keine Kartendaten in Logs; pseudonyme IDs und explizite Projektionen               | Kritisch  |
| [MINPOKER-R-011](11-risks-and-technical-debt.md#111-architekturrisiken) | Client-MultiplayerService übernimmt Updated ohne Revision und erhält Hand bei gleichem Match; HandDealt ohne Hand-ID            | Alte/falsche Daten und Karten bei Rollenwechsel; Snapshot-Versionierung            | Hoch      |
| [MINPOKER-R-012](11-risks-and-technical-debt.md#111-architekturrisiken) | MinPokerDeck.shuffle nutzt Math.random; Deck nicht dauerhaft gespeichert                                                        | Sichere Zufallsquelle, flüchtige Reihenfolge, kontrollierbare Tests             | Hoch      |
| [MINPOKER-R-013](11-risks-and-technical-debt.md#111-architekturrisiken) | Spielseite hat konstante Beispielwerte für Bet/Call/Pot und Board; keine Pokeraktionscommands im aktuellen Command-Enum         | Autoritative Aktionsmöglichkeiten, Werte und Karten; keine Client-Regelduplikation | Hoch      |
| [MINPOKER-R-014](11-risks-and-technical-debt.md#111-architekturrisiken) | GameService listet DB-Metadaten; DTO-Mapper zählt aus Domain ohne geladenen Live-Match                                          | Aktuelle öffentliche Liste und Status aus konsistenter Quelle                      | Mittel    |
| [MINPOKER-R-015](11-risks-and-technical-debt.md#111-architekturrisiken) | Keine belastbare atomare Command-/Timer-Versionierung in geprüften Services                                                     | Konkurrenz, doppelte Aktion und stale Timer absichern                              | Hoch      |

Quellen: [Backend](../../../server/src/features/minpoker), [Frontend](../../../client/src/app/features/minpoker), [Migration](../../../server/src/core/migrations/1760802000000-create-minpoker-games.ts). Konkrete Klassen und Pfade sind in Kapitel 5 benannt.

## Historischer Architekturbefund



Der Ist-Zustand nutzt bereits MinPokerGame als fachliches Modell und getrennte Repositories für Metadaten, Match und Deck. Die Erweiterung erfolgt entlang dieser Grenzen, nicht durch eine zweite Architektur.

## Historische Bausteinsicht



Quellverzeichnisse: [Frontend](../../../client/src/app/features/minpoker), [Backend](../../../server/src/features/minpoker).

| Baustein                                 | Nachgewiesene Verantwortung                                                                                                         |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| minpoker.routes.ts                       | Lazy Pages Root, Game/:id, MyGames, PublicGames; Leave-Guard für Game                                                               |
| MinPokerGameComponent                    | Sitzdialog, Avatarwahl, Kartenanzeige, Hero-Sitzrotation; feste Beispielwerte für Bet/Call/Pot und verdeckte Board-Platzhalter      |
| MinPokerGameService                      | Signal-Caches für eigene/öffentliche Listen; Erstellung mit Visibility, Löschen, Laden                                              |
| MinPokerMultiplayerService               | Token-basierter Connect, Commands Join/Leave/Seat/Start/Pause/Resume; Signals für Match und Player-ID                               |
| Client-Repositories                      | Generierte REST-API bzw. ngx-socket-io Namespace /minpoker                                                                          |
| Client-Mapping                           | DtoMapper → Domain; EventMapper → Match; DomainMapper → ViewModels                                                                  |
| MinPokerModule                           | Registriert Controller, Gateway, Services, Repositories, Policy und Room-System                                                     |
| MinPokerGameController / GameService     | REST minpoker/games; Firebase-, User- und Authorization-Guards; Metadaten an TypeORM, öffentliche oder eigene Liste über Visibility |
| MinPokerGamePolicy                       | Löschen erlaubt für Eigentümer oder Admin; kein Statusguard im GameService                                                          |
| MinPokerGateway                          | Verifiziert Firebase-Token, lädt minFactory-User, bindet Socket; Room-Update und gezieltes HandDealt                                |
| MinPokerTournamentService                | Koordiniert Sitzwahl, Join/Leave, Start/Pause/Resume, initiales Austeilen; Disconnect entfernt Teilnehmer                           |
| MinPokerGame                             | Spielerarray, Beobachtermap, Waiting/Active/Paused, Startprüfung ab zwei Sitzen, Sitzwechsel möglich                                |
| MinPokerPlayer / MinPokerDeck            | Stack 200, Hand; 52 Karten, Shuffle mit Math.random, Deal                                                                           |
| MinPokerGameRepository                   | TypeORM-Zugriff auf MinPokerGameEntity (Metadaten)                                                                                  |
| MinPokerMatchRepository / DeckRepository | Flüchtige Maps für Match und Deck                                                                                                   |
| MinPokerPlayerIdRepository / RoomSystem  | Flüchtige Socket-/Player- und Room-Zuordnung                                                                                        |
| Backend-Mapping                          | DtoMapper → Domain, EntityMapper → Domain, DomainMapper → DTO/Entity/Events                                                         |

Die Codebasis enthält keinen vollständigen Wett-/Turnierablauf. Die DB-Entity enthält weder laufenden Handzustand noch Turnierstatus/Ergebnis. Die vorhandenen Unit-Tests beweisen nicht automatisch Zielkonformität.
