# 12. Glossar

Produktspezifische technische Begriffe ergänzen das [minFactory-Glossar](../minfactory/12-glossary.md). Fachliche Begriffe stehen in der [minPoker-SRS](../../business/minpoker/05-appendices.md). Dort steht auch die Handrangfolge.

| Begriff               | Bedeutung                                                                                                |
| --------------------- | -------------------------------------------------------------------------------------------------------- |
| Aggregate Root        | MinPokerGame als fachliche Konsistenzgrenze für Partie, Teilnehmer und laufende Hand                     |
| Handgrenze            | Dauerhaft bestätigter Turnierstand vor der ersten bzw. nach einer abgeschlossenen Hand                   |
| Command Receipt       | Nachweis eines verarbeiteten Command-Schlüssels innerhalb der jeweiligen Konsistenzgrenze                |
| Principal             | Intern verifizierte registrierte oder Gastidentität, unabhängig von Socket und Anzeigename               |
| Projektion            | Explizit berechtigungsgefilterte Darstellung des Domain-Zustands                                         |
| Rehydratisierung      | Wiederaufbau des Domain-Modells aus validiertem Persistenzzustand                                        |
| Version               | Monoton steigende Ressourcenversion nur bei erforderlicher REST-Konfliktprüfung; kein Socket-Vertragsfeld                                               |
| Room                  | Socket.IO-Zustellgruppe einer Partie, keine eigenständige Autorisierungsquelle                           |
| Snapshot              | Vollständige aktuelle Zustandsrepräsentation; Persistenz-Snapshot ist nicht gleich öffentlicher Snapshot |
| Teilnehmer-ID         | Öffentliche partielokale pseudonyme Identität                                                            |
| Timer-Generation      | Kennung eines gültigen Timer-Laufs, durch Pause/Wechsel invalidierbar                                    |
| Turn-ID               | Eindeutige Kennung eines konkreten Spielerzugs zur Abwehr verspäteter Aktionen                           |
| Verbindungsgeneration | Kennung der aktuell zugelassenen Session; alte Verbindungen werden ungültig                              |
