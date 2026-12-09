# 4. Verifikation

## Inhaltsverzeichnis

- [4.1 Fachliche Prüffälle](#41-fachliche-prüffälle)
- [4.2 Konflikt-, Berechtigungs- und Zeitgrenzen](#42-konflikt--berechtigungs--und-zeitgrenzen)
- [4.3 Beispiele für Versionskonflikte](#43-beispiele-für-versionskonflikte)

## 4.1 Fachliche Prüffälle

Die folgenden Prüffälle beschreiben die Verifikation des Soll-Zustands aus [Kapitel 3](03-specific-requirements.md). Sie sind keine Aussage über bereits ausgeführte oder bestandene Tests.

| ID | Anforderungen                       | Prüfung und erwartetes Ergebnis                                                                                                                                                                                  |
| --- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| MINADVENT-V-001 | MINADVENT-REQ-001–MINADVENT-REQ-002 | Kalender mit vergangenen, aktuellen und zukünftigen Jahren anlegen; Titel, Empfängername, Jahr, 24 leere Türchen und unveränderliches Jahr prüfen.                                                               |
| MINADVENT-V-002 | MINADVENT-REQ-003–MINADVENT-REQ-008 | Alle Kalenderzustände, Übergänge, Freigabelinks, Linkerneuerung/Widerruf und Widmung prüfen; ungültige Links gewähren keinen Zugriff.                                                                            |
| MINADVENT-V-003 | MINADVENT-REQ-009–MINADVENT-REQ-011 | Türchentext speichern, öffnen, erneut ansehen, schließen und erneut öffnen; Zustände, Öffnungszeitpunkt und Berechtigungen prüfen.                                                                               |
| MINADVENT-V-004 | MINADVENT-REQ-012–MINADVENT-REQ-013 | Reaktionen setzen, ändern, entfernen, unverändert wiederholen und beim Schließen löschen; archivierte Reaktionen bleiben lesbar.                                                                                 |
| MINADVENT-V-005 | MINADVENT-REQ-014–MINADVENT-REQ-019 | Vor, am und nach Dezemberbeginn sowie am jeweiligen Freigabetag und in späteren Jahren prüfen; Zeitzone Europe/Berlin beachten.                                                                                  |
| MINADVENT-V-006 | MINADVENT-REQ-020–MINADVENT-REQ-021 | Archivieren und wiederherstellen unabhängig vom Datum; Link, Inhalte und Zustände erhalten; keine automatische Archivierung.                                                                                     |
| MINADVENT-V-007 | MINADVENT-REQ-022                   | Kalender in jedem Zustand sowie Account mit mehreren Kalendern löschen; eigene Daten und Links dauerhaft ungültig, accountunabhängige Empfängeraktionen an fremden Kalendern bleiben nach deren Regeln erhalten. |
| MINADVENT-V-008 | MINADVENT-REQ-023–MINADVENT-REQ-024 | Einzelnes manuelles Speichern, Sperre geöffneter Türchen, Warnung bei ungespeicherten Änderungen und Entwurfserhalt prüfen.                                                                                      |
| MINADVENT-V-009 | MINADVENT-REQ-025–MINADVENT-REQ-028 | Text und Widmung mit 0/512/513 Zeichen, Leerzeilen, Whitespace, Klartextdarstellung und Migration vorhandener Blöcke einschließlich Überlänge prüfen.                                                            |
| MINADVENT-V-010 | MINADVENT-REQ-029–MINADVENT-REQ-030 | Pflichtfelder und Feldgrenzen gemäß Tabelle prüfen.                                                                                                                                                              |
| MINADVENT-V-011 | MINADVENT-REQ-031–MINADVENT-REQ-034 | Gemeinsame Kalender-Version, konkurrierende und idempotente Aktionen, Vorrang echter Versionskonflikte und keine Teiländerungen prüfen.                                                                          |
| MINADVENT-V-012 | MINADVENT-REQ-035–MINADVENT-REQ-037 | Fehlerfälle, neutrale Meldung für ungültige Links und URL-Längengrenze prüfen.                                                                                                                                   |
| MINADVENT-V-013 | MINADVENT-REQ-038–MINADVENT-REQ-042 | Erstellerablauf einschließlich Jahreswahl, Einzeltext, Veröffentlichung, Widerruf, Linkerneuerung und fehlender Erstellervorschau prüfen.                                                                        |
| MINADVENT-V-014 | MINADVENT-REQ-043–MINADVENT-REQ-050 | Countdown, Raster, Freigabelink, erste/erneute Öffnung, Statusanzeige, Tageshervorhebung und geschlossene Türchen bei Detailabruf prüfen.                                                                        |
| MINADVENT-V-015 | MINADVENT-REQ-051–MINADVENT-REQ-053 | Versionskonflikt, verlorene Antwort und Netzwerkausfall ohne automatische Wiederholung prüfen.                                                                                                                   |
| MINADVENT-V-016 | MINADVENT-REQ-054–MINADVENT-REQ-057 | Kalender schließen/wiederherstellen und löschen; Zustand, Link, Sperren und Daten gemäß Spezifikation prüfen.                                                                                                    |
| MINADVENT-V-017 | MINADVENT-REQ-058                   | Status- und Versionsregeln bei gleichzeitigen Aktionen prüfen; die nachfolgenden Grenzfälle konkretisieren die erwarteten Ergebnisse.                                                                            |
| MINADVENT-V-018 | MINADVENT-REQ-059                   | Abgrenzung prüfen: keine der ausdrücklich ausgeschlossenen Funktionen anbieten.                                                                                                                                  |

## 4.2 Konflikt-, Berechtigungs- und Zeitgrenzen

Anforderungen: MINADVENT-REQ-003–MINADVENT-REQ-008, MINADVENT-REQ-009–MINADVENT-REQ-011, MINADVENT-REQ-031–MINADVENT-REQ-034, MINADVENT-REQ-035–MINADVENT-REQ-037, MINADVENT-REQ-058.

| ID | Ausgangslage                                           | Aktion                                            | Erwartetes Ergebnis                                                                                                        |
| --- | ------------------------------------------------------ | ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| MINADVENT-V-019 | Version veraltet; Kalender inzwischen geschlossen      | Ersteller speichert                               | **409 VERSION_CONFLICT hat Vorrang**, Entwurf bleibt lokal, erst nach bestätigter Aktualisierung nur lesbar.               |
| MINADVENT-V-020 | Aktuelle Version; Kalender `ARCHIVED`                  | Ersteller ändert Inhalt, Stammdaten oder Freigabe | **409 CALENDAR_ARCHIVED**, keine Änderung; Wiederherstellen ist erforderlich.                                              |
| MINADVENT-V-021 | Aktuelle Version; leeres Türchen                       | Empfänger versucht Öffnen                         | **409 DOOR_EMPTY**, kein Inhalt, keine Zustandsänderung.                                                                   |
| MINADVENT-V-022 | Aktuelle Version; Türchendatum noch nicht erreicht     | Empfänger versucht Öffnen                         | **409 DOOR_NOT_YET_UNLOCKED**.                                                                                             |
| MINADVENT-V-023 | Beliebiges Datum; Status `PUBLISHED`                   | Ersteller schließt Kalender                       | Erlaubt bei passender Version; aktiver Link bleibt gleich.                                                                 |
| MINADVENT-V-024 | Beliebiges Datum; Status `ARCHIVED`                    | Empfänger öffnet `OPENED` erneut                  | Inhalt bleibt per GET lesbar; keine Zustands- oder Versionsänderung.                                                       |
| MINADVENT-V-025 | Beliebiges Datum; Status `ARCHIVED`                    | Empfänger versucht `FILLED` erstmals zu öffnen    | **409 CALENDAR_ARCHIVED**, keine Änderung.                                                                                 |
| MINADVENT-V-026 | Kalender vergangenes Jahr; Status `PUBLISHED`          | Ersteller oder Empfänger verwendet Kalender       | Kein automatischer Statuswechsel; Veröffentlichungs- und Türchenregeln bleiben manuell steuerbar.                          |
| MINADVENT-V-027 | Empfänger-Öffnung und Ersteller-Speichern gleichzeitig | Beide nutzen dieselbe alte Version                | Genau eine Änderung erfolgreich; andere erhält `409 VERSION_CONFLICT`, keine Teilmutation.                                 |
| MINADVENT-V-028 | Linkwiderruf und Empfänger-Öffnung gleichzeitig        | Gleichzeitige Requests                            | Erste erfolgreiche Änderung gewinnt: anderer Request 409 oder bei bereits invalidem Link neutrale Nicht-verfügbar-Meldung. |
| MINADVENT-V-029 | Andere Person versucht fremden privaten Kalender zu verwalten | Lese- oder Schreibzugriff | Neutraler **404**, keine Auskunft über Existenz oder Inhalt; keine Mutation. Bei berechtigt bekannter Ressource und fehlender Aktionsberechtigung **403**. |
| MINADVENT-V-030 | Ungültiger/widerrufener Freigabelink                   | Lese- oder Öffnungszugriff                        | **404**, neutral „Dieser Adventskalender ist nicht verfügbar.“                                                             |
| MINADVENT-V-031 | Aktive Freigabe, Status `ARCHIVED`                     | Widerruf/Rotation/Neuveröffentlichung             | **409 CALENDAR_ARCHIVED**; erst wiederherstellen, dann Freigabe ändern.                                                    |

## 4.3 Beispiele für Versionskonflikte

Anforderungen: MINADVENT-REQ-031–MINADVENT-REQ-034, MINADVENT-REQ-051–MINADVENT-REQ-053.

**Beispiel:** Empfänger hat Version 15 geladen; Ersteller ändert zwischenzeitlich ein anderes Türchen auf Version 16. Der Empfänger versucht einen Öffnungs-`PUT` mit Version 15: **`409 VERSION_CONFLICT`** ohne Öffnung, auch wenn Versionänderung eine andere Tür betraf.

**Verlorene erfolgreiche Antwort:** Wird eine Erstöffnung serverseitig gespeichert, aber die Antwort geht verloren, kann die Client-Version veraltet sein. Ein erneut mit der alten Version gesendeter `PUT` liefert trotzdem strikt `409 VERSION_CONFLICT`, auch wenn die Tür bereits geöffnet und der Kalender inzwischen `ARCHIVED` ist. Nach bestätigter Übersicht-Aktualisierung wird die bereits geöffnete Tür **per `GET` ohne Animation** angezeigt. Nur die ursprünglich serverseitig erfolgreiche Öffnung erhöht die Version.
