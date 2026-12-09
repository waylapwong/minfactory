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
| MINRPS-R-003 | Abhängigkeit der Unicode- und Unique-Semantik von MariaDB-Version, Zeichensatz und Kollation | Unicode- und Unique-Semantik vor Migration anhand realer DB prüfen, auch Emojis und kanonisch äquivalente Zeichen                                                                               |
| MINRPS-R-004 | Konflikte und ungültige Namen bei Datenmigration                                             | Vor Migration Konflikte und ungültige Namen ermitteln, Backup und kontrollierte Schreibpause; keine automatische Löschung oder Umbenennung                                                                       |
| MINRPS-R-005 | Integrationsrisiken bei Unit-Tests als automatisiertem Standard                              | Manuelle Prüfung realer Race Conditions, Socket-Kompatibilität, DB-Migration und Neustart                                                                                                       |
| MINRPS-R-006 | Vollständige Listen und Snapshots, unbegrenzte fachliche Teilnehmerzahlen                    | Ressourcen- und Übertragungsaufwand beobachten; keine unbegründeten Kapazitätsgrenzen einführen                                                                                                 |
| MINRPS-R-007 | Veraltete REST-Löschversionen und Snapshot-Reihenfolge                                            | REST-Versionsprüfung sowie geordnete Socket-Verarbeitung und Projektion sicherstellen; keine verspäteten alten Snapshots; keine erneute Gültigkeit alter Versionen; siehe MINRPS-O-001 |
| MINRPS-R-008 | Unbekannter REST-Ausgang trotz manuellem Refresh                                             | In-flight Backend-Operation kann noch abschließen; erneute serverseitige Integritätsprüfung, keine Erfolgsvortäuschung                                                                          |
| MINRPS-R-009 | Ergebnisdauer und Disconnect-Erkennung abhängig von Transport                                | Server bestimmt Ergebnisphase; Cleanup bei erkanntem Disconnect, nicht garantiert zum physikalischen Verbindungsverlust                                                                         |
| MINRPS-R-010 | Browser-Navigationsschutz                                                                    | Browserabhängige beforeunload-Einschränkungen, keine garantierte Abfrage bei jedem Prozessabbruch                                                                                               |
| MINRPS-R-011 | Getrenntes Frontend-/Backend-Deployment                                                      | Paralleles Deployment gemäß MINFACTORY-ADR-019; Git-SHA-Prüfung gemäß MINFACTORY-ADR-020 verhindert inkompatible Mutationen, bei Abweichung manuelles Neuladen und gegebenenfalls Fix Forward   |

Single Instance, flüchtiger Match-Zustand und Unit-Test-Strategie sind bewusste Architekturentscheidungen, nicht pauschal technische Schulden.

## 11.2 Offene Architekturentscheidungen

| ID           | Offener Punkt            | Erforderliche Festlegung                                                                                                                                                                                 |
| ------------ | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| MINRPS-O-001 | Vergabe der REST-Löschversion | Verfahren für monoton steigende, auch nach Neustart und Neuerzeugung eines Matches nicht erneut gültige Versionswerte gemäß MINFACTORY-ADR-015 festlegen.                                                |
| MINRPS-O-002 | Unicode und Kollation    | Atomare Namenseindeutigkeit neuer Spiele trotz möglicher Bestandskonflikte, konkrete MariaDB-Kollation und Graphem-Längensemantik unter Berücksichtigung der MariaDB-Version, kanonischer Unicode-Äquivalenz, Groß-/Kleinschreibung, Akzentsensitivität und Frontend-Suche festlegen. |
| MINRPS-O-003 | Schnittstellenbezeichner | Konkrete Event- und Fehlercode-Namen gemäß Plattformkonventionen festlegen; die dokumentierte Semantik bleibt verbindlich.                                                                               |
