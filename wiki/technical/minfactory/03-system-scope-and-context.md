# 3. Kontextabgrenzung

## Inhaltsverzeichnis

- [3.1 Systemgrenze](#31-systemgrenze)
- [3.2 Fachlicher Kontext](#32-fachlicher-kontext)
- [3.3 Technischer Kontext](#33-technischer-kontext)
- [3.4 Abgrenzung der minApps](#34-abgrenzung-der-minapps)

## 3.1 Systemgrenze

minFactory umfasst Angular-Frontend, NestJS-Backend, Anwendungsdatenbank und integrierte minApps. Regulärer Zugang erfolgt ausschließlich über responsive Webbrowser. REST und Socket.IO sind Schnittstellen für das eigene Frontend, keine offiziell unterstützte Drittanbieter-API. Anwendungsdaten sind ausschließlich über das Backend zugänglich; direkter Firebase-Zugriff des Frontends bleibt auf Authentication begrenzt.

## 3.2 Fachlicher Kontext

minFactory wird als Blackbox betrachtet. Interne Bausteine und Übertragungsprotokolle sind hier ausgeblendet.

```mermaid
flowchart LR
    U[Endanwender] <-->|Nutzung, Eingaben und Ergebnisse| MF[minFactory]
    D[Entwickler / Betreiber] <-->|Konfiguration, Releases und Betriebsinformationen| MF
    MF <-->|Identität und Accountfunktionen| A[Firebase Authentication]
    MF -->|Betriebs- und Fehlerinformationen| O[Better Stack]
    O -->|Erreichbarkeitsprüfung| MF
    O -->|Störungsmeldungen| D
```

| Beteiligter             | Eingaben an minFactory                                                         | Ausgaben von minFactory                                               |
| ----------------------- | ------------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| Endanwender             | Navigation, Accountaktionen, fachliche Eingaben und Aktionen                   | App-Katalog, Profile, minApp-Ansichten, Ergebnisse und Fehlerhinweise |
| Entwickler / Betreiber  | Releases, Konfiguration und administrative Maßnahmen über bestehende Werkzeuge | Betriebsinformationen, Fehler und technische Zustände                 |
| Firebase Authentication | Identitätsnachweise, Bestätigungs- und Sitzungsinformationen                   | Authentifizierungs- und Accountverwaltungsanforderungen               |
| Better Stack            | Erreichbarkeitsprüfungen                                                       | Sichere Telemetrie und technische Fehlerinformationen                 |

GitHub und Hosting-Dienste sind technische Entwicklungs- und Betriebsinfrastruktur; ihre Beziehungen zeigt der technische Kontext.

## 3.3 Technischer Kontext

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

| Externes System         | Verantwortung                                                                                |
| ----------------------- | -------------------------------------------------------------------------------------------- |
| Firebase Authentication | Anmeldedaten, Authentifizierung, Sitzungen, E-Mail-Bestätigung und Passwortwiederherstellung |
| Better Stack            | Logging, Monitoring, Error Tracking und Healthchecks                                         |
| GitHub                  | Versionsverwaltung und CI/CD                                                                 |
| Webhosting und Heroku   | Bereitstellung und Betrieb                                                                   |

Fachliche Benutzerprofile und Berechtigungen liegen bei minFactory. Account-E-Mails nutzen Firebase, soweit fachlich ausreichend. Weitere externe Dienste benötigen fachliche Notwendigkeit und abgestimmte, featurebezogen gekapselte Integration.

## 3.4 Abgrenzung der minApps

Keine direkten fachlichen Abhängigkeiten zwischen minApps; gemeinsame Funktionen werden über die Plattform bereitgestellt. Ausnahmen benötigen Abstimmung. Technische Administration erfolgt über bestehende Entwickler-, GitHub-, Hosting-, Firebase- und Datenbankwerkzeuge; keine separate Administrationsanwendung.
