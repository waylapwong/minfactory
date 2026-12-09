# 4. Verifikation

## Inhaltsverzeichnis

- [4.1 Fachliche Prüffälle](#41-fachliche-prüffälle)

## 4.1 Fachliche Prüffälle

Die folgenden Prüffälle beschreiben die Verifikation des Soll-Zustands.

| ID               | Anforderungen                         | Prüfung und erwartetes Ergebnis                                                                                                                                                                                              |
| ---------------- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| MINFACTORY-V-001 | MINFACTORY-REQ-001–MINFACTORY-REQ-007 | Katalogkategorien, unabhängige minApps, kostenlose browserbasierte Nutzung und dokumentierte Produktgrenzen prüfen.                                                                                                          |
| MINFACTORY-V-002 | MINFACTORY-REQ-008–MINFACTORY-REQ-016 | Alle Rollen einschließlich angemeldetem Guest, direkte URLs, Freigabelinks, fehlende und entfallene Berechtigungen prüfen; kein unberechtigter Zugriff.                                                                      |
| MINFACTORY-V-003 | MINFACTORY-REQ-017–MINFACTORY-REQ-022 | Alle vier zulässigen Übergänge sowie beide verbotenen direkten Übergänge prüfen; Daten, Links und Release-Historie bleiben erhalten; Zugriff folgt dem aktuellen Zustand.                                                    |
| MINFACTORY-V-004 | MINFACTORY-REQ-023–MINFACTORY-REQ-032 | Registrierung mit gültigen und ungültigen Daten, doppelter Adresse, Passwortgrenzen, Versandfehler, Bestätigung innerhalb/nach 24 Stunden, erneuter Versand vor/nach 60 Sekunden und geräteübergreifende Bestätigung prüfen. |
| MINFACTORY-V-005 | MINFACTORY-REQ-033–MINFACTORY-REQ-039 | Anmeldung mit falschen Daten, Rückkehr zum geschützten Ziel, mehrere Geräte und Tabs, Browser-Neustart, Sitzungsverlust und fehlgeschlagene Abmeldung prüfen.                                                                |
| MINFACTORY-V-006 | MINFACTORY-REQ-040–MINFACTORY-REQ-045 | Profilzugriff je Rolle; Namensgrenzen, Whitespace, Groß-/Kleinschreibung, parallele Vergabe, Entfernung und Speicherfehler prüfen; kein Accountavatar.                                                                       |
| MINFACTORY-V-007 | MINFACTORY-REQ-046–MINFACTORY-REQ-053 | Passwortänderung und Wiederherstellung einschließlich falschem aktuellem Passwort, identischem neuem Passwort, Linkablauf, mehrfachem Link, erneuter Anforderung und Sitzungsinvalidierung prüfen.                           |
| MINFACTORY-V-008 | MINFACTORY-REQ-054–MINFACTORY-REQ-062 | Accountlöschung als Guest und User mit eigenen und fremden Ressourcen, fehlgeschlagener Teillöschung, alten Links, erneuter Registrierung und direktem Aufruf der Bestätigungsseite prüfen.                                  |
| MINFACTORY-V-009 | MINFACTORY-REQ-063–MINFACTORY-REQ-073 | Startseite je Anmeldestatus, Standardkategorie und direkte Kategoriewahl, unabhängige Suchzustände, Filterung, globale Navigation, Direktaufruf, unbekannte Seiten und ungespeicherte Eingaben prüfen.                       |
| MINFACTORY-V-010 | MINFACTORY-REQ-074–MINFACTORY-REQ-081 | Netzwerkfehler, Seitenladefehler einschließlich optionaler Daten, leerer Bestand, manuelle Wiederholung, unklarer Aktionsstatus, konkurrierende Änderungen ohne Nebenwirkung ablehnen, unabhängige Änderungen zulassen, nach zustandsbedingter Ablehnung manuell aktualisieren und Fehlerisolierung prüfen.                                            |
| MINFACTORY-V-011 | MINFACTORY-REQ-082–MINFACTORY-REQ-091 | Geräte, Browser, Orientierung, Tastatur, Screenreader, reduzierte Animationen, qualitative Reaktionsfähigkeit, Nutzungslimits, Datenintegrität und Dokumentationskonsistenz prüfen.                                          |
| MINFACTORY-V-012 | MINFACTORY-REQ-092 | Länge nach Randbereinigung in UTF-16-Codeeinheiten prüfen (🎮 = 2, 👍🏽 = 4, 👨‍👩‍👧‍👦 = 11); Anzeigenamen mit 0/1/64/65 Codeeinheiten prüfen (leere Eingabe entfernt den optionalen Anzeigenamen, 1–64 gültig, 65 ungültig); Rand-Leerzeichen entfernen, innere erhalten; kanonisch äquivalente und unterschiedlich großgeschriebene Namen gleich behandeln, Akzente unterscheiden; unzulässige Steuerzeichen und mehrzeilige Namen ablehnen; Suche nach derselben Vergleichssemantik prüfen. |
