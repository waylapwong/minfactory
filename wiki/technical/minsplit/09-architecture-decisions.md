# 9. Architekturentscheidungen

## Inhaltsverzeichnis

- [9.1 MINSPLIT-ADR-001 – Feature-Integration](#91-minsplit-adr-001--feature-integration)
- [9.2 MINSPLIT-ADR-002 – Ersteller- und Linkzugriff](#92-minsplit-adr-002--ersteller--und-linkzugriff)
- [9.3 MINSPLIT-ADR-003 – Persistenzmodell](#93-minsplit-adr-003--persistenzmodell)
- [9.4 MINSPLIT-ADR-004 – Gruppenversion](#94-minsplit-adr-004--gruppenversion)
- [9.5 MINSPLIT-ADR-005 – Atomare Gruppenmutationen](#95-minsplit-adr-005--atomare-gruppenmutationen)
- [9.6 MINSPLIT-ADR-006 – Gruppenphasen](#96-minsplit-adr-006--gruppenphasen)
- [9.7 MINSPLIT-ADR-007 – Ausgabenmodell](#97-minsplit-adr-007--ausgabenmodell)
- [9.8 MINSPLIT-ADR-008 – Teilnehmerentfernung](#98-minsplit-adr-008--teilnehmerentfernung)
- [9.9 MINSPLIT-ADR-009 – Schlussabrechnung](#99-minsplit-adr-009--schlussabrechnung)
- [9.10 MINSPLIT-ADR-010 – Chronik](#910-minsplit-adr-010--chronik)
- [9.11 MINSPLIT-ADR-011 – Kommunikation](#911-minsplit-adr-011--kommunikation)
- [9.12 MINSPLIT-ADR-012 – Teststrategie](#912-minsplit-adr-012--teststrategie)
- [9.13 Weiterführende Kapitel](#913-weiterführende-kapitel)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/09-architecture-decisions.md).

> **Geplanter Soll-Zustand; nicht als bereits implementiert zu verstehen.** Verbindliche Fachbasis: [minSplit fachlich](../../business/minsplit/README.md) und die dort verlinkten Detailseiten. Dokumentationsauftrag: [#202](https://github.com/waylapwong/minfactory/issues/202). Der Produktumfang entspricht dem fachlich definierten Gesamtumfang, unabhängig von der späteren Aufteilung auf Entwicklungs-Milestones bis v0.5.0.

Nicht gesondert dokumentierte Begründungen werden nicht ergänzt; bestehende Festlegungen bleiben bis zum Konfliktabgleich unverändert.

## 9.1 MINSPLIT-ADR-001 – Feature-Integration

**Kontext:** Feature-Integration in minSplit; siehe verlinkte Fach- und Architekturgrundlagen.

**Entscheidung:** Eigenständiges `minsplit`-Feature in Angular und NestJS im bestehenden minFactory-Monorepo; kein neues Framework.

**Begründung:** Nicht separat in der bisherigen Entscheidungsliste dokumentiert.

**Konsequenzen:** Die verbindlichen Details ergeben sich aus der Entscheidung und den nachfolgend verlinkten Kapiteln.

## 9.2 MINSPLIT-ADR-002 – Ersteller- und Linkzugriff

**Kontext:** Ersteller- und Linkzugriff in minSplit; siehe verlinkte Fach- und Architekturgrundlagen.

**Entscheidung:** Firebase/minFactory-Login und Eigentümerprüfung nur für Ersteller-Routen; öffentliche Gruppen-Routen ausschließlich über einen geheimen gemeinsamen Link. Die gewählte handelnde Person ist **keine Authentifizierung**.

**Begründung:** Nicht separat in der bisherigen Entscheidungsliste dokumentiert.

**Konsequenzen:** Die verbindlichen Details ergeben sich aus der Entscheidung und den nachfolgend verlinkten Kapiteln.

## 9.3 MINSPLIT-ADR-003 – Persistenzmodell

**Kontext:** Persistenzmodell in minSplit; siehe verlinkte Fach- und Architekturgrundlagen.

**Entscheidung:** Persistenz gemäß MINFACTORY-ADR-014 mit fünf Kernressourcen: Gruppe, Teilnehmer, Ausgabe, fixierte Ausgleichszahlung, **append-only Chronik**.

**Begründung:** Nicht separat in der bisherigen Entscheidungsliste dokumentiert.

**Konsequenzen:** Die verbindlichen Details ergeben sich aus der Entscheidung und den nachfolgend verlinkten Kapiteln.

## 9.4 MINSPLIT-ADR-004 – Gruppenversion

**Kontext:** Gruppenversion in minSplit; siehe verlinkte Fach- und Architekturgrundlagen.

**Entscheidung:** **Eine globale Gruppen-Version, initial 1**: jeder mutierende Request verlangt `expectedVersion`; ein erfolgreicher Vorgang erhöht sie **einmal**, auch wenn er mehrere Ausgaben und Chronikeinträge betrifft.

**Begründung:** Nicht separat in der bisherigen Entscheidungsliste dokumentiert.

**Konsequenzen:** Die verbindlichen Details ergeben sich aus der Entscheidung und den nachfolgend verlinkten Kapiteln.

## 9.5 MINSPLIT-ADR-005 – Atomare Gruppenmutationen

**Kontext:** Atomare Gruppenmutationen in minSplit; siehe verlinkte Fach- und Architekturgrundlagen.

**Entscheidung:** Alle Mutationen innerhalb einer zur Gruppe serialisierten DB-Transaktion; veraltete Version führt zu `409 VERSION_CONFLICT` ohne Nebeneffekt.

**Begründung:** Nicht separat in der bisherigen Entscheidungsliste dokumentiert.

**Konsequenzen:** Die verbindlichen Details ergeben sich aus der Entscheidung und den nachfolgend verlinkten Kapiteln.

## 9.6 MINSPLIT-ADR-006 – Gruppenphasen

**Kontext:** Gruppenphasen in minSplit; siehe verlinkte Fach- und Architekturgrundlagen.

**Entscheidung:** Statusautomat `ACTIVE → SETTLING → CLOSED`; Übergänge nur vorwärts. In `CLOSED` bleiben sämtliche fachlichen Daten unveränderlich; der Ersteller darf weiterhin den Freigabelink erneuern oder die Gruppe löschen.

**Begründung:** Nicht separat in der bisherigen Entscheidungsliste dokumentiert.

**Konsequenzen:** Die verbindlichen Details ergeben sich aus der Entscheidung und den nachfolgend verlinkten Kapiteln.

## 9.7 MINSPLIT-ADR-007 – Ausgabenmodell

**Kontext:** Ausgabenmodell in minSplit; siehe verlinkte Fach- und Architekturgrundlagen.

**Entscheidung:** Ausgaben werden ausschließlich in Integer-Cent gespeichert; Storno statt Editieren, fortlaufende **gruppenweit eindeutige Buchungsnummer**.

**Begründung:** Nicht separat in der bisherigen Entscheidungsliste dokumentiert.

**Konsequenzen:** Die verbindlichen Details ergeben sich aus der Entscheidung und den nachfolgend verlinkten Kapiteln.

## 9.8 MINSPLIT-ADR-008 – Teilnehmerentfernung

**Kontext:** Teilnehmerentfernung in minSplit; siehe verlinkte Fach- und Architekturgrundlagen.

**Entscheidung:** Beim Entfernen einer Person werden ihre gültigen Ausgaben **atomar storniert und auf einen verbleibenden Ersatz neu erfasst**; ehemalige Teilnehmer erhalten in minSplit keine weiteren Zahlungsansprüche.

**Begründung:** Nicht separat in der bisherigen Entscheidungsliste dokumentiert.

**Konsequenzen:** Die verbindlichen Details ergeben sich aus der Entscheidung und den nachfolgend verlinkten Kapiteln.

## 9.9 MINSPLIT-ADR-009 – Schlussabrechnung

**Kontext:** Schlussabrechnung in minSplit; siehe verlinkte Fach- und Architekturgrundlagen.

**Entscheidung:** Einmalige centgenaue Schlussabrechnung mit ausgenommenen Rest-Cent und nach Beitrittsreihenfolge deterministisch festgelegtem Zahlungsplan.

**Begründung:** Nicht separat in der bisherigen Entscheidungsliste dokumentiert.

**Konsequenzen:** Die verbindlichen Details ergeben sich aus der Entscheidung und den nachfolgend verlinkten Kapiteln.

## 9.10 MINSPLIT-ADR-010 – Chronik

**Kontext:** Chronik in minSplit; siehe verlinkte Fach- und Architekturgrundlagen.

**Entscheidung:** Die Chronik besteht aus unveränderlichen Einzelereignissen mit stabilen Referenzen; aktuelle Teilnehmernamen werden dynamisch angezeigt, Umbenennungen bleiben als Alt-/Neu-Ereignis erhalten.

**Begründung:** Nicht separat in der bisherigen Entscheidungsliste dokumentiert.

**Konsequenzen:** Die verbindlichen Details ergeben sich aus der Entscheidung und den nachfolgend verlinkten Kapiteln.

## 9.11 MINSPLIT-ADR-011 – Kommunikation

**Kontext:** Kommunikation in minSplit; siehe verlinkte Fach- und Architekturgrundlagen.

**Entscheidung:** Keine WebSockets/automatischen Retries; Swagger/OpenAPI erzeugt den Angular-Client, generierte Dateien nicht manuell anfassen.

**Begründung:** Nicht separat in der bisherigen Entscheidungsliste dokumentiert.

**Konsequenzen:** Die verbindlichen Details ergeben sich aus der Entscheidung und den nachfolgend verlinkten Kapiteln.

## 9.12 MINSPLIT-ADR-012 – Teststrategie

**Kontext:** Teststrategie in minSplit; siehe verlinkte Fach- und Architekturgrundlagen.

**Entscheidung:** Es gilt die gemeinsame Teststrategie gemäß MINFACTORY-ADR-022: automatisierte Unit-Tests und gezielte manuelle Systemprüfungen.

**Begründung:** Nicht separat in der bisherigen Entscheidungsliste dokumentiert.

**Konsequenzen:** Die verbindlichen Details ergeben sich aus der Entscheidung und den nachfolgend verlinkten Kapiteln.

## 9.13 Weiterführende Kapitel

- [Architektur, Gruppenphasen und Transaktionen](04-solution-strategy.md)
- [Datenbank, Integrität und Migrationen](05-building-block-view.md)
- [REST-API und Fehlervertrag](05-building-block-view.md)
- [Angular-Frontend und Visualisierungen](05-building-block-view.md)
- [Sicherheit, Freigabelinks und Datenschutz](08-crosscutting-concepts.md)
- [Unit-Tests, Rechenbeispiele und Review](08-crosscutting-concepts.md)

**Nicht Bestandteil von #202:** Featurecode, echte Migrationen, generierte Clients oder API-/Integrations-/E2E-Tests.
