# 8. Querschnittliche Konzepte

Übergreifende Konzepte: [minFactory](../minfactory/08-crosscutting-concepts.md) und [Repository-Konventionen](../../../AGENTS.md). Nachfolgend stehen nur die minRPS-spezifischen Ergänzungen.

## Validierung, Fehler und Autorisierung

```mermaid
flowchart TD
    A["Request / Socket-Command"] --> V["DTO / strukturelle Validierung"]
    V -->|"ungültig"| E["Sichere Fehlerantwort / ACK"]
    V --> C["Verbindungskontext / Existenz"]
    C --> D["Service + Domain-Invarianten"]
    D -->|"abgelehnt"| E
    D -->|"gültig"| M["Mutation / Ergebnis"]
    M --> P["DTO oder Empfängerprojektion"]
    P --> O["Antwort / Event"]
```

REST nutzt vorhandene NestJS-ValidationPipe, UUID-Parameterprüfung und Swagger-Decorators. WebSocket-Kommandos erhalten explizite DTO-Validierung mittels NestJS/class-validator mit äquivalenten Strukturregeln, einschließlich sicherer Behandlung leerer oder typfalscher Eingaben. Die globale HTTP-Pipe allein ist kein Nachweis für Gateway-Validierung. Keine implizite Annahme unbekannter Properties oder ungültiger Enum-Werte. Validation- und Domain-Fehler werden bei Socket-Kommandos zuverlässig in ACKs übersetzt.

Fachliche Prüfungen bleiben in Services und Domain: existierendes Spiel, korrekte Rolle, eigener Platz, aktuelle Spielversion bei DELETE, Seat, Release und Play, aktuelle Begegnung/Runde, zulässige Geste, keine doppelte Bestätigung, keine Löschung bei Teilnehmern. Öffentlicher Zugriff ersetzt nicht die serverseitige rollenbezogene Autorisierung; keine Firebase-ID, Client-ID oder Erstellerrolle als Berechtigung. Der Socket-Kontext wird serverseitig kontrolliert, nicht vom Nutzer vorgegeben.

REST und Socket.IO nutzen gemeinsame minRPS-Fehlercodes und Semantik, aber transportspezifische Hüllen. REST folgt der bestehenden Struktur mit errorCode, requestId, statusCode und optionalen properties; generische Plattform-/Validierungsfehler müssen sicher klassifiziert werden. Socket-ACK unterscheidet Erfolg von Fehler mit Code und optionalen sicheren Details; keine HTTP-Header-Pflicht für einzelne Commands. Wesentliche Fehlerkategorien sind unbekanntes Spiel, ungültige Eingabe, Namenskonflikt, belegtes Spiel, belegter Platz, unzulässige Rolle oder Phase, veraltete Spielversion, veraltete Runde und bereits bestätigter Zug. Die exakten neuen Code-Namen folgen den bestehenden Konventionen bei der Implementierung. Keine Stacktraces, internen Zustände oder vertraulichen Gesten in Fehlerantworten.

Nur ausdrücklich als nicht ausgeführt definierte Fehlerantworten gelten als eindeutige Ablehnung. Netzwerkfehler, Timeout, unerwartete 5xx und ungültige Antworten gelten als unbekannter Ausgang. Die REST-/Socket-spezifischen Reaktionen stehen in Kapitel 6. 10 Sekunden sind der gemeinsame minRPS-Client-Timeout; kein fachliches Zeitlimit für die Geste. Ein Timeout bricht die serverseitige Ausführung nicht garantiert ab.

## Geheimhaltung

```mermaid
flowchart LR
    M["Interner Match-Zustand"] --> P["Projektionsservice"]
    P --> A["Spieler 1: eigene Geste"]
    P --> B["Spieler 2: eigene Geste"]
    P --> Z["Zuschauer: keine Geste"]
    P --> R["RESULT: beide Gesten für alle"]
```

Die ersten drei Ausgaben gelten vor RESULT; Bestätigungsstatus und erlaubte Historie sind immer für alle sichtbar. Der Projektionsservice ist für jeden ausgehenden Zustand verpflichtend, einschließlich Join, Seat, Release, Disconnect, Timer und Sync. Vollständige interne Payloads werden nie direkt in einen Room gesendet. Logs und Fehlerantworten dürfen die Geheimhaltung nicht umgehen.

## Datenintegrität und Migration

Die [initiale Migration](../../../server/src/core/migrations/1760801000000-create-minrps-games.ts) bleibt unverändert. Eine neue explizite TypeORM-Migration erweitert den Namen auf 64 Zeichen, stellt Unicode-Unterstützung sicher, bereinigt Altdaten und legt den eindeutigen Index mit der in Kapitel 5 definierten Vergleichssemantik an.

