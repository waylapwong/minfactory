# 9. Architekturentscheidungen

## Inhaltsverzeichnis

- [9.1 MINPOKER-ADR-001 – Domänenmodell und Konsistenzgrenze](#91-minpoker-adr-001--domänenmodell-und-konsistenzgrenze)
- [9.2 MINPOKER-ADR-002 – Persistente Spielzustände](#92-minpoker-adr-002--persistente-spielzustände)
- [9.3 MINPOKER-ADR-003 – Snapshots und Commands](#93-minpoker-adr-003--snapshots-und-commands)
- [9.4 MINPOKER-ADR-004 – Account- und Gastidentität](#94-minpoker-adr-004--account--und-gastidentität)
- [9.5 MINPOKER-ADR-005 – Spielprozess und Recovery](#95-minpoker-adr-005--spielprozess-und-recovery)
- [9.6 MINPOKER-ADR-006 – Zufall und Handlogik](#96-minpoker-adr-006--zufall-und-handlogik)
- [9.7 MINPOKER-ADR-007 – REST und Socket.IO](#97-minpoker-adr-007--rest-und-socketio)
- [9.8 MINPOKER-ADR-008 – Handhistorie und Summary](#98-minpoker-adr-008--handhistorie-und-summary)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/09-architecture-decisions.md).

Status aller folgenden ADRs: **vorgeschlagen im Rahmen von #312**, noch nicht implementiert. Die fachliche SRS hat Vorrang.

## 9.1 MINPOKER-ADR-001 – Domänenmodell und Konsistenzgrenze

**Kontext:** Domänenmodell und Konsistenzgrenze im minPoker-Zielentwurf.

**Entscheidung:** Bestehende Clean Architecture behalten; MinPokerGame als Root, Hand und Spieler als interne Konsistenzgrenze.

**Begründung:** Separate unabhängige Hand-Services oder Microservice erhöhen Transaktions-/Mapping-Aufwand.

**Konsequenzen:** Root bleibt fachlich fokussiert; reine Bewertungsfunktionen können ausgelagert werden.

## 9.2 MINPOKER-ADR-002 – Persistente Spielzustände

**Kontext:** Persistente Spielzustände im minPoker-Zielentwurf.

**Entscheidung:** Relationale DB mit versioniertem aktuellem Snapshot und konsistenten Metadaten über TypeORM; Transaktion/Sperre pro Mutation.

**Begründung:** Nur In-Memory verliert Zustand; vollständiges Event Sourcing schafft unnötige Historie; vollständig normalisierte Handdaten sind möglich, aber für kleine Aggregate aufwendiger.

**Konsequenzen:** Snapshot benötigt Schema-Migration und Validierung.

## 9.3 MINPOKER-ADR-003 – Snapshots und Commands

**Kontext:** Snapshots und Commands im minPoker-Zielentwurf.

**Entscheidung:** Revisionierte Snapshots, typisierte Commands, Deduplizierungsreceipt, private und öffentliche Projektionen; keine optimistischen Pokeränderungen.

**Begründung:** Deltas oder Event-Replay reduzieren Übertragung, erhöhen Recovery-Komplexität. Vollständige kleine Snapshots vereinfachen Sync.

**Konsequenzen:** Zuschauerlast messen.

## 9.4 MINPOKER-ADR-004 – Account- und Gastidentität

**Kontext:** Account- und Gastidentität im minPoker-Zielentwurf.

**Entscheidung:** Registrierte Identität über bestehende Firebase-/minFactory-Dienste; Gäste über serverseitig verifizierbares opakes Credential, keine minFactory-Kontoanlage.

**Begründung:** Firebase Anonymous Auth wäre möglich, würde aber bestehende Accountauflösung/Anmeldung und getrennte Identitäten betreffen; eigene opake Gastnachweise halten Feature-Grenze klar.

**Konsequenzen:** Browser-Persistenz und Missbrauchsschutz müssen geprüft werden.

## 9.5 MINPOKER-ADR-005 – Spielprozess und Recovery

**Kontext:** Spielprozess und Recovery im minPoker-Zielentwurf.

**Entscheidung:** Zunächst ein aktiver Spielprozess mit vorhandener DB; Timer als persistierbare Zustände plus flüchtiger Scheduler, Recovery pausiert.

**Begründung:** Redis/Queue/mehrere Worker erst bei belegtem Skalierungsbedarf.

**Konsequenzen:** Prozesswechsel und harte Abstürze verlangen Zeitcheckpoint-Konzept und eindeutige Ownership.

## 9.6 MINPOKER-ADR-006 – Zufall und Handlogik

**Kontext:** Zufall und Handlogik im minPoker-Zielentwurf.

**Entscheidung:** Kryptografisch geeignete Zufallsquelle und deterministisch testbare Deck-/Handlogik im Backend.

**Begründung:** Math.random im Ist reicht nicht als Ziel für faire, schwer vorhersagbare Karten.

**Konsequenzen:** Keine zusätzliche Pokerbibliothek ohne Vergleich und Tests.

## 9.7 MINPOKER-ADR-007 – REST und Socket.IO

**Kontext:** REST und Socket.IO im minPoker-Zielentwurf.

**Entscheidung:** REST für Übersicht/Verwaltung/Summary, Socket.IO für Live-Spiel; beide verwenden dieselbe Domain-/Transaktionsgrenze.

**Begründung:** Alles über einen Transport umzubauen hätte keinen belegten Nutzen.

**Konsequenzen:** REST-OpenAPI wird generiert; Socket-Payloads explizit validieren und versionieren.

## 9.8 MINPOKER-ADR-008 – Handhistorie und Summary

**Kontext:** Handhistorie und Summary im minPoker-Zielentwurf.

**Entscheidung:** Keine dauerhafte Handhistorie; nur aktueller Spielzustand, technische Receipts und terminale Summary.

**Begründung:** Eventlog aller Karten/Aktionen erhöht Datenhaltung und Leckrisiko.

**Konsequenzen:** Fehleranalyse über redigierte technische Logs, nicht private Karten.

Noch nicht festgelegte Details und Risiken stehen in [Kapitel 11](11-risks-and-technical-debt.md). Die ADRs stellen technische Vorschläge dar, keine Änderung der Produktanforderungen.
