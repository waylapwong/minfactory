# 9. Architekturentscheidungen

## Inhaltsverzeichnis

- [9.1 ADR-001 – Persistenz und Betrieb](#91-adr-001--persistenz-und-betrieb)
- [9.2 ADR-002 – Autorität und Regeln](#92-adr-002--autorität-und-regeln)
- [9.3 ADR-003 – Nebenläufigkeit](#93-adr-003--nebenläufigkeit)
- [9.4 ADR-004 – Namensintegrität](#94-adr-004--namensintegrität)
- [9.5 ADR-005 – Kommunikation](#95-adr-005--kommunikation)
- [9.6 ADR-006 – Geheimhaltung](#96-adr-006--geheimhaltung)
- [9.7 ADR-007 – Rundensteuerung](#97-adr-007--rundensteuerung)
- [9.8 ADR-008 – Command-Fehler](#98-adr-008--command-fehler)
- [9.9 ADR-009 – Verbindung und Identität](#99-adr-009--verbindung-und-identität)
- [9.10 ADR-010 – Fehler- und Schnittstellenverträge](#910-adr-010--fehler--und-schnittstellenverträge)
- [9.11 ADR-011 – Singleplayer](#911-adr-011--singleplayer)
- [9.12 ADR-012 – Frontend-State](#912-adr-012--frontend-state)
- [9.13 ADR-013 – REST-Übersicht](#913-adr-013--rest-übersicht)
- [9.14 ADR-014 – Sicherheit und Logging](#914-adr-014--sicherheit-und-logging)
- [9.15 ADR-015 – Tests und Qualität](#915-adr-015--tests-und-qualität)
- [9.16 ADR-016 – Dokumentation](#916-adr-016--dokumentation)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/09-architecture-decisions.md).

Die abgestimmten Entscheidungen sind thematisch zusammengefasst. Sie gelten für die Zielarchitektur; Implementierungsabweichungen stehen in Kapitel 11. Die T-Nummern ermöglichen die Rückverfolgung der Abstimmung aus [Issue #329](https://github.com/waylapwong/minfactory/issues/329). ADR-IDs werden in der bisherigen Reihenfolge der Entscheidungstabelle vergeben; die T-Referenzen bleiben erhalten. Nicht separat dokumentierte Begründungen werden nicht ergänzt.

## 9.1 ADR-001 – Persistenz und Betrieb

**Kontext:** Persistenz und Betrieb; Abstimmungsreferenzen (T01, T02, T28, T29).

**Entscheidung:** Metadaten dauerhaft, Matches flüchtig und getrennt; lazy Erzeugung und Löschung bei null Teilnehmern; Single Instance statt verteilt gespeichertem Zustand

**Begründung:** Soweit dokumentiert, in der Entscheidungsbeschreibung enthalten; keine zusätzliche Begründung ergänzt.

**Konsequenzen:** Kein Redis, kein Restore von Begegnungen; Betriebsrandbedingung

## 9.2 ADR-002 – Autorität und Regeln

**Kontext:** Autorität und Regeln; Abstimmungsreferenzen (T03, T08, T09, T27).

**Entscheidung:** Server entscheidet Ergebnisse, Rollen und Phasen; explizite Phase, Begegnungs-ID und Rundennummer; gemeinsame reine Ergebnisregel statt doppelter Spiellogik

**Begründung:** Soweit dokumentiert, in der Entscheidungsbeschreibung enthalten; keine zusätzliche Begründung ergänzt.

**Konsequenzen:** Alte Aktionen abweisen; Frontend nur Darstellung und Eingabe

## 9.3 ADR-003 – Nebenläufigkeit

**Kontext:** Nebenläufigkeit; Abstimmungsreferenzen (T10, T11).

**Entscheidung:** Geordnete Zustellung und Verarbeitung mit serverseitiger Spielversion gemäß Plattform-SRS; synchrone Domain-Mutationen und gezielte gemeinsame Sperre pro Spiel-ID für kritische asynchrone Abläufe

**Begründung:** Soweit dokumentiert, in der Entscheidungsbeschreibung enthalten; keine zusätzliche Begründung ergänzt.

**Konsequenzen:** Keine globale Sperre; keine verteilte Konsistenz; Versandordnung explizit sicherstellen

## 9.4 ADR-004 – Namensintegrität

**Kontext:** Namensintegrität; Abstimmungsreferenzen (T12, T50, T51).

**Entscheidung:** Case-insensitiver, akzentsensitiver Unique-Index, kanonische Unicode-Äquivalenz, keine normalisierte Spalte; automatische Konfliktumbenennung bei Migration

**Begründung:** Soweit dokumentiert, in der Entscheidungsbeschreibung enthalten; keine zusätzliche Begründung ergänzt.

**Konsequenzen:** Eindeutigkeit atomar in DB; produktive Version und Daten prüfen

## 9.5 ADR-005 – Kommunikation

**Kontext:** Kommunikation; Abstimmungsreferenzen (T04, T06, T14, T15).

**Entscheidung:** REST für Verwaltung und Singleplayer, Socket.IO für aktive Teilnahme; vollständige Snapshots und Service-lokaler read-only Observable statt globalem Eventbus; native ACK separat

**Begründung:** Soweit dokumentiert, in der Entscheidungsbeschreibung enthalten; keine zusätzliche Begründung ergänzt.

**Konsequenzen:** Ein konsistenter Zustandsfluss; vollständige Snapshots verursachen Übertragungsaufwand

## 9.6 ADR-006 – Geheimhaltung

**Kontext:** Geheimhaltung; Abstimmungsreferenzen (T07).

**Entscheidung:** Eigener Projektionsservice statt Maskierung einzelner Eventpfade

**Begründung:** Soweit dokumentiert, in der Entscheidungsbeschreibung enthalten; keine zusätzliche Begründung ergänzt.

**Konsequenzen:** Jede Zustandsausgabe muss Projektion durchlaufen

## 9.7 ADR-007 – Rundensteuerung

**Kontext:** Rundensteuerung; Abstimmungsreferenzen (T13, T21).

**Entscheidung:** Service besitzt Ergebnis-Timer; Serverübergang statt Client-Timer oder Restzeit im Multiplayer

**Begründung:** Soweit dokumentiert, in der Entscheidungsbeschreibung enthalten; keine zusätzliche Begründung ergänzt.

**Konsequenzen:** Maximal ein Timer pro Spiel; Netzwerkverzögerungen beeinflussen sichtbare Dauer

## 9.8 ADR-008 – Command-Fehler

**Kontext:** Command-Fehler; Abstimmungsreferenzen (T16, T17, T18).

**Entscheidung:** Bei unbekanntem Ausgang ausschließlich ausdrücklich ausgelöster lesender Sync, keine automatische Klärungsanfrage oder Mutation; bei Sync-Fehler Teilnahme erhalten und Mutationen sperren; 10 s Timeout

**Begründung:** Soweit dokumentiert, in der Entscheidungsbeschreibung enthalten; keine zusätzliche Begründung ergänzt.

**Konsequenzen:** Erfolgreicher manueller Sync entsperrt Aktionen; reguläre Snapshots bleiben sichtbar; Verlassen bleibt möglich

## 9.9 ADR-009 – Verbindung und Identität

**Kontext:** Verbindung und Identität; Abstimmungsreferenzen (T05, T19, T20, T30, T31, T35, T36, T53).

**Entscheidung:** UUID pro Socket, typisiertes socket.data, native Rooms, keine redundanten Maps; expliziter Connect, keine Reconnection; Disconnect statt Leave; nur Join enthält Spiel-ID, keine Client-Akteur-ID; fehlgeschlagener Join baut Verbindung ab

**Begründung:** Soweit dokumentiert, in der Entscheidungsbeschreibung enthalten; keine zusätzliche Begründung ergänzt.

**Konsequenzen:** Einfacher Lifecycle und serverseitige Autorisierung; Retry beginnt als neuer Zuschauer; allgemeine bisherige Room-/ID-Repository-Empfehlung wird für minRPS gezielt abgelöst

## 9.10 ADR-010 – Fehler- und Schnittstellenverträge

**Kontext:** Fehler- und Schnittstellenverträge; Abstimmungsreferenzen (T32, T33, T34).

**Entscheidung:** Gemeinsame Fehlersemantik mit transportspezifischen Hüllen; getrennte Socket-Typen und isolierte Vertragstests statt Shared-Package/AsyncAPI; native DTO-Validierung plus Domain-Regeln

**Begründung:** Soweit dokumentiert, in der Entscheidungsbeschreibung enthalten; keine zusätzliche Begründung ergänzt.

**Konsequenzen:** Vertrag muss beidseitig gepflegt werden; kein manuelles Editieren generierter REST-Dateien

## 9.11 ADR-011 – Singleplayer

**Kontext:** Singleplayer; Abstimmungsreferenzen (T22, T23, T24, T25, T26, T49).

**Entscheidung:** Zustandslose REST-Ergebnisberechnung; lokale Begegnungs-/Runden-/Versuchsidentität und Ergebnisphase; eindeutige Ablehnung von unbekanntem Ergebnis trennen; gemeinsamer 10 s Timeout; manuelle Verfügbarkeitsprüfung über öffentlichen GET /health ohne DB

**Begründung:** Soweit dokumentiert, in der Entscheidungsbeschreibung enthalten; keine zusätzliche Begründung ergänzt.

**Konsequenzen:** Keine persistenten Sessions, kein Polling, keine automatische Wiederholung; unbekannte Runde verwerfen

## 9.12 ADR-012 – Frontend-State

**Kontext:** Frontend-State; Abstimmungsreferenzen (T37, T38, T39, T40).

**Entscheidung:** Native Signals und Root-Services mit explizitem Reset; lokale Filter/Sortierung auf vollständiger Liste; vorhandener Guard plus beforeunload

**Begründung:** Soweit dokumentiert, in der Entscheidungsbeschreibung enthalten; keine zusätzliche Begründung ergänzt.

**Konsequenzen:** Kein zusätzlicher Store, keine Pagination, keine Echtzeitübersicht; Browsergrenzen beachten

## 9.13 ADR-013 – REST-Übersicht

**Kontext:** REST-Übersicht; Abstimmungsreferenzen (T52, T54).

**Entscheidung:** Unbekannter Schreibausgang erfordert manuelle Aktualisierung; gegenseitiger Ausschluss der REST-Operationen innerhalb einer Client-Instanz

**Begründung:** Soweit dokumentiert, in der Entscheidungsbeschreibung enthalten; keine zusätzliche Begründung ergänzt.

**Konsequenzen:** Keine Idempotency-Keys, keine automatische Abfrage bei unbekanntem Ausgang; Suche/Filter bleiben nutzbar

## 9.14 ADR-014 – Sicherheit und Logging

**Kontext:** Sicherheit und Logging; Abstimmungsreferenzen (T41, T42).

**Entscheidung:** Plattformweiter Missbrauchsschutz und Logger mit Kontext statt produktspezifischem Rate-Limit oder Audit

**Begründung:** Soweit dokumentiert, in der Entscheidungsbeschreibung enthalten; keine zusätzliche Begründung ergänzt.

**Konsequenzen:** Gemeinsame Schutzlücken dokumentieren; keine Gesten oder kompletten Payloads loggen

## 9.15 ADR-015 – Tests und Qualität

**Kontext:** Tests und Qualität; Abstimmungsreferenzen (T43, T44).

**Entscheidung:** Ausschließlich automatisierte Unit-Tests, manuelle bausteinübergreifende Prüfungen; nur plattformweite Qualitätsziele

**Begründung:** Soweit dokumentiert, in der Entscheidungsbeschreibung enthalten; keine zusätzliche Begründung ergänzt.

**Konsequenzen:** Restrisiken bei Laufzeitkompatibilität und Last; keine produktspezifischen erfundenen Grenzwerte

## 9.16 ADR-016 – Dokumentation

**Kontext:** Dokumentation; Abstimmungsreferenzen (T45, T46, T47, T48).

**Entscheidung:** Thematisch gruppierte Entscheidungen, Zielarchitektur mit zentralem Ist-Abgleich, architekturrelevante Details und umfassende Mermaid-Diagramme

**Begründung:** Soweit dokumentiert, in der Entscheidungsbeschreibung enthalten; keine zusätzliche Begründung ergänzt.

**Konsequenzen:** Kein doppeltes Ist-/Soll-Handbuch; Code bleibt Referenz für Implementierungsdetails
