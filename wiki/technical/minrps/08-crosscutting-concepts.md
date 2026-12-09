# 8. Querschnittliche Konzepte

## Inhaltsverzeichnis

- [8.1 Validierung, Fehler und Autorisierung](#81-validierung-fehler-und-autorisierung)
- [8.2 Geheimhaltung](#82-geheimhaltung)
- [8.3 Datenintegrität und Migration](#83-datenintegrität-und-migration)
- [8.4 Logging und Missbrauchsschutz](#84-logging-und-missbrauchsschutz)
- [8.5 Teststrategie](#85-teststrategie)

Übergreifende Konzepte: [minFactory](../minfactory/08-crosscutting-concepts.md) und [Repository-Konventionen](../../../AGENTS.md). Nachfolgend stehen nur die minRPS-spezifischen Ergänzungen.

## 8.1 Validierung, Fehler und Autorisierung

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

REST nutzt die plattformweiten NestJS-Konventionen für ValidationPipe, UUID-Parameterprüfung und Swagger-Decorators. WebSocket-Kommandos erhalten explizite DTO-Validierung mittels NestJS/class-validator mit äquivalenten Strukturregeln, einschließlich sicherer Behandlung leerer oder typfalscher Eingaben. Die globale HTTP-Pipe allein ist kein Nachweis für Gateway-Validierung. Keine implizite Annahme unbekannter Properties oder ungültiger Enum-Werte. Validation- und Domain-Fehler werden bei Socket-Kommandos zuverlässig in ACKs übersetzt.

Fachliche Prüfungen bleiben in Services und Domain: existierendes Spiel, korrekte Rolle, eigener Platz, aktuelle REST-Version bei DELETE; aktueller fachlicher Zustand bei Seat, Release und Play ohne Ressourcenversion, aktuelle Begegnung/Runde, zulässige Geste, keine doppelte Bestätigung, keine Löschung bei Teilnehmern. Öffentlicher Zugriff ersetzt nicht die serverseitige rollenbezogene Autorisierung; keine Firebase-ID, Client-ID oder Erstellerrolle als Berechtigung. Der Socket-Kontext wird serverseitig kontrolliert, nicht vom Nutzer vorgegeben.

REST und Socket.IO nutzen gemeinsame minRPS-Fehlercodes und Semantik, aber transportspezifische Hüllen. REST folgt MINFACTORY-ADR-013; generische Plattform-/Validierungsfehler müssen sicher klassifiziert werden. Socket-ACK unterscheidet Erfolg von Fehler mit Code und optionalen sicheren Details; keine HTTP-Header-Pflicht für einzelne Commands. Wesentliche Fehlerkategorien sind unbekanntes Spiel, ungültige Eingabe, Namenskonflikt, belegtes Spiel, belegter Platz, unzulässige Rolle oder Phase, veraltete REST-Version, zustandsbedingte Ablehnung, veraltete Runde und bereits bestätigter Zug. Konkrete Fehlercode-Namen folgen den Plattformkonventionen; siehe MINRPS-O-003. Keine Stacktraces, internen Zustände oder vertraulichen Gesten in Fehlerantworten.

Nur ausdrücklich als nicht ausgeführt definierte Fehlerantworten gelten als eindeutige Ablehnung. Netzwerkfehler, Timeout, unerwartete 5xx und ungültige Antworten gelten als unbekannter Ausgang. Jede serverseitige Spielzugablehnung erfordert manuelle Klärung auch bei eindeutigem Ausgang; Singleplayer prüft Verfügbarkeit, Multiplayer liest den aktuellen Zustand. Zustandsbedingte Löschablehnungen erfordern manuelles Laden der gesamten Übersicht. Die REST-/Socket-spezifischen Reaktionen stehen in Kapitel 6. 10 Sekunden sind der gemeinsame minRPS-Client-Timeout; kein fachliches Zeitlimit für die Geste. Ein Timeout bricht die serverseitige Ausführung nicht garantiert ab.

## 8.2 Geheimhaltung

```mermaid
flowchart LR
    M["Interner Match-Zustand"] --> P["Projektionsservice"]
    P --> A["Spieler 1: eigene Geste"]
    P --> B["Spieler 2: eigene Geste"]
    P --> Z["Zuschauer: keine Geste"]
    P --> R["RESULT: beide Gesten für alle"]
```

Die ersten drei Ausgaben gelten vor RESULT; Bestätigungsstatus und erlaubte Historie sind immer für alle sichtbar. Der Projektionsservice ist für jeden ausgehenden Zustand verpflichtend, einschließlich Join, Seat, Release, Disconnect, Timer und Sync. Vollständige interne Payloads werden nie direkt in einen Room gesendet. Logs und Fehlerantworten dürfen die Geheimhaltung nicht umgehen.

## 8.3 Datenintegrität und Migration

Die Migration erhält bestehende Spielnamen, IDs, Erstellungszeitpunkte und Spiellinks unverändert. Neue Namen werden gemäß MINFACTORY-REQ-092 und MINRPS-REQ-030 validiert; bestehende Namen unterliegen dem Bestandsschutz gemäß MINRPS-REQ-031. Auch bestehende Namen müssen bei der Eindeutigkeitsprüfung neuer Spiele berücksichtigt werden. Keine automatische Umbenennung oder Löschung.

Vor Migration Altdaten, tatsächliche DB-Kollation, Unicode-Unterstützung, Zeichenlänge und mögliche Konfliktgruppen ermitteln. Die technische Durchsetzung der Eindeutigkeit bei parallelen Neuerstellungen muss auch dann atomar funktionieren, wenn alte Namen unter neuer Vergleichssemantik kollidieren. Konkrete Speicherung, Vergleichssemantik und Constraints gemäß MINRPS-O-002 abstimmen; ein Unique-Index über alle Bestandsnamen allein ist bei vorhandenen Konfliktgruppen nicht ausreichend. Keine irreversible Bereinigung ohne fachliche Freigabe. Backup und kontrollierte Schreibpause für erforderliche Migrationen vorsehen.

Manuelle Migrationsprüfung: unveränderte Bestandsnamen und Identitäten, gültige und ungültige neue Namen, konkurrierende Neuerstellung und Suche mit gemeinsamer Vergleichssemantik. Technische Prüfungen ergänzen die fachliche Verifikation.

## 8.4 Logging und Missbrauchsschutz

Logging folgt MINFACTORY-ADR-021. Für minRPS können `matchId`, `playerId`, `encounterId` und `roundNumber` als sichere Kontextdaten dienen. Vollständige Spielzustände, Gesten und rohe Command-/Event-Payloads dürfen nicht protokolliert werden. Ein persistentes Audit-Protokoll von Begegnungen ist nicht vorgesehen.

Plattformweite Schutzmechanismen nutzen, keine minRPS-spezifischen Rate-Limits definieren. Fehlende gemeinsame Schutzmechanismen sind ein plattformübergreifendes Risiko. Kein fachliches Inaktivitätslimit oder automatische Löschung als Ersatz für Missbrauchsschutz.

## 8.5 Teststrategie

Es gilt die gemeinsame [Teststrategie](../minfactory/10-quality-requirements.md) gemäß MINFACTORY-ADR-022. Getrennte Socket-Vertragstypen mit isolierten Tests anhand konsistenter Fixtures an den Mapper-/Adapter-Grenzen prüfen; der Backend-Vertrag ist maßgeblich. Solche Tests beweisen keine vollständige Transportkompatibilität.

Die produktspezifischen Prüffälle stehen in [Kapitel 10](10-quality-requirements.md).

Migrationen werden gemäß der [Plattform-Teststrategie](../minfactory/08-crosscutting-concepts.md) manuell verifiziert; keine Migrations-Spec-Dateien. Die manuellen Prüfszenarien ergänzen die [fachliche Verifikation](../../business/minrps/04-verification.md).
