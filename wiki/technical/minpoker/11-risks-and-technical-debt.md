# 11. Risiken und technische Schulden

## Inhaltsverzeichnis

- [11.1 Architekturrisiken](#111-architekturrisiken)
- [11.2 Offene Architekturentscheidungen](#112-offene-architekturentscheidungen)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/11-risks-and-technical-debt.md).

## 11.1 Architekturrisiken

Die folgenden Risiken und Zielvorgaben sind nach technischer Priorität eingeordnet.

| ID             | Ziel / Risiko                                                                                                                    | Priorität |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------- | --------- |
| MINPOKER-R-001 | Name 1–64 nach Plattformregeln, öffentlich, feste Konfiguration; alte Links und Zustände bei Umstellung vollständig invalidieren | Hoch      |
| MINPOKER-R-002 | Gastzugang und öffentliche Summary durch getrennte Principal-/Policy-Verantwortlichkeiten absichern                              | Hoch      |
| MINPOKER-R-003 | Nur berechtigter Ersteller, erlaubte Status, atomare Löschung inkl. Live-Zustand                                                 | Hoch      |
| MINPOKER-R-004 | Keine Sitzwechsel/späte aktive Teilnahme; eindeutige unveränderliche Teilnehmernamen ab Join                                     | Hoch      |
| MINPOKER-R-005 | Startvoraussetzung, 1.000 Chips, Dealer-Ziehung, Blindplan                                                                       | Hoch      |
| MINPOKER-R-006 | Finished/Aborted, vollständige Domain-Regeln, Summary                                                                            | Hoch      |
| MINPOKER-R-007 | Verlust von Partiedaten bei Neustart durch dauerhafte Turnierstände an Handgrenzen begrenzen                                     | Kritisch  |
| MINPOKER-R-008 | Sitzreservierung auch bei Gastnachweisverlust, manuelle Wiederverbindung und ausdrückliche Aufgabe getrennt                      | Hoch      |
| MINPOKER-R-009 | Exklusive Session/Teilnahme, sichere Join-Reihenfolge, alte Verbindung entziehen                                                 | Hoch      |
| MINPOKER-R-010 | Keine Kartendaten in Logs; pseudonyme IDs und explizite Projektionen                                                             | Kritisch  |
| MINPOKER-R-011 | Alte/falsche Daten und Karten bei Rollenwechsel; geordnete empfängerbezogene Snapshots                                           | Hoch      |
| MINPOKER-R-012 | Sichere Zufallsquelle, flüchtige Reihenfolge, kontrollierbare Tests                                                              | Hoch      |
| MINPOKER-R-013 | Autoritative Aktionsmöglichkeiten, Werte und Karten; keine Client-Regelduplikation                                               | Hoch      |
| MINPOKER-R-014 | Aktuelle öffentliche Liste und Status aus konsistenter Quelle                                                                    | Mittel    |
| MINPOKER-R-015 | Konkurrenz, doppelte Aktion und stale Timer absichern                                                                            | Hoch      |

## 11.2 Abgestimmte Architekturentscheidungen

| ID             | Entscheidung                                                                                                                                                                                                                              |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| MINPOKER-O-001 | Bei Neustart entfällt die aktive Zeit der verworfenen Hand. Wiederherstellung erfolgt mit der bestätigten Zeit der letzten Handgrenze. Ausfallzeit zählt nicht.                                                                           |
| MINPOKER-O-003 | Opaker Gastnachweis in einem sitzungsgebundenen Cookie. Ohne gültigen Nachweis keine Wiederverbindung oder Sitzübernahme. Browser können Sitzungen wiederherstellen, daher zusätzlich serverseitige Prüfung und Widerruf vorsehen.        |
| MINPOKER-O-004 | Ausscheiden und Entfernen sind auch während einer Hand zulässig. Fold und Reststack-Entnahme erfolgen nach SRS; All-in bleibt bis Handabschluss gewinnberechtigt. Sperre bei Entfernung und Accountlöschung bleiben bei Recovery wirksam. |
| MINPOKER-O-005 | Genau eine aktive Spiel-/Scheduler-Instanz, auch bei Deployment-Überlappung. Vor Übergabe alte Instanz stoppen oder Spielsteuerung sperren. Verteiltes Ownership erst bei belegtem Bedarf.                                                |
| MINPOKER-O-006 | Aktionsbutton nach erstem Klick bis zum ACK deaktivieren. Server verhindert doppelte Wirkung und lehnt veraltete Aktionen ab. Zustandsklärung erfolgt manuell. REST nutzt atomare Prüfungen und bei Bedarf Plattform-Versionierung.       |
| MINPOKER-O-007 | Turniersieg nach Ende der Ergebnisanzeige einschließlich möglicher freiwilliger Kartenaufdeckung veröffentlichen. Steht das Turnierende fest, keine weitere Hand und keine automatische Sit-out-Pause beginnen.                           |
| MINPOKER-O-008 | Vor Account-Teilnahme muss eine bekannte Gastteilnahme derselben Browsersitzung ausdrücklich verlassen werden. Kein Sitztransfer; anonyme Identitäten auf verschiedenen Geräten sind nicht zuverlässig zuzuordnen.                        |
| MINPOKER-O-009 | Keine feste Kapazitäts- oder Latenzgrenze vorgeben. Lasttests und Beobachtung liefern die Grundlage für spätere Zielwerte.                                                                                                                |

Die Entscheidungen werden in den jeweiligen Kapiteln konkretisiert. Technische Details und Betriebsnachweise bleiben im Rahmen der Umsetzung zu prüfen.
