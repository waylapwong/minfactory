# 2. Randbedingungen

Es gelten die [plattformweiten Randbedingungen](../minfactory/02-architecture-constraints.md). Die folgenden Randbedingungen konkretisieren diese für minRPS.

| Bereich    | minRPS-spezifische Randbedingung                                                                                          |
| ---------- | ------------------------------------------------------------------------------------------------------------------------- |
| Persistenz | Nur Multiplayer-Spielmetadaten dauerhaft; keine persistierten Begegnungen, Teilnehmer, Gesten oder Ergebnisse             |
| Identität  | Kein Konto erforderlich; jede Socket-Verbindung ist eine unabhängige Teilnahme                                            |
| Zeit       | Reguläre Ergebnisphase 3 Sekunden; der gemeinsame 10-Sekunden-Timeout gilt auch für den Socket-Verbindungsaufbau und Sync |

Die gemeinsame Single-Instance-Bedingung gilt auch für minRPS; die Konsequenzen für Begegnungen stehen in [Kapitel 7](07-deployment-view.md). Fachlich unbegrenzte Spiel- und Zuschauerzahlen sind keine Zusicherung unbegrenzter technischer Kapazität.
