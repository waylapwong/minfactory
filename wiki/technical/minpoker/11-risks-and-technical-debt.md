# 11. Risiken und technische Schulden

## Inhaltsverzeichnis

- [11.1 Nachgewiesene IST-SOLL-Abweichungen](#111-nachgewiesene-ist-soll-abweichungen)
- [11.2 Vor Implementierung zu klärende Punkte](#112-vor-implementierung-zu-klärende-punkte)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/11-risks-and-technical-debt.md).

## 11.1 Nachgewiesene IST-SOLL-Abweichungen

Stand siehe README. Prioritäten sind technische Einschätzungen, keine neuen Milestones oder Issue-Felder.

| ID   | Ist-Befund / Quelle                                                                                                             | Ziel / Risiko                                                                      | Priorität |
| ---- | ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | --------- |
| MINPOKER-R-001 | GameEntity/Migration: Name 32, Visibility private/public, Blinds 1/2; CreateGameDto 2–32                                        | Name 1–64, öffentlich, feste Konfiguration; Altbestand migrieren                   | Hoch      |
| MINPOKER-R-002 | GameController schützt auch Liste; Gateway verlangt Firebase-User                                                               | Gastzugang und öffentliche Summary fehlen; Principal/Policy trennen                | Hoch      |
| MINPOKER-R-003 | GamePolicy erlaubt Admin-Delete, GameService prüft keinen Status; löscht nur DB-Metadaten                                       | Nur berechtigter Ersteller, erlaubte Status, atomare Löschung inkl. Live-Zustand   | Hoch      |
| MINPOKER-R-004 | MinPokerGame.seatPlayer erlaubt Sitzwechsel und prüft keinen Waiting-Status                                                     | Keine Sitzwechsel/späte aktive Teilnahme; eindeutige Namen und Avatarvalidierung   | Hoch      |
| MINPOKER-R-005 | MinPokerGame.start prüft Anzahl belegter Sitze, nicht verbundene Spieler; Player-Stack 200                                      | Startvoraussetzung, 1.000 Chips, Dealer-Ziehung, Blindplan                         | Hoch      |
| MINPOKER-R-006 | GameStatus nur Waiting/Active/Paused; kein vollständiger Wett-/Handablauf                                                       | Finished/Aborted, vollständige Domain-Regeln, Summary                              | Hoch      |
| MINPOKER-R-007 | MatchRepository und DeckRepository sind Maps; Entity speichert nur Metadaten                                                    | Neustart verliert Partie; persistente atomare Mutationen/Recovery                  | Kritisch  |
| MINPOKER-R-008 | TournamentService entfernt bei Disconnect Spieler und löscht Match/Deck ohne Teilnehmer                                         | Sitzreservierung, Reconnect, Sit-out; ausdrückliche Aufgabe gesondert              | Hoch      |
| MINPOKER-R-009 | PlayerIdRepository bindet Socket→User, findByPlayerId nimmt erste Zuordnung; Join entfernt Räume vor Laden der Partie           | Exklusive Session/Teilnahme, sichere Join-Reihenfolge, alte Verbindung entziehen   | Hoch      |
| MINPOKER-R-010 | Gateway sendet private Hände gezielt, aber loggt JSON; Client loggt HandDealt und Domain; öffentliche Events enthalten User-IDs | Keine Kartendaten in Logs; pseudonyme IDs und explizite Projektionen               | Kritisch  |
| MINPOKER-R-011 | Client-MultiplayerService übernimmt Updated ohne Revision und erhält Hand bei gleichem Match; HandDealt ohne Hand-ID            | Alte/falsche Daten und Karten bei Rollenwechsel; Snapshot-Versionierung            | Hoch      |
| MINPOKER-R-012 | MinPokerDeck.shuffle nutzt Math.random; Deck nicht dauerhaft gespeichert                                                        | Sichere Zufallsquelle, persistierte Reihenfolge, kontrollierbare Tests             | Hoch      |
| MINPOKER-R-013 | Spielseite hat konstante Beispielwerte für Bet/Call/Pot und Board; keine Pokeraktionscommands im aktuellen Command-Enum         | Autoritative Aktionsmöglichkeiten, Werte und Karten; keine Client-Regelduplikation | Hoch      |
| MINPOKER-R-014 | GameService listet DB-Metadaten; DTO-Mapper zählt aus Domain ohne geladenen Live-Match                                          | Aktuelle öffentliche Liste und Status aus konsistenter Quelle                      | Mittel    |
| MINPOKER-R-015 | Keine belastbare atomare Command-/Timer-Versionierung in geprüften Services                                                     | Konkurrenz, doppelte Aktion und stale Timer absichern                              | Hoch      |

Quellen: [Backend](../../../server/src/features/minpoker), [Frontend](../../../client/src/app/features/minpoker), [Migration](../../../server/src/core/migrations/1760802000000-create-minpoker-games.ts). Konkrete Klassen und Pfade sind in Kapitel 5 benannt.

## 11.2 Vor Implementierung zu klärende Punkte

| ID   | Offener Punkt                                                                                | Vorschlag / erforderliche Entscheidung                                                                                                                                                                                               |
| ---- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| MINPOKER-O-001 | Harte Prozessabbrüche: exakter Ausfallzeitpunkt zwischen Checkpoints unbekannt               | Serverzeit-Checkpoint-Intervall und akzeptable Abweichung der Rest-/aktiven Zeit fachlich abstimmen; keine Ausfallzeit als Spielzeit zählen. Bei zwingend exakter Grenze zusätzliche zuverlässige Laufzeiterfassung definieren.      |
| MINPOKER-O-002 | Bestehende private/alte Partien und mögliche laufende flüchtige Matches bei Migration        | Keine private Partie ohne ausdrückliche Freigabe öffentlich machen. Altbestand inventarisieren; Entscheidung über Migration, Archivierung oder Löschung und Deployment-Fenster einholen.                                             |
| MINPOKER-O-003 | Gastcredential, Cross-Origin-Browserkonfiguration und Wiedererkennung                        | Opakes serverseitiges Credential bevorzugt; sichere Cookie- oder Token-Persistenz, CSRF/XSS-Risiko, Ablauf/Widerruf und Wiederverbindungsdauer prüfen. Keine absolute Sperrgarantie bei absichtlich neuer Gastidentität versprechen. |
| MINPOKER-O-004 | Konto-Löschung eines Erstellers und FK, laufende Partie bzw. Summary                         | Mit Plattform-Datenlebenszyklus abstimmen; keine eigenmächtige Übertragung von Eigentum oder Offenlegung von Accountdaten.                                                                                                           |
| MINPOKER-O-005 | Mehrinstanzbetrieb und Deployment-Überlappung                                                | Tatsächliche Heroku-Topologie prüfen; zunächst eindeutige aktive Spiel-/Scheduler-Instanz gewährleisten; erst bei Bedarf verteiltes Routing und Ownership.                                                                           |
| MINPOKER-O-006 | Command-Receipt-Retention, Gastcredential- und Backup-Löschung                               | Wiederholungsfenster, Aufbewahrung und Plattform-Backup-Regeln konkretisieren; keine Handhistorie einführen.                                                                                                                         |
| MINPOKER-O-007 | Fachliche Randfälle bei terminaler Ergebnisphase und ausschließlich All-in-/Sit-out-Spielern | Reihenfolge von Ergebnisanzeige, terminaler Veröffentlichung, freiwilliger Kartenaufdeckung und automatischer Pause fachlich präzisieren, falls sie kollidieren; kein neuer Zustand ohne Bedarf.                                     |
| MINPOKER-O-008 | Exklusive Teilnahme bei Kontowechsel oder verlorener Gastidentität                           | Sicherstellen, dass getrennte Principals nicht unberechtigt Sitz übernehmen. Bedeutung der Beschränkung über verschiedene anonyme Geräte hinweg ist technisch nicht beweisbar.                                                       |
| MINPOKER-O-009 | Skalierung und Qualitätsschwellen                                                            | Lasttests/Beobachtung vor Festlegung von Kapazität, Latenz, Checkpoint-Toleranz und Betriebs-SLAs.                                                                                                                                   |

Diese offenen Punkte werden nicht als implementierte oder bereits fachlich beschlossene Lösungen dargestellt. Die Zielarchitektur bleibt Grundlage für Review und nachfolgende Umsetzung; keine bestehende Issue-/Milestone-Planung wurde in #312 verändert.
