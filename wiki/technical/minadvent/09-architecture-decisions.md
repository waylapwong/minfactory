# 9. Architekturentscheidungen

## Inhaltsverzeichnis

- [9.1 MINADVENT-ADR-001 – Feature-Integration](#91-minadvent-adr-001--feature-integration)
- [9.2 MINADVENT-ADR-002 – Ersteller- und Empfängerzugriff](#92-minadvent-adr-002--ersteller--und-empfängerzugriff)
- [9.3 MINADVENT-ADR-003 – Türchenmodell](#93-minadvent-adr-003--türchenmodell)
- [9.4 MINADVENT-ADR-004 – Kalenderjahr](#94-minadvent-adr-004--kalenderjahr)
- [9.5 MINADVENT-ADR-005 – Persistenz](#95-minadvent-adr-005--persistenz)
- [9.6 MINADVENT-ADR-006 – Kalenderversion](#96-minadvent-adr-006--kalenderversion)
- [9.7 MINADVENT-ADR-007 – Atomare Zustandsübergänge](#97-minadvent-adr-007--atomare-zustandsübergänge)
- [9.8 MINADVENT-ADR-008 – Kalenderstatus](#98-minadvent-adr-008--kalenderstatus)
- [9.9 MINADVENT-ADR-009 – Archivierung](#99-minadvent-adr-009--archivierung)
- [9.10 MINADVENT-ADR-010 – Freigabetoken](#910-minadvent-adr-010--freigabetoken)
- [9.11 MINADVENT-ADR-011 – REST-Ressourcen](#911-minadvent-adr-011--rest-ressourcen)
- [9.12 MINADVENT-ADR-012 – Versionskonflikte und Idempotenz](#912-minadvent-adr-012--versionskonflikte-und-idempotenz)
- [9.13 MINADVENT-ADR-013 – Fehlervertrag](#913-minadvent-adr-013--fehlervertrag)
- [9.14 MINADVENT-ADR-014 – Frontend und Kommunikation](#914-minadvent-adr-014--frontend-und-kommunikation)
- [9.15 MINADVENT-ADR-015 – Datumsregeln](#915-minadvent-adr-015--datumsregeln)
- [9.16 Weiterführende Kapitel](#916-weiterführende-kapitel)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/09-architecture-decisions.md).

> **Technischer Zielzustand** · Verbindliche Fachanforderungen: [minAdvent fachlich](../../business/minadvent/README.md), [#175](https://github.com/waylapwong/minfactory/issues/175). Auftrag: [#176](https://github.com/waylapwong/minfactory/issues/176).

Nicht gesondert dokumentierte Begründungen werden nicht ergänzt; bestehende Festlegungen bleiben bis zum Konfliktabgleich unverändert.

## 9.1 MINADVENT-ADR-001 – Feature-Integration

**Kontext:** Feature-Integration in minAdvent; siehe verlinkte Fach- und Architekturgrundlagen.

**Entscheidung:** Eigenständiges Angular-Standalone-Feature und NestJS-Featuremodul, integriert in die vorhandene minFactory-Architektur.

**Begründung:** Nicht separat in der bisherigen Entscheidungsliste dokumentiert.

**Konsequenzen:** Die verbindlichen Details ergeben sich aus der Entscheidung und den nachfolgend verlinkten Kapiteln.

## 9.2 MINADVENT-ADR-002 – Ersteller- und Empfängerzugriff

**Kontext:** Ersteller- und Empfängerzugriff in minAdvent; siehe verlinkte Fach- und Architekturgrundlagen.

**Entscheidung:** Firebase/minFactory-Authentifizierung nur für Erstelleraktionen; öffentliche Empfänger-Routen werden ausschließlich durch den aktiven Freigabelink geschützt.

**Begründung:** Nicht separat in der bisherigen Entscheidungsliste dokumentiert.

**Konsequenzen:** Die verbindlichen Details ergeben sich aus der Entscheidung und den nachfolgend verlinkten Kapiteln.

## 9.3 MINADVENT-ADR-003 – Türchenmodell

**Kontext:** Türchenmodell in minAdvent; siehe verlinkte Fach- und Architekturgrundlagen.

**Entscheidung:** Genau 24 Türchen pro Kalender, `EMPTY`, `FILLED`, `OPENED`; jedes Türchen speichert direkt einen Klartext mit maximal 512 Zeichen, ohne Blockrelation oder Sortierung.

**Begründung:** Nicht separat in der bisherigen Entscheidungsliste dokumentiert.

**Konsequenzen:** Die verbindlichen Details ergeben sich aus der Entscheidung und den nachfolgend verlinkten Kapiteln.

## 9.4 MINADVENT-ADR-004 – Kalenderjahr

**Kontext:** Kalenderjahr in minAdvent; siehe verlinkte Fach- und Architekturgrundlagen.

**Entscheidung:** Ein beim Anlegen frei gewähltes, danach unveränderliches Kalenderjahr (Default aktuelles Jahr).

**Begründung:** Nicht separat in der bisherigen Entscheidungsliste dokumentiert.

**Konsequenzen:** Die verbindlichen Details ergeben sich aus der Entscheidung und den nachfolgend verlinkten Kapiteln.

## 9.5 MINADVENT-ADR-005 – Persistenz

**Kontext:** Persistenz in minAdvent; siehe verlinkte Fach- und Architekturgrundlagen.

**Entscheidung:** Persistenz gemäß MINFACTORY-ADR-014 und den plattformweiten Migrationsregeln; kalenderbezogenes Datenmodell siehe [Kapitel 5](05-building-block-view.md).

**Begründung:** Nicht separat in der bisherigen Entscheidungsliste dokumentiert.

**Konsequenzen:** Die verbindlichen Details ergeben sich aus der Entscheidung und den nachfolgend verlinkten Kapiteln.

## 9.6 MINADVENT-ADR-006 – Kalenderversion

**Kontext:** Kalenderversion in minAdvent; siehe verlinkte Fach- und Architekturgrundlagen.

**Entscheidung:** **Eine** globale Kalender-Version für alle Mutationen, keine zusätzlichen Türchen- oder Freigabeversionen.

**Begründung:** Nicht separat in der bisherigen Entscheidungsliste dokumentiert.

**Konsequenzen:** Die verbindlichen Details ergeben sich aus der Entscheidung und den nachfolgend verlinkten Kapiteln.

## 9.7 MINADVENT-ADR-007 – Atomare Zustandsübergänge

**Kontext:** Atomare Zustandsübergänge in minAdvent; siehe verlinkte Fach- und Architekturgrundlagen.

**Entscheidung:** Versionskontrolle und Statusübergänge werden atomar innerhalb derselben synchronisierten Transaktion geprüft.

**Begründung:** Nicht separat in der bisherigen Entscheidungsliste dokumentiert.

**Konsequenzen:** Die verbindlichen Details ergeben sich aus der Entscheidung und den nachfolgend verlinkten Kapiteln.

## 9.8 MINADVENT-ADR-008 – Kalenderstatus

**Kontext:** Kalenderstatus in minAdvent; siehe verlinkte Fach- und Architekturgrundlagen.

**Entscheidung:** Kalenderstatus `DRAFT`, `PUBLISHED` oder `ARCHIVED` wird persistent gespeichert und ausschließlich manuell geändert; keine automatische Archivierung.

**Begründung:** Nicht separat in der bisherigen Entscheidungsliste dokumentiert.

**Konsequenzen:** Die verbindlichen Details ergeben sich aus der Entscheidung und den nachfolgend verlinkten Kapiteln.

## 9.9 MINADVENT-ADR-009 – Archivierung

**Kontext:** Archivierung in minAdvent; siehe verlinkte Fach- und Architekturgrundlagen.

**Entscheidung:** `ARCHIVED` sperrt direkte Inhalts-, Metadaten- und Freigabeänderungen sowie Erstöffnungen. Erlaubt sind nur Wiederherstellen nach `PUBLISHED` und Löschen; vorhandener Link und bereits geöffnete Inhalte bleiben erhalten.

**Begründung:** Nicht separat in der bisherigen Entscheidungsliste dokumentiert.

**Konsequenzen:** Die verbindlichen Details ergeben sich aus der Entscheidung und den nachfolgend verlinkten Kapiteln.

## 9.10 MINADVENT-ADR-010 – Freigabetoken

**Kontext:** Freigabetoken in minAdvent; siehe verlinkte Fach- und Architekturgrundlagen.

**Entscheidung:** Shared Token gemäß MINFACTORY-ADR-017 frühestens bei ausdrücklicher Veröffentlichung; er bleibt beim Statuswechsel `PUBLISHED ↔ ARCHIVED` identisch. Widerruf, Rotation und Wiederveröffentlichung sind atomar und im Zustand `ARCHIVED` gesperrt.

**Begründung:** Nicht separat in der bisherigen Entscheidungsliste dokumentiert.

**Konsequenzen:** Die verbindlichen Details ergeben sich aus der Entscheidung und den nachfolgend verlinkten Kapiteln.

## 9.11 MINADVENT-ADR-011 – REST-Ressourcen

**Kontext:** REST-Ressourcen in minAdvent; siehe verlinkte Fach- und Architekturgrundlagen.

**Entscheidung:** Ressourcenorientierte REST-Schnittstellen: `PUT` für Erstöffnung und Kalenderstatuswechsel, `GET` ausschließlich für bereits geöffnete Inhalte; kein `/open` oder `/close`-Action-Endpunkt.

**Begründung:** Nicht separat in der bisherigen Entscheidungsliste dokumentiert.

**Konsequenzen:** Die verbindlichen Details ergeben sich aus der Entscheidung und den nachfolgend verlinkten Kapiteln.

## 9.12 MINADVENT-ADR-012 – Versionskonflikte und Idempotenz

**Kontext:** Versionskonflikte und Idempotenz in minAdvent; siehe verlinkte Fach- und Architekturgrundlagen.

**Entscheidung:** Strikte Version **für jeden PUT**, auch bereits `OPENED`: veraltet stets `409 VERSION_CONFLICT`; bei aktueller Version bleibt wiederholtes Öffnen idempotent.

**Begründung:** Nicht separat in der bisherigen Entscheidungsliste dokumentiert.

**Konsequenzen:** Die verbindlichen Details ergeben sich aus der Entscheidung und den nachfolgend verlinkten Kapiteln.

## 9.13 MINADVENT-ADR-013 – Fehlervertrag

**Kontext:** Fehlervertrag in minAdvent; siehe verlinkte Fach- und Architekturgrundlagen.

**Entscheidung:** `409` auch für fachliche Regelverletzungen, `403` für fehlende Aktionsberechtigung bei berechtigt bekannter Ressource, `400` für strukturelle Fehler, `404` neutral für geschützte Kalenderexistenz, nicht verfügbare Kalender oder ungültige Links gemäß MINFACTORY-ADR-013; stabile maschinenlesbare Fehlercodes.

**Begründung:** Nicht separat in der bisherigen Entscheidungsliste dokumentiert.

**Konsequenzen:** Die verbindlichen Details ergeben sich aus der Entscheidung und den nachfolgend verlinkten Kapiteln.

## 9.14 MINADVENT-ADR-014 – Frontend und Kommunikation

**Kontext:** Frontend und Kommunikation in minAdvent; siehe verlinkte Fach- und Architekturgrundlagen.

**Entscheidung:** Frontend-Zustand und Formulare gemäß MINFACTORY-ADR-007 sowie REST-Client gemäß MINFACTORY-ADR-011; kein gesonderter Testmodus oder Erstellervorschau, keine automatischen PUT-Retries.

**Begründung:** Nicht separat in der bisherigen Entscheidungsliste dokumentiert.

**Konsequenzen:** Die verbindlichen Details ergeben sich aus der Entscheidung und den nachfolgend verlinkten Kapiteln.

## 9.15 MINADVENT-ADR-015 – Datumsregeln

**Kontext:** Datumsregeln in minAdvent; siehe verlinkte Fach- und Architekturgrundlagen.

**Entscheidung:** Türchen-Datumsregeln verwenden `Europe/Berlin`; Kalenderjahr und Datum beeinflussen niemals den Kalenderstatus.

**Begründung:** Nicht separat in der bisherigen Entscheidungsliste dokumentiert.

**Konsequenzen:** Die verbindlichen Details ergeben sich aus der Entscheidung und den nachfolgend verlinkten Kapiteln.

## 9.16 Weiterführende Kapitel

- [Architektur und kritische Abläufe](04-solution-strategy.md)
- [Datenmodell und Migrationen](05-building-block-view.md)
- [REST-API und Fehlervertrag](05-building-block-view.md)
- [Angular-Frontend](05-building-block-view.md)
- [Sicherheit und Datenschutz](08-crosscutting-concepts.md)
- [Teststrategie und Architektur-Review](08-crosscutting-concepts.md)

Die konkreten Bezeichner im technischen Entwurf sind Vorschläge, keine zwingend vorgegebenen Klassennamen.
