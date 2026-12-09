# 5. Bausteinsicht

## Inhaltsverzeichnis

- [5.1 Ist-Zustand (Codebasis siehe README)](#51-ist-zustand-codebasis-siehe-readme)
- [5.2 Zielstruktur (geplant)](#52-zielstruktur-geplant)
- [5.3 Konsistenzgrenze und Zustandsmodell](#53-konsistenzgrenze-und-zustandsmodell)
- [5.4 Fachliche Zuständigkeiten](#54-fachliche-zuständigkeiten)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/05-building-block-view.md).

## 5.1 Ist-Zustand (Codebasis siehe README)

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

## 5.2 Zielstruktur (geplant)

```mermaid
flowchart TD
  Page[Angular Pages / Shared UI] --> CS[GameService / MultiplayerService]
  CS --> CM[Client Mapper / ViewModels]
  CS --> CR[REST / Socket Repository]
  CR --> CT[Controller / Gateway]
  CT --> AS[GameService / TournamentService]
  AS --> P[Policies / Principal-Zuordnung]
  AS --> D[MinPokerGame Aggregate]
  AS --> R[Persistenz-Repositories]
  AS --> F[In-Memory-Repository für laufende Hand]
  AS --> M[DomainMapper / Projektionen]
  D --> H[Hand / Spieler / Deck / Pots]
  R --> DB[(TypeORM DB)]
  AS --> S[Timer-System / RoomSystem]
```

Pfeile beschreiben Nutzung, keine Framework-Abhängigkeit der Domain. Die konkreten Klassennamen neuer Bausteine sind Arbeitstitel; bestehende Namen werden bevorzugt.

| Baustein                        | Zielverantwortung                                                                                             |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Pages / UI                      | Sitzwahl, Übersicht, Spielfeld, Summary, Verbindungs-/Fehlerzustände, Bestätigung und lokale Eingabe          |
| Client GameService              | REST-Liste/Verwaltung/Summary, getrennt vom Live-Spielzustand                                                 |
| Client MultiplayerService       | Session-Lifecycle, Command-Versand, Versionsprüfung, Reconnect, private/öffentliche Snapshot-Zusammenführung  |
| Client DomainMapper             | ViewModels mit lokaler Rotation, Anzeigeeinheit, Timerprojektion und erlaubten Aktionen                       |
| REST Controller                 | Metadaten, Übersicht, Summary, Create/Delete; Auth- und DTO-Grenze                                            |
| Gateway                         | Authentifizierte Socket-Session, validierte Commands, private/public Emission; keine Pokerlogik               |
| GameService / TournamentService | Anwendungsfälle, Transaktionsgrenze, Zugriff, Laden/Speichern, Zeit-/Zufallsinput, Projektion nach erfolgreicher Mutation     |
| Domain MinPokerGame             | Aggregate Root, Lebenszyklus, Teilnehmer/Sitze, Blindplan, Zeitstatus, Hand, Platzierungen, Ergebnis          |
| Hand (Domain)                   | Kartenreihenfolge, Positionen, Wettrunde, aktueller Zug, Einsätze, Fold/All-in, Pot-Abrechnung                |
| Spieler (Domain)                | Identität innerhalb des Turniers, Name/Avatar, Stack, Sitz, Status, Teilnahme/Ausscheiden                     |
| Policies                        | Ressourcenbezogene Eigentümer-/Teilnehmerberechtigung, unabhängig von UI                                      |
| Repositories/Mapper             | Persistenter Turnierstand an Handgrenzen, flüchtige laufende Hand, konsistente DTO-/Event-Projektionen                                             |
| Timer-/Room-System              | Ausführung fälliger interner Commands bzw. Verbindungsrouting, kein fachlicher Zustand als alleinige Wahrheit |

## 5.3 Konsistenzgrenze und Zustandsmodell

Das Turnier ist die Aggregate Root. Eine Partie besitzt höchstens ein Turnier; laufende Hand, Spieler, Pots und Ergebnis werden nicht unabhängig konkurrierend verändert. Die globale Teilnahmezuordnung liegt außerhalb der einzelnen Root, wird aber bei Join/Leave/Löschung in derselben Datenbanktransaktion geprüft/geändert.

| Zustandsgruppe | Wesentliche Inhalte                                                                                                                                                                                                |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Partie         | UUID, Eigentümerprincipal, Name, erstellt, Status, Version, Schema-Version                                                                                                                                        |
| Teilnehmer     | Turnierlokale ID, interne Principal-Zuordnung, Anzeigename/normalisierter Schlüssel, Avatar, Sitz 0–5, Sperre, Teilnahme- und Verbindungsstatus                                                                    |
| Turnier        | Startbestand, Blind-Level und Restdauer, aktive Zeit, abgeschlossene Hände, Dealer, Platzierungen, entfernte Chips                                                                                                 |
| Hand           | Hand-ID/Nummer, Phase, Dealer/SB/BB, Deckreihenfolge oder Restdeck, Board, private Karten, Stack-/Einsatzdaten, Zug/Turn-ID, letzte vollständige Erhöhung, je Spieler letzte relevante Einsatzhöhe und Raise-Recht |
| Zeit           | Flüchtige Deadline, Restdauer, Generation und Phase; dauerhafte Turnierzeit an Handgrenzen                                                                                                                                   |
| Ergebnis       | Handgewinner/Pots während Ergebnisphase; Turnier-Summary, Abbruchgrund, verfügbare Daten                                                                                                                           |

Der persistente Turnierstand enthält die abgeschlossenen Handergebnisse als fortgeschriebenen Gesamtzustand, nicht als Handhistorie. Die laufende Hand einschließlich Deck, Karten, Pots und Zugzustand wird ausschließlich flüchtig gehalten. Dauerhafte Identitäts-, Verwaltungs- und Löschänderungen dürfen beim Neustart nicht rückgängig werden. Die genaue Behandlung von fachlichen Änderungen während einer verlorenen Hand ist noch abzustimmen (Kapitel 11).

Für die laufende Hand werden Beiträge pro Spieler auch nach Fold/Entfernung erhalten. Ungecallte Beträge und Pot-Berechtigung dürfen nicht aus dem aktuell belegten Sitzarray allein rekonstruiert werden. Der Stack des ausgeschiedenen Spielers und bei Abbruch zurückerstattete Chips werden als absichtlich entnommen bilanziert.

## 5.4 Fachliche Zuständigkeiten

| SRS      | Domain-/Service-Verantwortung                                                            |
| -------- | ---------------------------------------------------------------------------------------- |
| MINPOKER-REQ-001–MINPOKER-REQ-016 | Principal-/Teilnahmeprüfung im Service; Sitz-/Namensinvarianten in Root                  |
| MINPOKER-REQ-017–MINPOKER-REQ-030 | Root startet Turnier/Blind-Level; Hand bestimmt Positionen, Deck und Blinds              |
| MINPOKER-REQ-031–MINPOKER-REQ-044 | Hand prüft Aktionen, Raise-Wiedereröffnung, Rundenschluss, Handranking und Pots          |
| MINPOKER-REQ-045–MINPOKER-REQ-050    | Root verarbeitet Platzierungen, entnommene Chips und verzögertes All-in-Ausscheiden      |
| MINPOKER-REQ-051–MINPOKER-REQ-063 | Root verwaltet Pause, Sit-out, Ende/Abbruch; Scheduler und Service orchestrieren         |
| MINPOKER-REQ-064–MINPOKER-REQ-076 | Domain liefert autoritative Werte; Mapper erzeugt Aktionen, Ergebnisse und Ansichten     |
| MINPOKER-REQ-077–MINPOKER-REQ-083    | Domain-Invarianten, Transaktionen und Versionierung, sichere Projektionen und Laden des bestätigten Turnierstands im Service |

Die Domain muss weder Socket noch TypeORM kennen. Zeit und Zufallsquelle werden als Werte/Inputs übergeben. Neue Value Objects für Chips, Karten und Sitz/Handidentität nur dort einsetzen, wo sie Invarianten tatsächlich absichern; keine parallelen Regeln in Client und Backend.
