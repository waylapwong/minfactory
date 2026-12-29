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

Die produktspezifischen ADRs sind Entwurfsentscheidungen, soweit sie nicht ausdrücklich abgestimmt sind. Persistenzgrenze, plattformkonforme Konfliktstrategie, manuelle Fehlerklärung, Qualitätsprioritäten, Accountlöschung, Namenswahl ohne Avatare, Gastidentität je Browsersitzung und Release-Kompatibilität sind abgestimmt. Die abgestimmten Entscheidungen stehen in [Kapitel 11](11-risks-and-technical-debt.md).

Gemeinsame Architekturentscheidungen gelten gemäß [Plattform-ADRs](../minfactory/09-architecture-decisions.md); ersatzlos entfallene redundante ADR-Kennungen werden nicht erneut vergeben.

## 9.1 MINPOKER-ADR-001 – Domänenmodell und Konsistenzgrenze

**Kontext:** Turnier, laufende Hand und Teilnehmer besitzen zusammenhängende fachliche Zustände, die konsistent geändert werden müssen.

**Entscheidung:** MinPokerGame bildet die fachliche Konsistenzgrenze für Turnier, Hand und Spieler. Die gemeinsame Schichtenarchitektur gilt gemäß MINFACTORY-ADR-003.

**Begründung:** Separate unabhängige Hand-Services oder Microservice erhöhen Transaktions-/Mapping-Aufwand.

**Konsequenzen:** Root bleibt fachlich fokussiert; reine Bewertungsfunktionen können ausgelagert werden.

## 9.2 MINPOKER-ADR-002 – Persistente Spielzustände

**Kontext:** Abgeschlossene Hände sollen erhalten bleiben, während eine laufende Hand bei Neustart verloren gehen darf.

**Entscheidung:** Persistenter Turnierstand vor der ersten Hand und atomar nach jeder vollständig abgeschlossenen Hand; nur laufende Hand flüchtig. Dauerhafte Verwaltungsdaten und terminale Ergebnisse bei Änderung speichern.

**Begründung:** Abgeschlossene Hände bleiben erhalten, ohne jede einzelne Spielaktion oder private Karten zu persistieren. Die laufende Hand darf bei Neustart gemäß MINFACTORY-ADR-016 verloren gehen.

**Konsequenzen:** Persistente Handgrenzen benötigen atomare Speicherung und Validierung; unterbrochene Hände werden verworfen.

## 9.3 MINPOKER-ADR-003 – Snapshots und Commands

**Kontext:** Die Synchronisation öffentlicher und privater Spielzustände muss auch nach verlorenen Ereignissen zuverlässig möglich sein.

**Entscheidung:** Empfängerbezogene vollständige Poker-Snapshots mit Hand-/Zugidentität und bedarfsgerechter Command-Deduplizierung. Keine Socket-Ressourcenversionierung; REST-Konfliktstrategie und Fehlerklärung gemäß MINFACTORY-ADR-015 und MINFACTORY-ADR-013.

**Begründung:** Deltas oder Event-Replay reduzieren Übertragung, erhöhen Recovery-Komplexität. Vollständige kleine Snapshots vereinfachen Sync.

**Konsequenzen:** Zuschauerlast messen.

## 9.4 MINPOKER-ADR-004 – Account- und Gastidentität

**Kontext:** Registrierte und nicht registrierte Teilnehmer benötigen getrennte, eindeutig zuordenbare Identitäten.

**Entscheidung:** Registrierte Identität über bestehende Firebase-/minFactory-Dienste; Gäste über serverseitig verifizierbares opakes Credential nur für die aktuelle Browsersitzung, keine minFactory-Kontoanlage. Teilnahme als Account erst nach ausdrücklichem Verlassen einer bekannten laufenden Gastteilnahme derselben Sitzung; kein Sitztransfer. Die dauerhafte Teilnehmer-/Sitzzuordnung ist vom Credential-Lebenszyklus getrennt. Namenswahl erfolgt atomar beim Join, ohne Avatar; der Name bleibt während der Teilnahme unveränderlich.

