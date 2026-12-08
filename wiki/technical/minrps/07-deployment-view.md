# 7. Verteilungssicht

Die Anwendung nutzt die gemeinsame minFactory-Infrastruktur. Das produktspezifische Zielbild konkretisiert die [Verteilungssicht der Plattform](../minfactory/07-deployment-view.md).

```mermaid
flowchart TD
    CI["GitHub Actions CI/CD"] --> FTP["Frontend-Hosting / FTP-Deployment"]
    CI --> Release["Heroku Release: TypeORM-Migrationen"]
    Release --> Server["Heroku: eine aktive NestJS-Instanz"]
    User["Browser-Tab"] -->|"HTTPS: Angular SPA"| FTP
    User <-->|"HTTPS REST / Socket.IO TLS"| Server
    Server --> DB[("MariaDB: dauerhafte Metadaten")]
    subgraph Process["Backend-Prozess"]
        Server --> RAM[("Match-Map, Socket-Kontext, Rooms")]
        Server --> Timers["Runden-Timer"]
    end
```

Der [CD-Workflow](../../../.github/workflows/cd.yml) baut und verteilt Frontend und Backend separat. Die Heroku-Release-Phase führt migration:run:dist aus; Anwendung startet ohne Schema-Synchronisierung und ohne automatische Migrationen. Datenbankkonfiguration stammt aus der Umgebung. Die Single-Instance-Bedingung muss im Betrieb eingehalten werden; mehrere gleichzeitig aktive Web-Prozesse würden die lokalen Sperren, Rooms, Teilnehmerzustände und Timer voneinander trennen. Keine Redis-/Adapter- oder Load-Balancing-Lösung für verteilten Match-Zustand vorgesehen.

Neustart bzw. Deployment beendet laufende Verbindungen und Begegnungen; die persistenten Spielmetadaten bleiben erhalten. Nach erfolgreicher Bereitstellung können Nutzer manuell neu beitreten. Keine Wiederherstellung von Plätzen oder Historie. Die tatsächliche Produktionskonfiguration ist nicht anhand des Workflows belegbar (Kapitel 11).
