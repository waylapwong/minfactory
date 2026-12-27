# 7. Verteilungssicht

## Inhaltsverzeichnis

- [7.1 Umgebungen und Topologie](#71-umgebungen-und-topologie)
- [7.2 CI/CD und Release](#72-cicd-und-release)
- [7.3 Konfiguration und sichere Verbindungen](#73-konfiguration-und-sichere-verbindungen)
- [7.4 Betrieb und Wiederherstellung](#74-betrieb-und-wiederherstellung)

## 7.1 Umgebungen und Topologie

Lokale Entwicklung und Produktion mit vollständig getrennten Datenbeständen und Zugangsdaten. Weitere Umgebungen nur bei Bedarf. Eine aktive NestJS-Instanz; Mehrinstanzbetrieb benötigt gesonderte Architekturentscheidung. Angular als statisch gebaute CSR-SPA mit Deep-Link-Unterstützung auf bestehendem Webhosting. MariaDB getrennt vom Backend-Prozess auf bestehender Infrastruktur.

```mermaid
flowchart LR
    subgraph Prod[Produktion]
        U[Browser] -->|HTTPS| F[Webhosting: Angular SPA]
        U <-->|HTTPS / WSS| B[Heroku: eine NestJS-Instanz]
        B -->|TLS| DB[(MariaDB)]
        U <-->|HTTPS| A[Firebase Authentication]
        B <-->|TLS| A
        B -->|TLS| O[Better Stack]
        U -->|HTTPS| O
    end
    G[GitHub Actions] -->|Sicheres Deployment| F
    G --> B
    G --> M[Heroku Release-Phase]
    M --> DB
```

## 7.2 CI/CD und Release

Linting, Vitest-Unit-Tests und Build für beide Pakete müssen erfolgreich sein. Automatisches Deployment nach erfolgreicher CI auf `main`; manuell möglich unter denselben Prüfbedingungen. Ein gemeinsames Frontend- und ein gemeinsames Backend-Artefakt, beide aus demselben geprüften Commit einschließlich Git-Commit-SHA. Parallele, unabhängige Deployment-Pfade. Frontend-Übertragung ausschließlich verschlüsselt mit überprüfter Serveridentität. Backend führt explizite TypeORM-Migrationen in der Heroku-Release-Phase vor Start der neuen Version aus; keine Startup-Migration oder Schema-Synchronisierung.

```mermaid
flowchart TD
    C[Geprüfter Commit] --> CI[Lint, Unit-Tests, Build]
    CI -->|Erfolg| F[Frontend-Artefakt mit SHA]
    CI -->|Erfolg| B[Backend-Artefakt mit SHA]
    F --> W[Webhosting]
    B --> M[Release-Migration]
    M -->|Erfolg| H[Heroku Web-Prozess]
    M -->|Fehler| X[Release abbrechen und Datenbank prüfen]
```

Inkompatible Commit-SHAs werden zentral erkannt und betroffene Serveraktionen gesperrt (siehe [Kapitel 8 – Querschnittliche Konzepte](08-crosscutting-concepts.md)). Fehlerhafte Releases durch korrigierende Releases beheben (Fix Forward), keine regulären Rollbacks. Fehlgeschlagene Migrationen: Release abbrechen, Datenbankzustand prüfen und kontrolliert wiederherstellen oder korrigieren. Kurze kontrollierte Betriebsunterbrechungen zulässig; keine Hochverfügbarkeitsinfrastruktur.

## 7.3 Konfiguration und sichere Verbindungen

Frontend-Konfiguration über Angular-Build-Konfiguration, Backend über Umgebungsvariablen. GitHub Actions und Heroku verwalten Secrets; lokale Secrets nicht versionieren, keine vertraulichen Schlüssel im Frontend. Öffentliche Verbindungen HTTPS/WSS, externe Datenbank- und Dienstverbindungen verschlüsselt mit überprüfter Serveridentität. Versionierte Workflows und Anwendungskonfiguration sowie native Anbieterwerkzeuge verwenden; kein zusätzliches IaC-Framework ohne Bedarf.

## 7.4 Betrieb und Wiederherstellung

Automatisierte regelmäßige Backups mit definierter Aufbewahrung und überprüfbarer Wiederherstellbarkeit. Intervalle und Fristen erst nach fachlicher Datenschutzabstimmung und Prüfung der Hosting-Möglichkeiten festlegen. Bereits wirksame Accountlöschungen müssen bei Wiederherstellung erhalten bleiben. Persistente Daten bleiben bei Prozessneustart erhalten; sämtliche flüchtigen Zustände werden verworfen und nicht aus persistenten Daten rekonstruiert. Der öffentliche `GET /health` bestätigt mit HTTP 200 die Erreichbarkeit des Backends, ohne vertrauliche Details offenzulegen oder die Datenbank zu prüfen. Separate Prüfungen kritischer Infrastruktur bei Bedarf. Better Stack übernimmt Überwachung und Alarmierung. Tatsächliche produktive Parameter sind keine Annahmen der Zielarchitektur.
