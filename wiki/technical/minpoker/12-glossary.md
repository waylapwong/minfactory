# 12. Glossar

Fachliche Begriffe und Handrangfolge stehen in der [SRS](../../business/minpoker/05-appendices.md). Ergänzende technische Begriffe:

| Begriff               | Bedeutung                                                                                                |
| --------------------- | -------------------------------------------------------------------------------------------------------- |
| Aggregate Root        | MinPokerGame als fachliche Konsistenzgrenze für Partie, Teilnehmer und laufende Hand                     |
| Principal             | Intern verifizierte registrierte oder Gastidentität, unabhängig von Socket und Anzeigename               |
| Teilnehmer-ID         | Öffentliche partielokale pseudonyme Identität                                                            |
| Verbindungsgeneration | Kennung der aktuell zugelassenen Session; alte Verbindungen werden ungültig                              |
| Command               | Typisierte Aufforderung an die autoritative Anwendung, keine bereits erfolgte Aktion                     |
| Command Receipt       | Dauerhafter Nachweis eines verarbeiteten Command-Schlüssels und seines Ergebnisses                       |
| Revision              | Monoton steigende Version des autoritativen Partiezustands                                               |
| Snapshot              | Vollständige aktuelle Zustandsrepräsentation; Persistenz-Snapshot ist nicht gleich öffentlicher Snapshot |
| Projektion            | Explizit berechtigungsgefilterte Darstellung des Domain-Zustands                                         |
| Turn-ID               | Eindeutige Kennung eines konkreten Spielerzugs zur Abwehr verspäteter Aktionen                           |
| Timer-Generation      | Kennung eines gültigen Timer-Laufs, durch Pause/Wechsel invalidierbar                                    |
| Checkpoint            | Dauerhaft gespeicherter belastbarer Zeit-/Zustandsstand                                                  |
| Rehydratisierung      | Wiederaufbau des Domain-Modells aus validiertem Persistenzzustand                                        |
| Room                  | Socket.IO-Zustellgruppe einer Partie, keine eigenständige Autorisierungsquelle                           |
| ADR                   | Architecture Decision Record, nachvollziehbare technische Entscheidung                                   |
| Ist / Soll            | Nachgewiesener aktueller Codezustand / geplante Zielarchitektur                                          |
