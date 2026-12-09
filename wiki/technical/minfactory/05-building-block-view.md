# 5. Bausteinsicht

## Inhaltsverzeichnis

- [5.1 Gesamtstruktur](#51-gesamtstruktur)
- [5.2 Feature-Struktur](#52-feature-struktur)
- [5.3 Presentation Layer](#53-presentation-layer)
- [5.4 Application Layer](#54-application-layer)
- [5.5 Data Layer](#55-data-layer)
- [5.6 Modelle und Mapping](#56-modelle-und-mapping)
- [5.7 Integrationspunkte](#57-integrationspunkte)

## 5.1 Gesamtstruktur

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

## 5.2 Feature-Struktur

| Bereich | Verantwortung |
| --- | --- |
| `core/` | Zentrale Infrastruktur und plattformweite technische Dienste |
| `shared/` | Wiederverwendbare Bausteine ohne featurebezogene Geschäftslogik |
| `features/minfactory/` | Fachliche Plattformfunktionen (Account, Profil, Katalog) |
| `features/<minapp>/` | Eigenständige fachliche minApp |

Die bestehende Verzeichnisstruktur nach Bausteintypen bleibt erhalten: Frontend `pages/`, `components/`, `services/`, `repositories/`, `models/`, `mapper/`; Backend `controllers/`, `gateways/`, `services/`, `repositories/`, `models/`, `mapper/`. `mocks/` enthält wiederverwendbare Test-Doubles; Unit-Tests liegen als benachbarte `*.spec.ts`-Dateien. Nur benötigte Verzeichnisse und Modelltypen anlegen.

## 5.3 Presentation Layer

Pages koordinieren Seitenlayout, Benutzerinteraktionen, untergeordnete Components und Service-Aufrufe; keine Geschäftslogik. Untergeordnete Components sind Presentational Components mit Inputs und Outputs. Rein temporärer technischer UI-Zustand ist erlaubt; fachlicher Zustand und API-Zugriffe nicht. Controller und Gateways nehmen Requests und Commands entgegen, validieren strukturell, wenden Zugriffsschutz an, rufen Services auf und geben transportgerechte Ergebnisse aus.

## 5.4 Application Layer

Services orchestrieren Anwendungsfälle, koordinieren Domain Models und Repositories, bestimmen Transaktionsgrenzen und verwalten Anwendungs- und Ablaufzustand (Loading, Fehler, laufende Operationen und Timer). Frontend-Services halten Signals und leiten ViewModels ab. Domain Models kapseln fachliche Invarianten und Zustandsübergänge; Aggregate Roots und Value Objects bei Bedarf. Frontend-Domain-Models modellieren nur clientseitig benötigte fachliche Daten und Verhalten, ohne serverseitige Regeln unnötig zu duplizieren.

## 5.5 Data Layer

Repositories kapseln externe Datenquellen (Frontend: REST und Socket.IO; Backend: Datenbank und externe Datensysteme) sowie eigenständige In-Memory-Datenspeicher. Lokale Datenbestände besitzen synchrone Getter und Setter, keine reaktive Zustandsführung; externe Zugriffe sind asynchron. Keine Geschäftslogik oder Anwendungsorchestrierung in Repositories. Keine eigenen Repository- oder Service-Interfaces; konkrete Klassen und native Angular-/NestJS-DI verwenden.

## 5.6 Modelle und Mapping

Domain Models, DTOs, TypeORM-Entities, ViewModels und Socket-Payloads nach Verantwortung trennen. DtoMapper konvertiert DTO → Domain, DomainMapper Domain → DTO/Entity, EntityMapper Entity → Domain. Weitere Mapper werden nach Quellmodell und Verantwortung zugeordnet; triviale Durchreichungen nicht abstrahieren. Keine allumfassenden Mapper oder automatische Mapping-Bibliothek. Ohne Persistenz-Entities keinen künstlichen Entity-Layer im Frontend anlegen.

## 5.7 Integrationspunkte

Eigene lazy geladene Angular-Feature-Routen, Standalone Components, bei Bedarf Feature-Root und Router-Outlet. Ein NestJS-Featuremodul pro minApp, eingebunden über FeaturesModule; zusätzliche Submodule nur bei Bedarf. Gemeinsame MariaDB mit featurebezogenen Tabellen; Fremdschlüssel auf Plattformressourcen wie Benutzer bei fachlicher Notwendigkeit zulässig. Keine direkten Abhängigkeiten zwischen minApps ohne abgestimmte Ausnahme. Kein allgemeines gemeinsames TypeScript-Package: REST-Verträge über OpenAPI, weitere Verträge bedarfsgerecht. Gemeinsame minDesign-Komponenten liegen in `client/src/app/shared/components/` und verwenden `min-` als Selektorpräfix.
