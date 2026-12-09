# 5. Bausteinsicht

## Inhaltsverzeichnis

- [5.1 Level 1 – Gesamtsystem](#51-level-1--gesamtsystem)
- [5.2 Level 2 – Interne Zerlegung](#52-level-2--interne-zerlegung)
  - [5.2.1 Frontend](#521-frontend)
  - [5.2.2 Backend](#522-backend)
  - [5.2.3 Anwendungsdatenbank](#523-anwendungsdatenbank)
- [5.3 Level 3 – Generischer Feature-Aufbau](#53-level-3--generischer-feature-aufbau)
  - [5.3.1 Verzeichnisstruktur](#531-verzeichnisstruktur)
  - [5.3.2 Presentation Layer](#532-presentation-layer)
  - [5.3.3 Application Layer](#533-application-layer)
  - [5.3.4 Data Layer](#534-data-layer)
  - [5.3.5 Modelle und Mapping](#535-modelle-und-mapping)
- [5.4 Integrationspunkte](#54-integrationspunkte)

## 5.1 Level 1 – Gesamtsystem

```mermaid
flowchart LR
    subgraph MF[minFactory]
        F[Frontend: Angular] <-->|REST / Socket.IO| B[Backend: NestJS]
        B -->|TypeORM| D[(Anwendungsdatenbank: MariaDB)]
    end
```

| Baustein            | Zweck und Verantwortung                                                            | Schnittstellen und Abhängigkeiten                                                                |
| ------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Frontend            | Gemeinsame Webanwendung, Navigation, Darstellung und clientseitige Anwendungsfälle | Browser, REST/OpenAPI, Socket.IO, Firebase Authentication                                        |
| Backend             | Autoritative fachliche Regeln, Zugriffsschutz, Anwendungsfälle und Datenzugriffe   | REST und Socket.IO nach außen; TypeORM, Firebase und Observability nach außen bzw. zur Datenbank |
| Anwendungsdatenbank | Dauerhafte fachliche Daten, Integritätsbedingungen und Transaktionen               | Ausschließlich Backend-Zugriff über Persistenzschicht; explizite Migrationen                     |

Externe Systeme bleiben außerhalb der Systemgrenze. Ihre Schnittstellen sind in [Kapitel 3](03-system-scope-and-context.md) beschrieben.

## 5.2 Level 2 – Interne Zerlegung

### 5.2.1 Frontend

```mermaid
flowchart TB
    A[App-Root und Routing] --> C[Core]
    A --> P[minFactory Feature]
    A --> M[minApp Features]
    P --> C
    M --> C
    P --> S[Shared]
    M --> S
    P -->|Gemeinsame Plattformfunktionen| I[Plattformintegration]
    M -->|Benötigte Plattformfunktionen| I
```

Die Plattformintegration bezeichnet die abgestimmten gemeinsamen Funktionen und Verträge, keinen zusätzlichen technischen Layer oder neuen Integrationsservice.

| Baustein             | Verantwortung                                                                                            | Wesentliche Schnittstellen / Abhängigkeiten                                             |
| -------------------- | -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| App-Root und Routing | Anwendungsrahmen, globale Navigation, lazy Feature-Einstieg                                              | Angular Router, Core-Guards, Feature-Routen                                             |
| Core                 | Authentication, Autorisierungshilfen, Kontext, Routing, API-Client, Tracing und technische Infrastruktur | Angular/Firebase, generierter API-Client, gemeinsame technische Dienste                 |
| Shared               | Wiederverwendbare fachlich neutrale UI-Bausteine, Typen und Hilfsmittel                                  | Inputs/Outputs und native Angular-Mechanismen; keine minApp-Geschäftslogik              |
| minFactory Feature   | Startseite, Katalog, Account- und Profilfunktionen                                                       | Gemeinsame Services, Repositories, Plattform-API                                        |
| minApp Features      | Jeweils eigene fachliche Pages, Services, Domain Models und Datenzugriffe                                | Feature-Routen, gemeinsame Plattformfunktionen, Core/Shared und eigene Backend-Verträge |

### 5.2.2 Backend

```mermaid
flowchart TB
    A[AppModule] --> C[Core]
    A --> F[FeaturesModule]
    F --> P[minFactory Feature]
    F --> M[minApp Features]
    P --> C
    M --> C
    P --> S[Shared]
    M --> S
    P --> D[(Plattformtabellen)]
    M --> E[(Featuretabellen)]
```

| Baustein                     | Verantwortung                                                                           | Wesentliche Schnittstellen / Abhängigkeiten                                                                            |
| ---------------------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| AppModule und FeaturesModule | Bootstrap und Registrierung der gemeinsamen Infrastruktur und Featuremodule             | Native NestJS-Modulmechanismen                                                                                         |
| Core                         | Authentication, Authorization, Konfiguration, Datenbankanbindung, Logging und Tracing   | Firebase Admin, TypeORM, zentrale Guards und technische Dienste                                                        |
| Shared                       | Fachlich neutrale wiederverwendbare Bausteine, beispielsweise gemeinsame API-Decorators | Native NestJS-Mechanismen und gemeinsame Transportkonventionen                                                         |
| minFactory Feature           | Accountidentität, Profil, minApp-Registrierung und koordinierter Accountlebenszyklus    | Eigene REST-Verträge, Plattformtabellen, gemeinsame technische Dienste und erforderliche Löschoperationen der Features |
| minApp Features              | Autoritative fachliche Anwendungsfälle und eigene Datenverantwortung                    | Feature-Controller/Gateways, Services, Repositories, gemeinsame Zugriffs- und Plattformverträge                        |

### 5.2.3 Anwendungsdatenbank

Die gemeinsame MariaDB enthält logisch zugeordnete Plattform- und Featuretabellen. Die Plattform verantwortet Accountdaten, jede minApp ihre fachlichen Daten. Fremdschlüssel auf Plattformressourcen sind bei fachlichem Bedarf erlaubt; direkte fachliche Abhängigkeiten zwischen minApps benötigen eine abgestimmte Ausnahme. Die Tabellenzuordnung ist keine Verpflichtung zu separaten Datenbankschemata. Physische Modelle einzelner minApps gehören in deren Dokumentation; gemeinsame Persistenzregeln stehen in [Kapitel 8](08-crosscutting-concepts.md).

## 5.3 Level 3 – Generischer Feature-Aufbau

Das Diagramm zeigt die generische interne Zerlegung der Feature-Bausteine aus Level 2 auf beiden Seiten, nicht zusätzliche eigenständige Anwendungen oder Deployment-Einheiten.

```mermaid
flowchart TB
    subgraph Client[Frontend]
        CP[Presentation: Pages und Components] --> CA[Application: Services und Domain Models]
        CA --> CD[Data: Repositories und API Client]
    end
    subgraph Server[Backend]
        SP[Presentation: Controllers und Gateways] --> SA[Application: Services und Domain Models]
        SA --> SD[Data: Repositories und TypeORM]
    end
    CD <-->|REST / Socket.IO| SP
    SD --> DB[(MariaDB)]
```

Die Pfeile zeigen Aufrufrichtungen. Presentation greift nicht direkt auf Repositories zu. Domain Models gehören fachlich zum Application Layer, bleiben aber unabhängig von Frameworks, Transport, Persistenz und technischen Service-Implementierungen.

### 5.3.1 Verzeichnisstruktur

| Bereich                | Verantwortung                                                   |
| ---------------------- | --------------------------------------------------------------- |
| `core/`                | Zentrale Infrastruktur und plattformweite technische Dienste    |
| `shared/`              | Wiederverwendbare Bausteine ohne featurebezogene Geschäftslogik |
| `features/minfactory/` | Fachliche Plattformfunktionen (Account, Profil, Katalog)        |
| `features/<minapp>/`   | Eigenständige fachliche minApp                                  |

Die bestehende Verzeichnisstruktur nach Bausteintypen bleibt erhalten: Frontend `pages/`, `components/`, `services/`, `repositories/`, `models/`, `mapper/`; Backend `controllers/`, `gateways/`, `services/`, `repositories/`, `models/`, `mapper/`. `mocks/` enthält wiederverwendbare Test-Doubles; Unit-Tests liegen als benachbarte `*.spec.ts`-Dateien. Nur benötigte Verzeichnisse und Modelltypen anlegen.

### 5.3.2 Presentation Layer

Pages koordinieren Seitenlayout, Benutzerinteraktionen, untergeordnete Components und Service-Aufrufe; keine Geschäftslogik. Untergeordnete Components sind Presentational Components mit Inputs und Outputs. Rein temporärer technischer UI-Zustand ist erlaubt; fachlicher Zustand und API-Zugriffe nicht. Controller und Gateways nehmen Requests und Commands entgegen, validieren strukturell, wenden Zugriffsschutz an, rufen Services auf und geben transportgerechte Ergebnisse aus.

### 5.3.3 Application Layer

Services orchestrieren Anwendungsfälle, koordinieren Domain Models und Repositories, bestimmen Transaktionsgrenzen und verwalten Anwendungs- und Ablaufzustand (Loading, Fehler, laufende Operationen und Timer). Frontend-Services halten Signals und leiten ViewModels ab. Domain Models kapseln fachliche Invarianten und Zustandsübergänge; Aggregate Roots und Value Objects bei Bedarf. Frontend-Domain-Models modellieren nur clientseitig benötigte fachliche Daten und Verhalten, ohne serverseitige Regeln unnötig zu duplizieren.

### 5.3.4 Data Layer

Repositories kapseln externe Datenquellen (Frontend: REST und Socket.IO; Backend: Datenbank und externe Datensysteme) sowie eigenständige In-Memory-Datenspeicher. Lokale Datenbestände besitzen synchrone Getter und Setter, keine reaktive Zustandsführung; externe Zugriffe sind asynchron. Keine Geschäftslogik oder Anwendungsorchestrierung in Repositories. Keine eigenen Repository- oder Service-Interfaces; konkrete Klassen und native Angular-/NestJS-DI verwenden.

### 5.3.5 Modelle und Mapping

Domain Models, DTOs, TypeORM-Entities, ViewModels und Socket-Payloads nach Verantwortung trennen. DtoMapper konvertiert DTO → Domain, DomainMapper Domain → DTO/Entity, EntityMapper Entity → Domain. Weitere Mapper werden nach Quellmodell und Verantwortung zugeordnet; triviale Durchreichungen nicht abstrahieren. Keine allumfassenden Mapper oder automatische Mapping-Bibliothek. Ohne Persistenz-Entities keinen künstlichen Entity-Layer im Frontend anlegen.

## 5.4 Integrationspunkte

Eigene lazy geladene Angular-Feature-Routen, Standalone Components, bei Bedarf Feature-Root und Router-Outlet. Ein NestJS-Featuremodul pro minApp, eingebunden über FeaturesModule; zusätzliche Submodule nur bei Bedarf. Gemeinsame MariaDB mit featurebezogenen Tabellen; Fremdschlüssel auf Plattformressourcen wie Benutzer bei fachlicher Notwendigkeit zulässig. Keine direkten Abhängigkeiten zwischen minApps ohne abgestimmte Ausnahme. Kein allgemeines gemeinsames TypeScript-Package: REST-Verträge über OpenAPI, weitere Verträge bedarfsgerecht. Gemeinsame minDesign-Komponenten liegen in `client/src/app/shared/components/` und verwenden `min-` als Selektorpräfix.
