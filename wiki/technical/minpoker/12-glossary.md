# 12. Glossar

Fachliche Begriffe und Handrangfolge stehen in der [SRS](../../business/minpoker/05-appendices.md). Ergänzende technische Begriffe zum [Plattformglossar](../minfactory/12-glossary.md):

| Begriff               | Bedeutung                                                                                                |
| --------------------- | -------------------------------------------------------------------------------------------------------- |
| Aggregate Root        | MinPokerGame als fachliche Konsistenzgrenze für Partie, Teilnehmer und laufende Hand                     |
| Checkpoint            | Dauerhaft gespeicherter belastbarer Zeit-/Zustandsstand                                                  |
| Command Receipt       | Dauerhafter Nachweis eines verarbeiteten Command-Schlüssels und seines Ergebnisses                       |
| Principal             | Intern verifizierte registrierte oder Gastidentität, unabhängig von Socket und Anzeigename               |
| Projektion            | Explizit berechtigungsgefilterte Darstellung des Domain-Zustands                                         |
| Rehydratisierung      | Wiederaufbau des Domain-Modells aus validiertem Persistenzzustand                                        |
| Revision              | Monoton steigende Version des autoritativen Partiezustands                                               |
| Room                  | Socket.IO-Zustellgruppe einer Partie, keine eigenständige Autorisierungsquelle                           |
| Snapshot              | Vollständige aktuelle Zustandsrepräsentation; Persistenz-Snapshot ist nicht gleich öffentlicher Snapshot |
| Teilnehmer-ID         | Öffentliche partielokale pseudonyme Identität                                                            |
| Timer-Generation      | Kennung eines gültigen Timer-Laufs, durch Pause/Wechsel invalidierbar                                    |
| Turn-ID               | Eindeutige Kennung eines konkreten Spielerzugs zur Abwehr verspäteter Aktionen                           |
| Verbindungsgeneration | Kennung der aktuell zugelassenen Session; alte Verbindungen werden ungültig                              |
