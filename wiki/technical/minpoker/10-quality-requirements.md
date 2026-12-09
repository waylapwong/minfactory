# 10. Qualitätsanforderungen

## Inhaltsverzeichnis

- [10.1 Qualitätsszenarien](#101-qualitätsszenarien)
- [10.2 Teststrategie](#102-teststrategie)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/10-quality-requirements.md).

## 10.1 Qualitätsszenarien

Die fachlichen [56 Prüffälle](../../business/minpoker/04-verification.md) sind die Basis. Die folgenden technischen Szenarien ergänzen sie; keine Tests wurden durch dieses Dokumentationsticket ausgeführt.

| ID   | Stimulus und Umgebung                                                          | Erwartete messbare Reaktion                                                                                      | Fachbezug           |
| ---- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- | ------------------- |
| MINPOKER-QS-001 | Ungültiger Raise oder Aktion außerhalb Zug                                     | Keine Mutation, keine neue Version, verständlicher Fehler                                                       | MINPOKER-V-016–MINPOKER-V-019, MINPOKER-V-043       |
| MINPOKER-QS-002 | Zufällige gültige Handfolgen mit All-ins/Side Pots                             | Summe der Chips gemäß Invariante, keine doppelte Karte, korrekte Gewinner pro Pot                                | MINPOKER-V-014, MINPOKER-V-021–MINPOKER-V-024, MINPOKER-V-047 |
| MINPOKER-QS-003 | Zwei parallele Sitzansprüche oder Teilnahmen in zwei Partien                   | Genau ein gültiger Commit je Sitz bzw. Principal                                                                 | MINPOKER-V-002, MINPOKER-V-005          |
| MINPOKER-QS-004 | Wiederholter Command und Timeout gleichzeitig                                  | Höchstens eine fachliche Wirkung; alter Turn-/Timer-Identifier wirkungslos                                       | MINPOKER-V-031, MINPOKER-V-043          |
| MINPOKER-QS-005 | Zuschauer, Ersteller, anderer Spieler oder alter Socket fragt private Daten ab | Null unberechtigte Karten/Credentials in Payloads, Logs und Fehlermeldungen                                      | MINPOKER-V-004, MINPOKER-V-042          |
| MINPOKER-QS-006 | Verbindungswechsel und verspäteter Disconnect                                  | Neue Session bleibt gültig; alter Socket kann nicht handeln oder private Karten empfangen                        | MINPOKER-V-004, MINPOKER-V-032          |
| MINPOKER-QS-007 | DB-Fehler vor Commit; verlorenes Event nach Commit                             | Kein bestätigter Teilzustand; nach Sync exakt letzter gültiger Commit                                            | MINPOKER-V-043, MINPOKER-V-046          |
| MINPOKER-QS-008 | Neustart mit offener Hand, Side Pot und Timer                                  | Letzter bestätigter Turnierstand erhalten; offene Hand verworfen, keine Chips aus der verlorenen Hand übertragen; pausiert, neue Hand beim Fortsetzen                 | MINPOKER-V-034, MINPOKER-V-044          |
| MINPOKER-QS-009 | Nicht rehydrierbarer Zustand                                                   | Fehlerabbruch ohne erfundenen Sieger; unbekannte Daten gekennzeichnet                                            | MINPOKER-V-045, MINPOKER-V-055          |
| MINPOKER-QS-010 | Pause mit 17 Sekunden, spätere Fortsetzung                                     | Verbleibende 17 Sekunden im logischen Zeitmodell; alte Callbacks ignoriert                                       | MINPOKER-V-034                |
| MINPOKER-QS-011 | Abbruch bei offenen Einsätzen und ausgeschiedenem Spieler                      | Keine weitere Karte/Potverteilung; Erstattung und Entnahme korrekt; Handzähler unverändert                       | MINPOKER-V-036, MINPOKER-V-049          |
| MINPOKER-QS-012 | Terminale Summary / Löschung                                                   | Ergebnis schreibgeschützt, nicht in öffentlicher Liste; nach Delete keine Wiederbelebung durch Timer/Cache       | MINPOKER-V-008, MINPOKER-V-037, MINPOKER-V-041    |
| MINPOKER-QS-013 | Kleine und große Viewports, Tastatur, Disconnect                               | Sechs Plätze nachvollziehbar, erlaubte Aktionen erreichbar, keine Aktionen im unsynchronisierten Zustand         | MINPOKER-V-038–MINPOKER-V-039, MINPOKER-V-046, MINPOKER-V-054 |
| MINPOKER-QS-014 | Änderung einer fachlichen Regel                                                | Autoritative Entscheidung an genau einer fachlichen Stelle, keine duplizierte Wettrechnung im Client             | MINPOKER-REQ-017–MINPOKER-REQ-071            |
| MINPOKER-QS-015 | Viele Zuschauer bei sechs Spielern                                             | Keine fachliche Beeinflussung; Übertragung und Speicher messen, keine willkürliche fachliche Zuschauerobergrenze | MINPOKER-REQ-009–MINPOKER-REQ-016               |

Quantitative Last-/Latenzziele sind noch nicht festgelegt. Messungen müssen vor Festlegung sinnvoller Grenzwerte erfolgen.

## 10.2 Teststrategie

| Ebene                     | Geplante Prüfungen / bestehende Konvention                                                                                                                                                                                |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Domain                    | Vitest-Unit-Tests für Root, Hand, Karten/Ranking, No-Limit-Regeln, Potberechnung, Platzierungen; feste Deckreihenfolge und kontrollierte Zeit, Grenzwerte der SRS                                                           |
| Application               | Vitest mit vorhandenen Mock-Providern für Repositories, Policies, Uhr/Scheduler und Room-System; Commit/Rejection, Version, Deduplizierung, Handgrenzen, Projektion                                                  |
| Adapter/Mapper            | DTO-/Command-Validierung, öffentliche/private Payload-Felder, Entity-Roundtrip, keine Credentials/Karten in Logs                                                                                                          |
| Frontend                  | Vitest mit Angular TestBed, vorhandene zentrale Mocks; Subscription-Lifecycle, stale Snapshot, Reconnect, erlaubte Aktionen, Eingabeeinheit, responsive Views                                                                  |
| Persistenz und Konkurrenz | Technische Prüfszenarien an realer DB für Locks/Unique Constraints, Crash zwischen Commit/Emit, Migration/Roundtrip; gezielte manuelle Systemprüfungen gemäß [Plattform-Teststrategie](../minfactory/10-quality-requirements.md) |

Fachliche Fälle MINPOKER-V-001–MINPOKER-V-008, MINPOKER-V-028, MINPOKER-V-052 decken Identität/Zugang ab; MINPOKER-V-009–MINPOKER-V-024, MINPOKER-V-039, MINPOKER-V-047–MINPOKER-V-048, MINPOKER-V-053–MINPOKER-V-054 Pokerregeln; MINPOKER-V-025–MINPOKER-V-037, MINPOKER-V-040–MINPOKER-V-041, MINPOKER-V-049–MINPOKER-V-051, MINPOKER-V-056 Lebenszyklus/Timer; MINPOKER-V-042–MINPOKER-V-046, MINPOKER-V-055 Integrität und Neustart. Alle Fälle werden bei Implementierung auf zuständige Tests/Prüfungen abgebildet. Tests kontrollieren fachliche Ergebnisse statt bloßer Existenz, verwenden keine probabilistischen Shuffle-Assertions und setzen Mock-Zustände zurück.

Bei Implementierung gelten die bestehenden Skripte und Prüfungen aus AGENTS.md. Dieses Ticket ändert ausschließlich Markdown; Softwaretests, Build und Laufzeitmessungen sind nicht Bestandteil der ausgeführten Verifikation.
