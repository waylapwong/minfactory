# 10. Qualitätsanforderungen

## Inhaltsverzeichnis

- [10.1 Produktspezifische Prüffälle](#101-produktspezifische-prüffälle)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/10-quality-requirements.md).

## 10.1 Produktspezifische Prüffälle

| ID              | Ausgangssituation und Ereignis                                              | Erwartetes Systemverhalten                                                                                  | Prüfkriterium / Nachweis    | Fachbezug / Qualitätsziel |
| --------------- | --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | --------------------------- | ------------------------- |
| MINSPLIT-QS-001 | Gruppenanlage: Creator + eine weitere Person                                | ACTIVE, Ersteller aktiv, 2 Personen, `version=1`, Join-Sequenzen 1/2, Link erzeugt                          | Nicht separat spezifiziert. | —                         |
| MINSPLIT-QS-002 | Gruppenanlage: Nur Creator                                                  | Abweisung, keine Gruppe                                                                                     | Nicht separat spezifiziert. | —                         |
| MINSPLIT-QS-003 | Eindeutige Namen: `" Anna "` und `"anna"`                                   | Trim, case-insensitiv Konflikt; auch bei entferntem Datensatz reserviert                                    | Nicht separat spezifiziert. | —                         |
| MINSPLIT-QS-004 | Umbenennen: Ben → Benjamin                                                  | Eigenes Rename-Ereignis alt/neu; historische Chronik zeigt aktuellen Namen                                  | Nicht separat spezifiziert. | —                         |
| MINSPLIT-QS-005 | Gruppen-Version: Zwei Anfragen mit gleicher `expectedVersion`               | Nur erste Änderung gewinnt, Version nur einmal erhöht; zweite 409                                           | Nicht separat spezifiziert. | —                         |
| MINSPLIT-QS-006 | Gruppenentfernung: Ben hat 2 gültige Ausgaben; Anna Ersatz                  | 2 Stornos + 2 neue Ausgaben + Entfernen mit je eigenem Event; **eine** Versionserhöhung; Betrag unverändert | Nicht separat spezifiziert. | —                         |
| MINSPLIT-QS-007 | Rollback: Zweite Ersatzbuchung schlägt fehl                                 | Keine Entfernung/Storno/Neuanlage/Events persistieren                                                       | Nicht separat spezifiziert. | —                         |
| MINSPLIT-QS-008 | Mindestgröße: Bei 2 Aktiven einen entfernen                                 | Abweisung; Ersteller nie entfernbar                                                                         | Nicht separat spezifiziert. | —                         |
| MINSPLIT-QS-009 | Buchungsreihenfolge: Gleicher Zeitstempel bei verschiedenen Ausgaben        | Streng aufsteigende eindeutige Buchungsnummer entscheidet, wer Rest trägt                                   | Nicht separat spezifiziert. | —                         |
| MINSPLIT-QS-010 | Volle Teilbarkeit: Anna zahlt 600 Cent, 3 Aktive                            | `T=V=600`, `q=200`, `r=0`, Ben/Clemens zahlen je 200 an Anna                                                | Nicht separat spezifiziert. | —                         |
| MINSPLIT-QS-011 | Rest-Cent: Anna 4 Cent, danach Ben 3 Cent, 5 Aktive                         | `T=7`, `V=5`, `q=1`, `r=2`; Ben trägt 2 Cent, berücksichtigt Ben 1 und Anna 4                               | Nicht separat spezifiziert. | —                         |
| MINSPLIT-QS-012 | Weniger als Personen: Anna zahlt 3 Cent, 5 Aktive                           | `V=0`, `r=3`, keine Ausgleichszahlungen, Abrechnung trotzdem startbar                                       | Nicht separat spezifiziert. | —                         |
| MINSPLIT-QS-013 | Storno: Anna 1000 Cent storniert, Ben 600 Cent gültig, 3 Aktive             | `T=600`, `q=200`, Annas Storno bleibt sichtbar, nicht berücksichtigt                                        | Nicht separat spezifiziert. | —                         |
| MINSPLIT-QS-014 | Deterministischer Plan: Join-Reihenfolge A,B,C,D; Salden `+5,+5,-5,-5` Cent | C→A 5 Cent, D→B 5 Cent, sonst nichts; reproduzierbar                                                        | Nicht separat spezifiziert. | —                         |
| MINSPLIT-QS-015 | Zahlung: Ein vorgeschlagener Transfer bestätigt                             | Status CONFIRMED, einmaliger Versionsanstieg, Salden Zahler +Betrag / Empfänger -Betrag                     | Nicht separat spezifiziert. | —                         |
| MINSPLIT-QS-016 | Zahlungsstorno: CONFIRMED → OPEN                                            | Ein Chronikevent; Salden/Progress zurück, fixer Plan unverändert                                            | Nicht separat spezifiziert. | —                         |
| MINSPLIT-QS-017 | Doppelbestätigung: Zwei konkurrierende Bestätigungen                        | Nur eine erfolgreich; andere 409, keine doppelten Events                                                    | Nicht separat spezifiziert. | —                         |
| MINSPLIT-QS-018 | Schließen mit offenem Plan: Ein Transfer offen, Status CLOSED               | Nach UI-Warnung zulässig; Transfer offen und lesbar; danach keine Zahlungsänderung                          | Nicht separat spezifiziert. | —                         |
| MINSPLIT-QS-019 | Löschen: Falscher Bestätigungsname / richtige Angabe                        | Falscher Name: keine Löschung; richtig: alle abhängigen Daten/Token weg                                     | Nicht separat spezifiziert. | —                         |
| MINSPLIT-QS-020 | Linkrotation: Zwei Versuche mit alter Version                               | Eine Rotation erfolgreich; alter Link sofort neutral 404, zweiter 409                                       | Nicht separat spezifiziert. | —                         |
| MINSPLIT-QS-021 | Sicherheitsmodell: Öffentlich `actorParticipantId` behauptet Creator        | Keine administrativen Berechtigungen; aktive Actor-ID für Fachereignisse ausreichend                        | Nicht separat spezifiziert. | —                         |
| MINSPLIT-QS-022 | Frontend: 409 bei unsaved Form                                              | Eingaben bleiben; Neuladen/Verwerfen nur bestätigt                                                          | Nicht separat spezifiziert. | —                         |
| MINSPLIT-QS-023 | Frontend: SETTLING mit 0 Zahlungen                                          | 100% fachlicher Abschluss ohne Division durch 0 und ohne auswählbare Zahlungen                              | Nicht separat spezifiziert. | —                         |
| MINSPLIT-QS-024 | Frontend: CLOSED                                                            | Salden, Chronik, offene Zahlungen lesbar, keine Schreibaktionen                                             | Nicht separat spezifiziert. | —                         |
