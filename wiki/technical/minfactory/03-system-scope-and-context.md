# 3. Kontextabgrenzung

## Inhaltsverzeichnis

- [3.1 Systemgrenze](#31-systemgrenze)
- [3.2 Fachlicher und technischer Kontext](#32-fachlicher-und-technischer-kontext)
- [3.3 Abgrenzung der minApps](#33-abgrenzung-der-minapps)

## 3.1 Systemgrenze

minFactory umfasst Angular-Frontend, NestJS-Backend, Anwendungsdatenbank und integrierte minApps. Regulärer Zugang erfolgt ausschließlich über responsive Webbrowser. REST und Socket.IO sind Schnittstellen für das eigene Frontend, keine offiziell unterstützte Drittanbieter-API. Anwendungsdaten sind ausschließlich über das Backend zugänglich; direkter Firebase-Zugriff des Frontends bleibt auf Authentication begrenzt.

## 3.2 Fachlicher und technischer Kontext

```mermaid
flowchart LR
    U[Endanwender] -->|Browser| F
    D[Entwickler / Betreiber] --> G[GitHub / CI/CD]
    subgraph MF[minFactory]
        F[Angular SPA] <-->|REST / Socket.IO| B[NestJS]
        B --> DB[(MariaDB)]
    end
    F <-->|Authentication| A[Firebase Authentication]
    B <-->|Identitätsprüfung und Accountverwaltung| A
    F --> O[Better Stack]
    B --> O
    G --> F
    G --> B
    D --> H[Hosting- und Dienstverwaltung]
    H -. Betrieb .-> MF
```

| Externes System | Verantwortung |
| --- | --- |
| Firebase Authentication | Anmeldedaten, Authentifizierung, Sitzungen, E-Mail-Bestätigung und Passwortwiederherstellung |
| Better Stack | Logging, Monitoring, Error Tracking und Healthchecks |
| GitHub | Versionsverwaltung und CI/CD |
| Webhosting und Heroku | Bereitstellung und Betrieb |

Fachliche Benutzerprofile und Berechtigungen liegen bei minFactory. Account-E-Mails nutzen Firebase, soweit fachlich ausreichend. Weitere externe Dienste benötigen fachliche Notwendigkeit und abgestimmte, featurebezogen gekapselte Integration.

## 3.3 Abgrenzung der minApps

Keine direkten fachlichen Abhängigkeiten zwischen minApps; gemeinsame Funktionen werden über die Plattform bereitgestellt. Ausnahmen benötigen Abstimmung. Technische Administration erfolgt über bestehende Entwickler-, GitHub-, Hosting-, Firebase- und Datenbankwerkzeuge; keine separate Administrationsanwendung.
