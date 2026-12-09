# 11. Risiken und technische Schulden

## Inhaltsverzeichnis

- [11.1 Referenzstand](#111-referenzstand)
- [11.2 Architekturrisiken und offene Verifikation](#112-architekturrisiken-und-offene-verifikation)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/11-risks-and-technical-debt.md).

## 11.1 Referenzstand

Der historische [Soll-Ist-Abgleich](historical-soll-ist-analysis.md) enthält den Referenzstand und die Ticketzuordnung.

## 11.2 Architekturrisiken und offene Verifikation

| ID | Risiko / offene Verifikation                                                             | Behandlung                                                                                                                   |
| --- | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| MINRPS-R-001 | Kein gemeinsamer Rate-Limiter im gesichteten Core; minAdvent besitzt einen eigenen Guard | Plattformrisiko; keine minRPS-Sonderlösung                                                                                   |
| MINRPS-R-002 | Produktive Anzahl gleichzeitig aktiver Backend-Instanzen nicht verifiziert               | Single-Instance-Randbedingung vor Betrieb prüfen                                                                             |
| MINRPS-R-003 | MariaDB-Version, Zeichensatz und konkrete Kollation unbekannt                            | Unicode- und Unique-Semantik vor Migration anhand realer DB prüfen, auch Emojis und kanonisch äquivalente Zeichen            |
| MINRPS-R-004 | Produktive Altdaten unbekannt                                                            | Vor Migration Konflikte und ungültige Namen ermitteln, Backup und kontrollierte Schreibpause; keine automatische Löschung    |
| MINRPS-R-005 | Keine automatisierten Integrationstests                                                  | Manuelle Prüfung realer Race Conditions, Socket-Kompatibilität, DB-Migration und Neustart                                    |
| MINRPS-R-006 | Vollständige Listen und Snapshots, unbegrenzte fachliche Teilnehmerzahlen                | Ressourcen- und Übertragungsaufwand beobachten; keine unbegründeten Kapazitätsgrenzen einführen                              |
| MINRPS-R-007 | Veraltete Spielversionen und Snapshot-Reihenfolge                                                        | Versionsprüfung und Reihenfolge bei asynchronem Join, Sync, Timer und Projektion sicherstellen; keine verspäteten alten Snapshots; keine erneute Gültigkeit alter Versionen; konkrete Vergabe monoton steigender Ganzzahlen gemäß MINFACTORY-ADR-015 noch technisch konkretisieren                |
| MINRPS-R-008 | Unbekannter REST-Ausgang trotz manuellem Refresh                                         | In-flight Backend-Operation kann noch abschließen; erneute serverseitige Integritätsprüfung, keine Erfolgsvortäuschung       |
| MINRPS-R-009 | Ergebnisdauer und Disconnect-Erkennung abhängig von Transport                            | Server bestimmt Ergebnisphase; Cleanup bei erkanntem Disconnect, nicht garantiert zum physikalischen Verbindungsverlust      |
| MINRPS-R-010 | Browser-Navigationsschutz                                                                | Browserabhängige beforeunload-Einschränkungen, keine garantierte Abfrage bei jedem Prozessabbruch                            |
| MINRPS-R-011 | Getrenntes Frontend-/Backend-Deployment                                                  | Paralleles Deployment gemäß MINFACTORY-ADR-019; Git-SHA-Prüfung gemäß MINFACTORY-ADR-020 verhindert inkompatible Mutationen, bei Abweichung manuelles Neuladen und gegebenenfalls Fix Forward |

Single Instance, flüchtiger Match-Zustand und Unit-Test-Strategie sind bewusste Architekturentscheidungen, nicht pauschal technische Schulden. Die dargestellten Risiken sind statisch identifiziert; es wurden keine Produktionsdaten, Laufzeit-, Last- oder Integrationstests für die Zielarchitektur geprüft.
