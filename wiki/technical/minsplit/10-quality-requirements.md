# 10. Qualitätsanforderungen

## Inhaltsverzeichnis

- [10.1 Produktspezifische Prüffälle](#101-produktspezifische-prüffälle)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/10-quality-requirements.md).

## 10.1 Produktspezifische Prüffälle

| Bereich                    | Eingabe/Aktion                                          | Erwartung                                                                                                   |
| -------------------------- | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Gruppenanlage              | Creator + eine weitere Person                           | ACTIVE, Ersteller aktiv, 2 Personen, `version=1`, Join-Sequenzen 1/2, Link erzeugt                          |
| Gruppenanlage              | Nur Creator                                             | Abweisung, keine Gruppe                                                                                     |
| Eindeutige Namen           | `" Anna "` und `"anna"`                                 | Trim, case-insensitiv Konflikt; auch bei entferntem Datensatz reserviert                                    |
| Umbenennen                 | Ben → Benjamin                                          | Eigenes Rename-Ereignis alt/neu; historische Chronik zeigt aktuellen Namen                                  |
| Gruppen-Version            | Zwei Anfragen mit gleicher `expectedVersion`            | Nur erste Änderung gewinnt, Version nur einmal erhöht; zweite 409                                           |
| Gruppenentfernung          | Ben hat 2 gültige Ausgaben; Anna Ersatz                 | 2 Stornos + 2 neue Ausgaben + Entfernen mit je eigenem Event; **eine** Versionserhöhung; Betrag unverändert |
| Rollback                   | Zweite Ersatzbuchung schlägt fehl                       | Keine Entfernung/Storno/Neuanlage/Events persistieren                                                       |
| Mindestgröße               | Bei 2 Aktiven einen entfernen                           | Abweisung; Ersteller nie entfernbar                                                                         |
| Buchungsreihenfolge        | Gleicher Zeitstempel bei verschiedenen Ausgaben         | Streng aufsteigende eindeutige Buchungsnummer entscheidet, wer Rest trägt                                   |
| Volle Teilbarkeit          | Anna zahlt 600 Cent, 3 Aktive                           | `T=V=600`, `q=200`, `r=0`, Ben/Clemens zahlen je 200 an Anna                                                |
| Rest-Cent                  | Anna 4 Cent, danach Ben 3 Cent, 5 Aktive                | `T=7`, `V=5`, `q=1`, `r=2`; Ben trägt 2 Cent, berücksichtigt Ben 1 und Anna 4                               |
| Weniger als Personen       | Anna zahlt 3 Cent, 5 Aktive                             | `V=0`, `r=3`, keine Ausgleichszahlungen, Abrechnung trotzdem startbar                                       |
| Storno                     | Anna 1000 Cent storniert, Ben 600 Cent gültig, 3 Aktive | `T=600`, `q=200`, Annas Storno bleibt sichtbar, nicht berücksichtigt                                        |
| Deterministischer Plan     | Join-Reihenfolge A,B,C,D; Salden `+5,+5,-5,-5` Cent     | C→A 5 Cent, D→B 5 Cent, sonst nichts; reproduzierbar                                                        |
| Zahlung                    | Ein vorgeschlagener Transfer bestätigt                  | Status CONFIRMED, einmaliger Versionsanstieg, Salden Zahler +Betrag / Empfänger -Betrag                     |
| Zahlungsstorno             | CONFIRMED → OPEN                                        | Ein Chronikevent; Salden/Progress zurück, fixer Plan unverändert                                            |
| Doppelbestätigung          | Zwei konkurrierende Bestätigungen                       | Nur eine erfolgreich; andere 409, keine doppelten Events                                                    |
| Schließen mit offenem Plan | Ein Transfer offen, Status CLOSED                       | Nach UI-Warnung zulässig; Transfer offen und lesbar; danach keine Zahlungsänderung                          |
| Löschen                    | Falscher Bestätigungsname / richtige Angabe             | Falscher Name: keine Löschung; richtig: alle abhängigen Daten/Token weg                                     |
| Linkrotation               | Zwei Versuche mit alter Version                         | Eine Rotation erfolgreich; alter Link sofort neutral 404, zweiter 409                                       |
| Sicherheitsmodell          | Öffentlich `actorParticipantId` behauptet Creator       | Keine administrativen Berechtigungen; aktive Actor-ID für Fachereignisse ausreichend                        |
| Frontend                   | 409 bei unsaved Form                                    | Eingaben bleiben; Neuladen/Verwerfen nur bestätigt                                                          |
| Frontend                   | SETTLING mit 0 Zahlungen                                | 100% fachlicher Abschluss ohne Division durch 0 und ohne auswählbare Zahlungen                              |
| Frontend                   | CLOSED                                                  | Salden, Chronik, offene Zahlungen lesbar, keine Schreibaktionen                                             |
