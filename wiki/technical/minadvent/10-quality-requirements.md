# 10. Qualitätsanforderungen

## Inhaltsverzeichnis

- [10.1 Produktspezifische Prüffälle](#101-produktspezifische-prüffälle)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/10-quality-requirements.md).

## 10.1 Produktspezifische Prüffälle

| ID | Ausgangssituation und Ereignis | Erwartetes Systemverhalten | Prüfkriterium / Nachweis | Fachbezug / Qualitätsziel |
| --- | --- | --- | --- | --- |
| MINADVENT-QS-001 | Kalenderanlage: Create mit vergangenen/aktuellen/zukünftigen Jahren | Pflichtfelder, Initialwerte und genau 24 EMPTY-Türen | Service-/Repository-Unit-Test mit Repository-/Transaction-Mock | — |
| MINADVENT-QS-002 | Jahresgrenzen: Werte vor, innerhalb und nach dem erlaubten Jahrbereich | Gültige Jahre akzeptiert, ungültige Jahre abgelehnt | Service-Unit-Test | — |
| MINADVENT-QS-003 | Jahr ändern: Update-Payload mit zusätzlichem `year` | Whitelist lehnt unbekanntes Feld ab | DTO-/ValidationPipe-Unit-Test | — |
| MINADVENT-QS-004 | 24-Türen-Invariante: Fehler beim Speichern der Türen | Eine Transaktion umfasst Kalender und 24 Türen | Repository-Unit-Test mit gemocktem EntityManager | — |
| MINADVENT-QS-005 | Leertext, Whitespace, 512/513 Zeichen: Türchentext speichern | EMPTY/FILLED, Grenzvalidierung und vollständige Textübernahme | Service-Unit-Test mit Repository-Mock | — |
| MINADVENT-QS-006 | HTML-ähnlicher Inhalt: Text darstellen | Inhalt bleibt Klartext und wird nicht als HTML ausgeführt | Komponenten-Unit-Test | — |
| MINADVENT-QS-007 | Veröffentlichung, Widerruf und Rotation: Freigabezustände mit gemocktem Repository ändern | Tokenzustand, Versionsprüfung, manuelle Statuswechsel und neutrale Fehlercodes | Service-Unit-Tests | — |
| MINADVENT-QS-008 | Datumsgrenzen in `Europe/Berlin`: Clock-Mock vor/nach Dezember- und Türchentaggrenzen | Countdown, Öffnungsfreigabe und Schließfrist entsprechen dem Kalenderjahr | Service-/Mapper-Unit-Tests | — |
| MINADVENT-QS-009 | Farbsemantik in allen Ansichten: Status, Aktionen, Dialoge und Rückmeldungen darstellen | Korrekte Zustandsprojektion ohne Offenlegung des Befüllungsstatus; Darstellung gemäß MINADVENT-REQ-004, MINADVENT-REQ-048 und MINADVENT-REQ-049 sowie minDesign | gezielte manuelle Prüfung | — |
| MINADVENT-QS-010 | Reaktionen im Inhaltsdialog: Auswahl, Änderung und Entfernen auslösen | Korrekte Projektion der Auswahl und Bearbeitbarkeit; lesbare Reaktion bei ARCHIVED; Darstellung gemäß SRS und minDesign | Nicht separat spezifiziert. | — |
| MINADVENT-QS-011 | Öffnung und wiederholte PUTs: Status-/Versionskombinationen über Service-Mocks abbilden | OPENED idempotent ohne Versionszuwachs; veraltete Version immer 409 | Service-Unit-Test | — |
| MINADVENT-QS-012 | Manueller Kalenderstatus: Erlaubte und unzulässige Statusübergänge simulieren | Persistenter Status, Tokenbeibehaltung, Versionsprüfung und ARCHIVED-Sperren | Service-/Repository-Unit-Test | — |
| MINADVENT-QS-013 | Versionskonflikte: Zwei Aufrufe mit derselben erwarteten Version simulieren | Nur erfolgreiche Mutation verändert Version; stale requests erhalten 409 | Service-Unit-Test | — |
| MINADVENT-QS-014 | Ownership: Eigentümer und fremder Nutzer lesen/verändern Ressourcen | Eigene Kalender sichtbar; fremder privater und unbekannter Kalender liefern denselben neutralen 404, keine Inhaltsfreigabe oder Mutation; 403 bei berechtigt bekannter Ressource und fehlender Aktionsberechtigung | Service-Unit-Test mit Repository-Mock | — |
| MINADVENT-QS-015 | Shared-Link-Fehler: Ungültigen oder widerrufenen Token simulieren | Einheitlicher neutraler 404 ohne Daten | Service-Unit-Test | — |
| MINADVENT-QS-016 | Kalenderlöschung: Gemockte Cascade-/Accountlösch-Responses | Zugehörige Daten werden im Domänenablauf entfernt | Service-Unit-Test | — |
| MINADVENT-QS-017 | Migration: Versionierte TypeORM-Migration reviewen | Bestehendes `CLOSED` verlustfrei auf `ARCHIVED` und in Down-Migration zurück abbilden | keine Migration-Unit-Tests in der Migrations-Discovery anlegen | — |
| MINADVENT-QS-018 | Formulare und UI-Zustände: Angular Forms mit Repository-Mock bedienen | Pflichtfelder, Grenzen, Loading/Success/Error/Empty und Tastaturfokus | Komponenten-Unit-Test | — |
