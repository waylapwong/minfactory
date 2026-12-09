# 10. Qualitätsanforderungen

## Inhaltsverzeichnis

- [10.1 Qualitätsszenarien](#101-qualitätsszenarien)
- [10.2 Teststrategie](#102-teststrategie)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/10-quality-requirements.md).

## 10.1 Qualitätsszenarien

Die fachlichen [56 Prüffälle](../../business/minpoker/04-verification.md) sind die Basis. Die folgenden technischen Szenarien ergänzen sie; keine Tests wurden durch dieses Dokumentationsticket ausgeführt.

| ID   | Stimulus und Umgebung                                                          | Erwartete messbare Reaktion                                                                                      | Fachbezug           |
| ---- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- | ------------------- |
| Q-01 | Ungültiger Raise oder Aktion außerhalb Zug                                     | Keine Mutation, keine neue Revision, verständlicher Fehler                                                       | V-16–19, V-43       |
| Q-02 | Zufällige gültige Handfolgen mit All-ins/Side Pots                             | Summe der Chips gemäß Invariante, keine doppelte Karte, korrekte Gewinner pro Pot                                | V-14, V-21–24, V-47 |
| Q-03 | Zwei parallele Sitzansprüche oder Teilnahmen in zwei Partien                   | Genau ein gültiger Commit je Sitz bzw. Principal                                                                 | V-02, V-05          |
| Q-04 | Wiederholter Command und Timeout gleichzeitig                                  | Höchstens eine fachliche Wirkung; alter Turn-/Timer-Identifier wirkungslos                                       | V-31, V-43          |
| Q-05 | Zuschauer, Ersteller, anderer Spieler oder alter Socket fragt private Daten ab | Null unberechtigte Karten/Credentials in Payloads, Logs und Fehlermeldungen                                      | V-04, V-42          |
| Q-06 | Verbindungswechsel und verspäteter Disconnect                                  | Neue Session bleibt gültig; alter Socket kann nicht handeln oder private Karten empfangen                        | V-04, V-32          |
| Q-07 | DB-Fehler vor Commit; verlorenes Event nach Commit                             | Kein bestätigter Teilzustand; nach Sync exakt letzter gültiger Commit                                            | V-43, V-46          |
| Q-08 | Neustart mit offener Hand, Side Pot und Timer                                  | Gleiche Karten, Stacks, Beiträge, Positionen und belastbare Restzeit; pausiert, kein Neu-Shuffle                 | V-34, V-44          |
| Q-09 | Nicht rehydrierbarer Zustand                                                   | Fehlerabbruch ohne erfundenen Sieger; unbekannte Daten gekennzeichnet                                            | V-45, V-55          |
| Q-10 | Pause mit 17 Sekunden, spätere Fortsetzung                                     | Verbleibende 17 Sekunden im logischen Zeitmodell; alte Callbacks ignoriert                                       | V-34                |
| Q-11 | Abbruch bei offenen Einsätzen und ausgeschiedenem Spieler                      | Keine weitere Karte/Potverteilung; Erstattung und Entnahme korrekt; Handzähler unverändert                       | V-36, V-49          |
| Q-12 | Terminale Summary / Löschung                                                   | Ergebnis schreibgeschützt, nicht in öffentlicher Liste; nach Delete keine Wiederbelebung durch Timer/Cache       | V-08, V-37, V-41    |
| Q-13 | Kleine und große Viewports, Tastatur, Disconnect                               | Sechs Plätze nachvollziehbar, erlaubte Aktionen erreichbar, keine Aktionen im unsynchronisierten Zustand         | V-38–39, V-46, V-54 |
| Q-14 | Änderung einer fachlichen Regel                                                | Autoritative Entscheidung an genau einer fachlichen Stelle, keine duplizierte Wettrechnung im Client             | MP-03–10            |
| Q-15 | Viele Zuschauer bei sechs Spielern                                             | Keine fachliche Beeinflussung; Übertragung und Speicher messen, keine willkürliche fachliche Zuschauerobergrenze | MP-02               |

Quantitative Last-/Latenzziele und akzeptable Checkpoint-Abweichung sind noch nicht festgelegt. Messungen müssen vor Festlegung sinnvoller Grenzwerte erfolgen.

## 10.2 Teststrategie

| Ebene                     | Geplante Prüfungen / bestehende Konvention                                                                                                                                                                                |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Domain                    | Jest-Unit-Tests für Root, Hand, Karten/Ranking, No-Limit-Regeln, Potberechnung, Platzierungen; feste Deckreihenfolge und kontrollierte Zeit, Grenzwerte der SRS                                                           |
| Application               | Jest mit vorhandenen Mock-Providern für Repositories, Policies, Uhr/Scheduler und Room-System; Commit/Rejection, Revision, Deduplizierung, Wiederherstellung, Projektion                                                  |
| Adapter/Mapper            | DTO-/Command-Validierung, öffentliche/private Payload-Felder, Entity-Roundtrip, keine Credentials/Karten in Logs                                                                                                          |
| Frontend                  | Jasmine/Karma/TestBed, vorhandene zentrale Mocks; Subscription-Lifecycle, stale Snapshot, Reconnect, erlaubte Aktionen, Eingabeeinheit, responsive Views                                                                  |
| Persistenz und Konkurrenz | Technische Prüfszenarien an realer DB für Locks/Unique Constraints, Crash zwischen Commit/Emit, Migration/Roundtrip; zusätzliche automatisierte Integrations-/E2E-Suiten nur nach ausdrücklicher Freigabe gemäß AGENTS.md |

Fachliche Fälle V-01–08, V-28, V-52 decken Identität/Zugang ab; V-09–24, V-39, V-47–48, V-53–54 Pokerregeln; V-25–37, V-40–41, V-49–51, V-56 Lebenszyklus/Timer; V-42–46, V-55 Integrität/Recovery. Alle Fälle werden bei Implementierung auf zuständige Tests/Prüfungen abgebildet. Tests kontrollieren fachliche Ergebnisse statt bloßer Existenz, verwenden keine probabilistischen Shuffle-Assertions und setzen Mock-Zustände zurück.

Bei Implementierung gelten die bestehenden Skripte und Prüfungen aus AGENTS.md. Dieses Ticket ändert ausschließlich Markdown; Softwaretests, Build und Laufzeitmessungen sind nicht Bestandteil der ausgeführten Verifikation.
