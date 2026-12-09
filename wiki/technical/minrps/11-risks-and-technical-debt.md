# 11. Risiken und technische Schulden

## Inhaltsverzeichnis

- [11.1 Architekturrisiken und offene Verifikation](#111-architekturrisiken-und-offene-verifikation)
- [11.2 Offene Architekturentscheidungen](#112-offene-architekturentscheidungen)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/11-risks-and-technical-debt.md).

## 11.1 Architekturrisiken und offene Verifikation

| ID           | Risiko / offene Verifikation                                                                 | Behandlung                                                                                                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| MINRPS-R-001 | Missbrauchsschutz und gemeinsamer Rate-Limiter                                               | Plattformrisiko; keine minRPS-Sonderlösung                                                                                                                                                      |
| MINRPS-R-002 | Einhaltung der Single-Instance-Randbedingung                                                 | Single-Instance-Randbedingung vor Betrieb prüfen                                                                                                                                                |
| MINRPS-R-003 | Abhängigkeit der Unicode- und Unique-Semantik von MariaDB-Version und Kollation | Geeignete Kollation und Bestandsdaten vor Migration feststellen; bei fehlender Übereinstimmung Migration abbrechen, Architektur erneut abstimmen                                                                               |
| MINRPS-R-004 | Konflikte und ungültige Namen bei Datenmigration                                             | Bestandskonflikte blockieren Unique-Index; Migration abbrechen, keine automatische Umbenennung/Löschung; Backup und kontrollierte Schreibpause                                                                       |
| MINRPS-R-005 | Integrationsrisiken bei Unit-Tests als automatisiertem Standard                              | Bewusst akzeptiertes Restrisiko: isolierte Unit-Tests beweisen reale Transport-/DB-/Betriebsintegration nicht; operative Migrationsvoraussetzungen bleiben verbindlich                                                                                                       |
| MINRPS-R-006 | Vollständige Listen und Snapshots, unbegrenzte fachliche Teilnehmerzahlen                    | Ressourcen- und Übertragungsaufwand beobachten; keine unbegründeten Kapazitätsgrenzen einführen                                                                                                 |
| MINRPS-R-007 | Geordnete Snapshot-/ACK-Ausgabe und verspätete Aktionskontexte                                            | Spiel-ID-Sperre, unveränderliche Zustände, geordnete Ausgabe und lokale Kontextprüfung; keine Ressourcenversionen |
| MINRPS-R-008 | Unbekannter REST-Ausgang trotz manuellem Refresh                                             | In-flight Backend-Operation kann noch abschließen; erneute serverseitige Integritätsprüfung, keine Erfolgsvortäuschung                                                                          |
| MINRPS-R-009 | Ergebnisdauer und Disconnect-Erkennung abhängig von Transport                                | Server bestimmt Ergebnisphase; Cleanup bei erkanntem Disconnect, nicht garantiert zum physikalischen Verbindungsverlust                                                                         |
| MINRPS-R-010 | Browser-Navigationsschutz                                                                    | Browserabhängige beforeunload-Einschränkungen, keine garantierte Abfrage bei jedem Prozessabbruch                                                                                               |
| MINRPS-R-011 | Getrenntes Frontend-/Backend-Deployment                                                      | Paralleles Deployment gemäß MINFACTORY-ADR-019; Git-SHA-Prüfung gemäß MINFACTORY-ADR-020 verhindert inkompatible Mutationen, bei Abweichung manuelles Neuladen und gegebenenfalls Fix Forward   |

Single Instance, flüchtiger Match-Zustand und Unit-Test-Strategie sind bewusste Architekturentscheidungen, nicht pauschal technische Schulden.

## 11.2 Offene Architekturentscheidungen

MINRPS-O-001 und MINRPS-O-003 sind durch die abgestimmten Entscheidungen zu Ressourcenversionierung und Socket-Vertrag erledigt. MINRPS-O-002: Unique-Constraint und VARCHAR(64) sind entschieden; geeignete produktive Kollation und Konfliktfreiheit der Bestandsdaten sind noch nicht nachgewiesen. Falls diese Voraussetzungen nicht erfüllt sind, bleibt die Migration blockiert und die Namensintegritätsentscheidung muss erneut abgestimmt werden. Keine eigenmächtige Auflösung des fachlichen Bestandsschutzes.

Weitere Plattformvoraussetzung: gemeinsamer Socket-Auth-Aktualisierungsmechanismus einschließlich Zugriffsschutz vor geschützter Ausgabe muss implementiert sein. Keine zusätzliche Skalierungsinfrastruktur, Pagination, Delta-Updates, Cleanup-Jobs, minRPS-Metriken oder festen Limits ohne nachgewiesenen Bedarf. Gemeinsame Betriebs-/Schutzmechanismen gelten; fehlende Implementierung bleibt Plattformrisiko.