**Begründung:** Firebase Anonymous Auth wäre möglich, würde aber bestehende Accountauflösung/Anmeldung und getrennte Identitäten betreffen; eigene opake Gastnachweise halten Feature-Grenze klar.

**Konsequenzen:** Nur ein gültiger Nachweis innerhalb der Browsersitzung erlaubt manuelle Wiederverbindung; nach Verlust des Nachweises bleibt der Sitz reserviert und durch den Ersteller entfernbar. Der Nachweis wird als sitzungsgebundenes Cookie übertragen. Serverseitiger Ablauf und Widerruf werden geprüft. Eine wiederhergestellte Browsersitzung ist kein Beweis für einen neuen Browserstart. Siehe MINPOKER-O-003 und MINPOKER-O-008.

## 9.5 MINPOKER-ADR-005 – Spielprozess und Recovery

**Kontext:** Der Spielprozess benötigt Timer und einen definierten Wiederanlauf nach einem Prozessausfall.

**Entscheidung:** Nach Neustart letzten bestätigten Turnierstand laden, pausieren und beim Fortsetzen neue Hand beginnen. Laufende Hand und Timer bleiben flüchtig.

**Begründung:** Redis/Queue/mehrere Worker erst bei belegtem Skalierungsbedarf.

**Konsequenzen:** Keine Rekonstruktion laufender Hände; neue Timer- und Handidentitäten. Die Zeit der verlorenen Hand entfällt. Dauerhafte Verwaltungsänderungen bleiben nach SRS wirksam. Nur eine aktive Spiel-/Scheduler-Instanz darf Änderungen steuern.

## 9.6 MINPOKER-ADR-006 – Zufall und Handlogik

**Kontext:** Die Kartenreihenfolge muss fair und schwer vorhersagbar sein; die Handregeln müssen prüfbar bleiben.

**Entscheidung:** Kryptografisch geeignete Zufallsquelle und deterministisch testbare Deck-/Handlogik im Backend.

**Begründung:** Faire, schwer vorhersagbare Karten benötigen eine geeignete Zufallsquelle.

**Konsequenzen:** Keine zusätzliche Pokerbibliothek ohne Vergleich und Tests.

## 9.7 MINPOKER-ADR-007 – REST und Socket.IO

**Kontext:** Verwaltungsfunktionen und laufende Spielkommunikation haben unterschiedliche Schnittstellenanforderungen.

**Entscheidung:** REST für Übersicht, Verwaltung und Summary; Socket.IO für Live-Spiel. Beide verwenden dieselbe fachliche Konsistenzgrenze.

**Begründung:** Alles über einen Transport umzubauen hätte keinen belegten Nutzen.

**Konsequenzen:** REST-OpenAPI wird generiert; Socket-Payloads explizit validieren; keine Ressourcenversionen. Gemeinsame ACK-/Namenskonventionen gelten. MINFACTORY-ADR-020 gilt für beide Transporte.

## 9.8 MINPOKER-ADR-008 – Handhistorie und Summary

**Kontext:** Das dauerhaft verfügbare Ergebnis benötigt keine vollständige Historie aller Karten und Aktionen.

**Entscheidung:** Keine dauerhafte Handhistorie; nur bestätigter Turnierstand an Handgrenzen, erforderliche dauerhafte Verwaltungsdaten und terminale Summary. Laufende Hand und handbezogene Deduplizierung sind flüchtig.

**Begründung:** Eventlog aller Karten/Aktionen erhöht Datenhaltung und Leckrisiko.

**Konsequenzen:** Fehleranalyse über redigierte technische Logs, nicht private Karten.

Abgestimmte Entscheidungen und Risiken stehen in [Kapitel 11](11-risks-and-technical-debt.md). Die Persistenzgrenze ist auch in der SRS dokumentiert.
