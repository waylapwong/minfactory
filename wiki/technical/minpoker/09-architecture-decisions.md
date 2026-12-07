# 9. Architekturentscheidungen

Status aller folgenden ADRs: **vorgeschlagen im Rahmen von #312**, noch nicht implementiert. Die fachliche SRS hat Vorrang.

| ADR | Kontext und Entscheidung | Alternativen und Konsequenzen |
| --- | --- | --- |
| ADR-01 | Bestehende Clean Architecture behalten; MinPokerGame als Root, Hand und Spieler als interne Konsistenzgrenze. | Separate unabhängige Hand-Services oder Microservice erhöhen Transaktions-/Mapping-Aufwand. Root bleibt fachlich fokussiert; reine Bewertungsfunktionen können ausgelagert werden. |
| ADR-02 | Relationale DB mit versioniertem aktuellem Snapshot und konsistenten Metadaten über TypeORM; Transaktion/Sperre pro Mutation. | Nur In-Memory verliert Zustand; vollständiges Event Sourcing schafft unnötige Historie; vollständig normalisierte Handdaten sind möglich, aber für kleine Aggregate aufwendiger. Snapshot benötigt Schema-Migration und Validierung. |
| ADR-03 | Revisionierte Snapshots, typisierte Commands, Deduplizierungsreceipt, private und öffentliche Projektionen; keine optimistischen Pokeränderungen. | Deltas oder Event-Replay reduzieren Übertragung, erhöhen Recovery-Komplexität. Vollständige kleine Snapshots vereinfachen Sync; Zuschauerlast messen. |
| ADR-04 | Registrierte Identität über bestehende Firebase-/minFactory-Dienste; Gäste über serverseitig verifizierbares opakes Credential, keine minFactory-Kontoanlage. | Firebase Anonymous Auth wäre möglich, würde aber bestehende Accountauflösung/Anmeldung und getrennte Identitäten betreffen; eigene opake Gastnachweise halten Feature-Grenze klar. Browser-Persistenz und Missbrauchsschutz müssen geprüft werden. |
| ADR-05 | Zunächst ein aktiver Spielprozess mit vorhandener DB; Timer als persistierbare Zustände plus flüchtiger Scheduler, Recovery pausiert. | Redis/Queue/mehrere Worker erst bei belegtem Skalierungsbedarf; Prozesswechsel und harte Abstürze verlangen Zeitcheckpoint-Konzept und eindeutige Ownership. |
| ADR-06 | Kryptografisch geeignete Zufallsquelle und deterministisch testbare Deck-/Handlogik im Backend. | Math.random im Ist reicht nicht als Ziel für faire, schwer vorhersagbare Karten. Keine zusätzliche Pokerbibliothek ohne Vergleich und Tests. |
| ADR-07 | REST für Übersicht/Verwaltung/Summary, Socket.IO für Live-Spiel; beide verwenden dieselbe Domain-/Transaktionsgrenze. | Alles über einen Transport umzubauen hätte keinen belegten Nutzen. REST-OpenAPI wird generiert; Socket-Payloads explizit validieren und versionieren. |
| ADR-08 | Keine dauerhafte Handhistorie; nur aktueller Spielzustand, technische Receipts und terminale Summary. | Eventlog aller Karten/Aktionen erhöht Datenhaltung und Leckrisiko. Fehleranalyse über redigierte technische Logs, nicht private Karten. |

Noch nicht festgelegte Details und Risiken stehen in [Kapitel 11](11-risks-and-technical-debt.md). Die ADRs stellen technische Vorschläge dar, keine Änderung der Produktanforderungen.
