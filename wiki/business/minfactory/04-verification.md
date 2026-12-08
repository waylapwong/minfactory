# 4. Verifikation

## Inhaltsverzeichnis

- [4.1 Fachliche Prüffälle](#41-fachliche-prüffälle)
- [4.2 Implementierungsstand](#42-implementierungsstand)

## 4.1 Fachliche Prüffälle

Die folgenden Prüffälle beschreiben die Verifikation des Soll-Zustands. Sie sind keine Aussage über bereits ausgeführte oder bestandene Tests.

| Anforderungen | Prüfung und erwartetes Ergebnis |
| --- | --- |
| 001–007 | Katalogkategorien, unabhängige minApps, kostenlose browserbasierte Nutzung und dokumentierte Produktgrenzen prüfen. |
| 008–016 | Alle Rollen einschließlich angemeldetem Guest, direkte URLs, Freigabelinks, fehlende und entfallene Berechtigungen prüfen; kein unberechtigter Zugriff. |
| 017–022 | Alle vier zulässigen Übergänge sowie beide verbotenen direkten Übergänge prüfen; Daten, Links und Release-Historie bleiben erhalten; Zugriff folgt dem aktuellen Zustand. |
| 023–032 | Registrierung mit gültigen und ungültigen Daten, doppelter Adresse, Passwortgrenzen, Versandfehler, Bestätigung innerhalb/nach 24 Stunden, erneuter Versand vor/nach 60 Sekunden und geräteübergreifende Bestätigung prüfen. |
| 033–039 | Anmeldung mit falschen Daten, Rückkehr zum geschützten Ziel, mehrere Geräte und Tabs, Browser-Neustart, Sitzungsverlust und fehlgeschlagene Abmeldung prüfen. |
| 040–045 | Profilzugriff je Rolle; Namensgrenzen, Whitespace, Groß-/Kleinschreibung, parallele Vergabe, Entfernung und Speicherfehler prüfen; kein Accountavatar. |
| 046–053 | Passwortänderung und Wiederherstellung einschließlich falschem aktuellem Passwort, identischem neuem Passwort, Linkablauf, mehrfachem Link, erneuter Anforderung und Sitzungsinvalidierung prüfen. |
| 054–062 | Accountlöschung als Guest und User mit eigenen und fremden Ressourcen, fehlgeschlagener Teillöschung, alten Links, erneuter Registrierung und direktem Aufruf der Bestätigungsseite prüfen. |
| 063–073 | Startseite je Anmeldestatus, Standardtab und direkte Tabwahl, unabhängige Suchzustände, Filterung, globale Navigation, Direktaufruf, unbekannte Seiten und ungespeicherte Eingaben prüfen. |
| 074–081 | Netzwerkfehler, Seitenladefehler einschließlich optionaler Daten, leerer Bestand, manuelle Wiederholung, unklarer Aktionsstatus, parallele Änderungen und Fehlerisolierung prüfen. |
| 082–091 | Geräte, Browser, Orientierung, Tastatur, Screenreader, reduzierte Animationen, qualitative Reaktionsfähigkeit, Nutzungslimits, Datenintegrität und Dokumentationskonsistenz prüfen. |

Alle Kurzreferenzen in der Tabelle beziehen sich auf das Präfix `MINFACTORY-REQ-`.

## 4.2 Implementierungsstand

Der Soll-Zustand ist nicht vollständig implementiert. Die bisherige Ausgangsanalyse des Repository-Stands ergibt insbesondere folgende Unterschiede; die vollständige Verifikation gegen Code und Issues ist noch nicht erfolgt.

| Bereich | Bisher gesichteter Stand / Abweichung |
| --- | --- |
| Rollen und Registrierung | Registrierung per E-Mail und Passwort, Standardrolle User; Guest-Account mit E-Mail-Bestätigung fehlt. |
| Anmeldung | Reguläre Anmeldung führt zum Profil; Rückkehr zum geschützten Ziel nicht vollständig nachgewiesen. |
| Profil | E-Mail-Adresse, Rolle und Registrierungsdatum vorhanden; optionaler eindeutiger Anzeigename und Bestätigungsstatus fehlen. |
| Accountverwaltung | Passwortänderung, Wiederherstellung und gezielte Sitzungsinvalidierung nicht nachgewiesen. |
| Accountlöschung | Grundfunktion vorhanden; vollständige minApp-übergreifende Löschung nicht verifiziert. |
| minApp-Verfügbarkeit | Katalog und Rollen-/Feature-Beschränkungen vorhanden; einheitliche Lebenszyklusprüfung auf allen Zugangswegen fehlt beziehungsweise ist nicht nachgewiesen. |
| Navigation | Startseite und Kategorien vorhanden; personalisierte Startseite, gemeinsame Tab-Übersicht, Suche, globale minApp-Navigation, Release Notes und kontextbezogene Nicht-gefunden-Seiten entsprechen noch nicht vollständig dem Soll. |
| Fehlerbehandlung und Qualität | Vollständige Konformität mit den gemeinsamen Anforderungen ist noch nicht nachgewiesen. |

Datenschutz und Informationssicherheit sind nicht Gegenstand der aktuellen vollständigen Anforderungsdefinition.
