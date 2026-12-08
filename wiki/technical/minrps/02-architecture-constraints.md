# 2. Randbedingungen

Die [plattformweiten Randbedingungen](../minfactory/02-architecture-constraints.md) und die [Repository-Konventionen](../../../AGENTS.md) gelten grundsätzlich auch für minRPS.

| Bereich        | Verbindliche Randbedingung                                                                                                                    |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Technologie    | Angular, Signals, NestJS, TypeORM, MariaDB, REST/OpenAPI und Socket.IO innerhalb des bestehenden Monorepos                                    |
| Betrieb        | Genau eine aktive Backend-Instanz für minRPS; keine horizontale Verteilung des Match-Zustands                                                 |
| Persistenz     | Nur Multiplayer-Spielmetadaten dauerhaft; keine persistierten Begegnungen, Teilnehmer, Gesten oder Ergebnisse                                 |
| Identität      | Kein Konto erforderlich; jede Socket-Verbindung ist eine unabhängige Teilnahme                                                                |
| Schnittstellen | REST-Client aus OpenAPI generiert; getrennte Socket-Typdefinitionen in Client und Server                                                      |
| Zeit           | Reguläre Ergebnisphase 3 Sekunden; zentraler minRPS-Client-Timeout 10 Sekunden für REST-Anfragen, Socket-Verbindungsaufbau, Commands und Sync |
| Wiederholung   | Keine automatische Wiederholung fachlicher Operationen oder Multiplayer-Wiederverbindung                                                      |
| Tests          | Automatisiert ausschließlich Unit-Tests; bausteinübergreifende Verifikation manuell                                                           |
| Dokumentation  | Markdown und Mermaid, architekturrelevante Details statt vollständiger Code-Duplikation                                                       |

Die Single-Instance-Bedingung ist bewusst gewählt, nicht als technische Schuld eingestuft. Die tatsächliche Produktionskonfiguration ist separat zu verifizieren. Fachlich unbegrenzte Spiel- und Zuschauerzahlen sind keine Zusicherung unbegrenzter technischer Kapazität.
