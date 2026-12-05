# 9. Architekturentscheidungen

## minAdvent | Technische Spezifikation v1.0.0

> **Technischer Zielzustand** · Verbindliche Fachanforderungen: [minAdvent fachlich](../../business/minadvent/README.md), [#175](https://github.com/waylapwong/minfactory/issues/175). Auftrag: [#176](https://github.com/waylapwong/minfactory/issues/176).

#### Architekturentscheidungen

1. Eigenständiges Angular-Standalone-Feature und NestJS-Featuremodul, integriert in die vorhandene minFactory-Architektur.
2. Firebase/minFactory-Authentifizierung nur für Erstelleraktionen; öffentliche Empfänger-Routen werden ausschließlich durch den aktiven geheimen Link geschützt.
3. Genau 24 Türchen pro Kalender, `EMPTY`, `FILLED`, `OPENED`; jedes Türchen speichert direkt einen Klartext mit maximal 512 Zeichen, ohne Blockrelation oder Sortierung.
4. Ein beim Anlegen frei gewähltes, danach unveränderliches Kalenderjahr (Default aktuelles Jahr).
5. MySQL/TypeORM mit versionierten Migrationen; Entitäten und Repositories nach bestehenden Feature-Konventionen.
6. **Eine** globale Kalender-Version für alle Mutationen, keine zusätzlichen Türchen- oder Freigabeversionen.
7. Versionskontrolle und Statusübergänge werden atomar innerhalb derselben synchronisierten Transaktion geprüft.
8. Kalenderstatus `DRAFT`, `PUBLISHED` oder `ARCHIVED` wird persistent gespeichert und ausschließlich manuell geändert; keine automatische Archivierung.
9. `ARCHIVED` sperrt direkte Inhalts-, Metadaten- und Freigabeänderungen sowie Erstöffnungen. Erlaubt sind nur Wiederherstellen nach `PUBLISHED` und Löschen; vorhandener Link und bereits geöffnete Inhalte bleiben erhalten.
10. Shared Token frühestens bei ausdrücklicher Veröffentlichung, mindestens 256 Bit Zufall; er bleibt beim Statuswechsel `PUBLISHED ↔ ARCHIVED` identisch. Widerruf, Rotation und Wiederveröffentlichung sind atomar und im Zustand `ARCHIVED` gesperrt.
11. Ressourcenorientierte REST-Schnittstellen: `PUT` für Erstöffnung und Kalenderstatuswechsel, `GET` ausschließlich für bereits geöffnete Inhalte; kein `/open` oder `/close`-Action-Endpunkt.
12. Strikte Version **für jeden PUT**, auch bereits `OPENED`: veraltet stets `409 VERSION_CONFLICT`; bei aktueller Version bleibt wiederholtes Öffnen idempotent.
13. `409` auch für fachliche Regelverletzungen, `403` für Berechtigungen, `400` für strukturelle Fehler, `404` neutral für ungültige Links; stabile maschinenlesbare Fehlercodes.
14. Angular Signals/Reactive Forms und aus Swagger generierter Client; kein NgRx, kein gesonderter Testmodus oder Erstellervorschau, keine automatischen PUT-Retries.
15. Türchen-Datumsregeln verwenden `Europe/Berlin`; Kalenderjahr und Datum beeinflussen niemals den Kalenderstatus.

#### Kapitel

- [Architektur und kritische Abläufe](04-solution-strategy.md)
- [Datenmodell und Migrationen](05-building-block-view.md)
- [REST-API und Fehlervertrag](05-building-block-view.md)
- [Angular-Frontend](05-building-block-view.md)
- [Sicherheit und Datenschutz](08-crosscutting-concepts.md)
- [Teststrategie und Architektur-Review](08-crosscutting-concepts.md)

Die konkreten Bezeichner im technischen Entwurf sind Vorschläge, keine zwingend vorgegebenen Klassennamen.
