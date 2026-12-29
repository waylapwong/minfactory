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

## 11.2 Offene Architekturentscheidungen

| ID             | Offener Punkt                                                                                | Vorschlag / erforderliche Entscheidung                                                                                                                                                                                                                                                                                                      |
| -------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| MINPOKER-O-001 | Zeit der bei Neustart verworfenen Hand                                                       | Fachlich klären, ob deren aktive Zeit verworfen wird oder gesondert dauerhaft erfasst werden soll; Ausfallzeit bleibt ausgeschlossen.                                                                                                                                                                                                       |
| MINPOKER-O-003 | Gastcredential, Cross-Origin-Browserkonfiguration und Wiedererkennung                        | Sitzungsgebundenes opakes Credential; konkrete Cookie-/Token-Konfiguration, CSRF/XSS-Schutz, serverseitiger Ablauf/Widerruf und Umgang mit Browser-Sitzungswiederherstellung festlegen. Kein dauerhafter Browsernachweis und keine automatische Sitzfreigabe. Keine absolute Sperrgarantie bei absichtlich neuer Gastidentität versprechen. |
| MINPOKER-O-004 | Dauerhafte Verwaltung während laufender Hand                                                 | Behandlung von Ausscheiden, Entfernung, Sperren und Accountlöschung bei Verlust der offenen Hand konkretisieren; Accountlöschung gemäß MINFACTORY-ADR-010 bleibt wirksam.                                                                                                                                                                   |
| MINPOKER-O-005 | Mehrinstanzbetrieb und Deployment-Überlappung                                                | Tatsächliche Heroku-Topologie prüfen; zunächst eindeutige aktive Spiel-/Scheduler-Instanz gewährleisten; erst bei Bedarf verteiltes Routing und Ownership.                                                                                                                                                                                  |
| MINPOKER-O-006 | REST-Konfliktstrategie und Deduplizierung                                                    | Bedarf und Verfahren für REST-Versionierung gemäß Plattformvertrag, Socket-ACK-/Snapshot-Zuordnung und notwendige Deduplizierungsfenster konkretisieren; keine Socket-Ressourcenversion und keine Handhistorie einführen.                                                                                                                   |
| MINPOKER-O-007 | Fachliche Randfälle bei terminaler Ergebnisphase und ausschließlich All-in-/Sit-out-Spielern | Reihenfolge von Ergebnisanzeige, terminaler Veröffentlichung, freiwilliger Kartenaufdeckung und automatischer Pause fachlich präzisieren, falls sie kollidieren; kein neuer Zustand ohne Bedarf.                                                                                                                                            |
| MINPOKER-O-008 | Exklusive Teilnahme bei Kontowechsel oder verlorener Gastidentität                           | Bekannte Gastteilnahme beim Wechsel zur Accountteilnahme zuverlässig erkennen und vorheriges ausdrückliches Leave durchsetzen; getrennte Principals sowie alte Nachweise dürfen keinen Sitz übernehmen. Beschränkung über verschiedene anonyme Geräte hinweg ist technisch nicht beweisbar.                                                 |
| MINPOKER-O-009 | Skalierung und Qualitätsschwellen                                                            | Lasttests/Beobachtung vor Festlegung von Kapazität, Latenz, Betriebs-SLAs.                                                                                                                                                                                                                                                                  |

Diese offenen Architekturentscheidungen benötigen eine gesonderte Abstimmung.
