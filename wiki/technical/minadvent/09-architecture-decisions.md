# 9. Architekturentscheidungen

## Inhaltsverzeichnis

- [9.1 MINADVENT-ADR-002 – Ersteller- und Empfängerzugriff](#91-minadvent-adr-002--ersteller--und-empfängerzugriff)
- [9.2 MINADVENT-ADR-003 – Türchenmodell](#92-minadvent-adr-003--türchenmodell)
- [9.3 MINADVENT-ADR-004 – Kalenderjahr](#93-minadvent-adr-004--kalenderjahr)
- [9.4 MINADVENT-ADR-006 – Kalenderversion](#94-minadvent-adr-006--kalenderversion)
- [9.5 MINADVENT-ADR-008 – Kalenderstatus](#95-minadvent-adr-008--kalenderstatus)
- [9.6 MINADVENT-ADR-009 – Archivierung](#96-minadvent-adr-009--archivierung)
- [9.7 MINADVENT-ADR-010 – Freigabetoken](#97-minadvent-adr-010--freigabetoken)
- [9.8 MINADVENT-ADR-011 – REST-Ressourcen](#98-minadvent-adr-011--rest-ressourcen)
- [9.9 MINADVENT-ADR-012 – Versionskonflikte und Idempotenz](#99-minadvent-adr-012--versionskonflikte-und-idempotenz)
- [9.10 MINADVENT-ADR-014 – Frontend und Kommunikation](#910-minadvent-adr-014--frontend-und-kommunikation)
- [9.11 MINADVENT-ADR-015 – Datumsregeln](#911-minadvent-adr-015--datumsregeln)
- [9.12 Weiterführende Kapitel](#912-weiterführende-kapitel)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/09-architecture-decisions.md).

> **Technischer Zielzustand** · Verbindliche Fachanforderungen: [minAdvent fachlich](../../business/minadvent/README.md), [#175](https://github.com/waylapwong/minfactory/issues/175). Auftrag: [#176](https://github.com/waylapwong/minfactory/issues/176).

Begründungen und Konsequenzen ergeben sich aus den dokumentierten fachlichen Anforderungen und Architekturverträgen.

Gemeinsame Architekturentscheidungen gelten gemäß [Plattform-ADRs](../minfactory/09-architecture-decisions.md); ersatzlos entfallene redundante ADR-Kennungen werden nicht erneut vergeben.

## 9.1 MINADVENT-ADR-002 – Ersteller- und Empfängerzugriff

**Kontext:** Ersteller verwalten eigene Kalender, während Empfänger über einen Freigabelink auf freigegebene Inhalte zugreifen.

**Entscheidung:** Erstelleraktionen erfordern eine Accountidentität; Empfängerzugriffe nutzen ausschließlich den aktiven Freigabelink.

**Begründung:** Die beiden Zugriffsarten haben unterschiedliche fachliche Berechtigungen.

**Konsequenzen:** Empfänger benötigen kein Konto; Eigentümerprüfung bleibt für Erstelleraktionen erforderlich.

## 9.2 MINADVENT-ADR-003 – Türchenmodell

**Kontext:** Die fachliche Spezifikation sieht genau einen Textinhalt je Türchen vor; eine zusätzliche Blockstruktur ist nicht erforderlich.

**Entscheidung:** Türchen sind direkt dem Kalender zugeordnet, ohne Blockrelation oder Sortierung; Zustände und Inhaltsgrenzen gemäß SRS.

**Begründung:** Die SRS definiert genau einen Textinhalt je Türchen.

**Konsequenzen:** Das Datenmodell benötigt keine Blocktabelle und keine Sortierung der Inhalte.

## 9.3 MINADVENT-ADR-004 – Kalenderjahr

**Kontext:** Die zeitliche Freigabe der Türchen richtet sich nach dem gewählten Kalenderjahr.

**Entscheidung:** Das bei Anlage gewählte Kalenderjahr wird unveränderlich gespeichert.

**Begründung:** Das Kalenderjahr bestimmt den zeitlichen Zugang zu den Türchen.

**Konsequenzen:** Datumsprüfungen beziehen sich auf das gespeicherte Jahr.

## 9.4 MINADVENT-ADR-006 – Kalenderversion

**Kontext:** Änderungen an Kalender, Türchen und Freigabe können miteinander konkurrieren.

**Entscheidung:** **Eine** globale Kalender-Version für alle Mutationen, keine zusätzlichen Türchen- oder Freigabeversionen.

**Begründung:** Kalender, Türchen und Freigabe bilden eine gemeinsame Konsistenzgrenze.

**Konsequenzen:** Konkurrierende Änderungen an unterschiedlichen Teilen desselben Kalenders werden über eine Version koordiniert.

## 9.5 MINADVENT-ADR-008 – Kalenderstatus

**Kontext:** Der manuelle Kalenderlebenszyklus ist unabhängig von der datumsabhängigen Türchenfreigabe.

**Entscheidung:** Kalenderstatus persistent speichern; ausschließlich manuelle Übergänge gemäß SRS.

**Begründung:** Kalenderstatus und Datumsregeln sind fachlich unabhängig.

**Konsequenzen:** Ein Datumswechsel verändert den gespeicherten Status nicht.

## 9.6 MINADVENT-ADR-009 – Archivierung

**Kontext:** Bereits geöffnete Inhalte sollen beim Archivieren lesbar bleiben.

**Entscheidung:** Archivierung sperrt Änderungen und Erstöffnungen, erhält jedoch Freigabelink und bereits geöffnete Inhalte.

**Begründung:** Archivierte Kalender behalten nach SRS lesbare geöffnete Inhalte.

**Konsequenzen:** Wiederherstellung nach PUBLISHED und Löschung bleiben zulässig.

## 9.7 MINADVENT-ADR-010 – Freigabetoken

**Kontext:** Archivieren und Wiederherstellen dürfen die bestehende Freigabe nicht verändern.

**Entscheidung:** Freigabetoken gemäß MINFACTORY-ADR-017 erst bei Veröffentlichung erzeugen. Statuswechsel zwischen PUBLISHED und ARCHIVED erhalten den Token; Widerruf, Rotation und Wiederveröffentlichung erfolgen atomar und sind in ARCHIVED gesperrt.

**Begründung:** Die Freigabe bleibt beim Archivieren und Wiederherstellen fachlich unverändert.

**Konsequenzen:** Kein zusätzlicher Token pro Türchen; ungültige Links folgen dem Plattform-Fehlervertrag.

## 9.8 MINADVENT-ADR-011 – REST-Ressourcen

**Kontext:** Eine erstmalige Türchenöffnung verändert den Zustand, ein erneuter Abruf dagegen nicht.

**Entscheidung:** Ressourcenorientierte REST-Schnittstellen: `PUT` für Erstöffnung und Kalenderstatuswechsel, `GET` ausschließlich für bereits geöffnete Inhalte; kein `/open` oder `/close`-Action-Endpunkt.

**Begründung:** Erstöffnung ist eine Zustandsänderung, erneutes Lesen nicht.

**Konsequenzen:** GET verändert den Kalender nicht; der PUT-Vertrag steht in Kapitel 5.

## 9.9 MINADVENT-ADR-012 – Versionskonflikte und Idempotenz

**Kontext:** Wiederholte Öffnungsanfragen können auf einer veralteten Kalenderversion beruhen.

**Entscheidung:** Strikte Version **für jeden PUT**, auch bereits `OPENED`: veraltet stets `409 VERSION_CONFLICT`; bei aktueller Version bleibt wiederholtes Öffnen idempotent.

**Begründung:** Die gemeinsame Kalenderversion schützt auch wiederholte Öffnungsanfragen.

**Konsequenzen:** Eine aktuelle wiederholte Öffnung verändert den Zustand nicht; veraltete Anfragen bleiben Konflikte.

## 9.10 MINADVENT-ADR-014 – Frontend und Kommunikation

**Kontext:** Die Anwendung benötigt getrennte Ersteller- und Empfängeransichten für die fachlich vorgesehenen Zugriffe.

**Entscheidung:** Kein gesonderter Testmodus oder Erstellervorschau. Gemeinsame Frontend- und REST-Verträge gelten unverändert.

**Begründung:** Der fachliche Zugriff erfolgt über die regulären Ersteller- und Empfängeransichten.

**Konsequenzen:** Keine zusätzliche Vorschau- oder Testmodus-Schnittstelle.

## 9.11 MINADVENT-ADR-015 – Datumsregeln

**Kontext:** Die Datumsfreigabe muss die fachlich festgelegte Zeitzone Europe/Berlin berücksichtigen.

**Entscheidung:** Türchen-Datumsregeln verwenden `Europe/Berlin`; Kalenderjahr und Datum beeinflussen niemals den Kalenderstatus.

**Begründung:** Die Öffnungszeitpunkte sind fachlich an die Zeitzone Europe/Berlin gebunden.

**Konsequenzen:** Das Datum beeinflusst die Erstöffnung, nicht den Kalenderstatus.

## 9.12 Weiterführende Kapitel

- [Architektur und kritische Abläufe](04-solution-strategy.md)
- [Datenmodell und Migrationen](05-building-block-view.md)
- [REST-API und Fehlervertrag](05-building-block-view.md)
- [Angular-Frontend](05-building-block-view.md)
- [Sicherheit und Datenschutz](08-crosscutting-concepts.md)
- [Querschnittliche Konzepte](08-crosscutting-concepts.md)

Die konkreten Bezeichner im technischen Entwurf sind Vorschläge, keine zwingend vorgegebenen Klassennamen.