```mermaid
flowchart TD
    A["Ziel-DB / Version / Zeichensatz / Altdaten prüfen"] --> B["Backup und Schreibzugriffe während Migration ausschließen"]
    B --> C["Namensspalte erweitern, Trim und Konflikte ermitteln"]
    C --> D["Ältestes Spiel je Konfliktgruppe behält Namen"]
    D --> E["Weitere Namen mit freiem numerischen Zusatz"]
    E --> F["Unique-Index unter Zielkollation erstellen"]
    F --> G["IDs, Links, Zeitpunkte und Eindeutigkeit verifizieren"]
```

Bei gleicher Erstellungszeit dient die ID als stabiler Tie-Breaker. Bei der Vergabe von Zusätzen auch bereits belegte Namen berücksichtigen; maximal 64 Zeichen einhalten. Ursprüngliche Schreibweise ansonsten bewahren. IDs und Zeitpunkte werden nicht geändert, keine Spiele automatisch gelöscht. Automatische Umbenennung ist eine einmalige, abgestimmte Ausnahme von der Unveränderlichkeit der Namen. Unzulässige Altdaten außerhalb der vereinbarten Konfliktregel (z. B. leere Namen) vor Migration ermitteln und gegebenenfalls gesondert klären statt stillschweigend löschen. Die tatsächliche Kollation und Unicode-Zeichenlängensemantik sind vor Umsetzung zu prüfen. Clientseitige Suche und Backend-Vergleich müssen die abgestimmte Case-/Akzentsensitivität und kanonische Äquivalenz berücksichtigen. Keine zusätzliche normalisierte Datenbankspalte. Datenbankkonflikte werden als fachliche Namenskonflikte behandelt, nicht als generische Serverfehler.

## Logging und Missbrauchsschutz

Bestehender LoggerService in allen Backend-Bausteinen, einschließlich Gateway. Relevante Aktionen, Zustandsübergänge und Fehler kontextbezogen protokollieren (requestId bei REST, bei Bedarf matchId, playerId, encounterId und roundNumber). Keine vollständigen Spielzustände, Gesten, rohen Command-/Event-Payloads oder sensitiven Daten protokollieren. Log-Level nach geltenden Plattformkonventionen; kein persistentes Audit-Protokoll von Begegnungen.

Plattformweite Schutzmechanismen nutzen, keine minRPS-spezifischen Rate-Limits definieren. Fehlende gemeinsame Schutzmechanismen sind ein plattformübergreifendes Risiko. Kein fachliches Inaktivitätslimit oder automatische Löschung als Ersatz für Missbrauchsschutz.

## Teststrategie

Ausschließlich automatisierte Unit-Tests mit vorhandenen Vitest-/Angular-TestBed- bzw. NestJS-TestingModule-Konventionen und zentralen Mocks. Keine zusätzliche Integrations-, API- oder E2E-Testinfrastruktur. Getrennte Socket-Vertragstypen mit isolierten Tests anhand konsistenter Fixtures an den Mapper-/Adapter-Grenzen prüfen; der Backend-Vertrag ist maßgeblich. Solche Tests beweisen keine vollständige Transportkompatibilität.

| Prüffokus                                                                                                              | Nachweis                                                     |
| ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Neun Gestenkombinationen und kontrollierter Zufall                                                                     | Domain-/Service-Unit-Tests                                   |
| Phase, Rolle, Versionskonflikte, konkurrierende und doppelte Commands, veraltete Timer                                                    | Domain-/Service-Unit-Tests mit kontrollierter Zeit und Mocks |
| Projektion aus jeder Rolle einschließlich unvollständiger Runde                                                        | Projektions- und Gateway-Unit-Tests                          |
| ACK, ausschließlich manuell ausgelöster Klärungs-Sync, Timeout, alte Antworten, Lifecycle                                                                          | Service-/Repository-/Gateway-Unit-Tests                      |
| Suche, Filter, Sortierung, Cache und Sperren                                                                           | Frontend-Service-Unit-Tests                                  |
| Join/Lösch-Race, echte DB-Eindeutigkeit und Migration, Socket-Verträge über reale Clients, Browsernavigation, Neustart | Manuelle bausteinübergreifende Prüfung                       |

Migrationen entsprechend AGENTS.md manuell verifizieren, keine Migrations-Spec-Dateien. Die manuellen Prüfszenarien ergänzen die [fachliche Verifikation](../../business/minrps/04-verification.md); sie sind Zielprüfungen, keine bereits ausgeführten Tests.
