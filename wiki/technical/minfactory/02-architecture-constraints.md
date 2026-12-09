# 2. Randbedingungen

## Inhaltsverzeichnis

- [2.1 Technische Randbedingungen](#21-technische-randbedingungen)
- [2.2 Organisatorische Randbedingungen](#22-organisatorische-randbedingungen)

## 2.1 Technische Randbedingungen

| Bereich        | Verbindliche Grundlage                                                                  |
| -------------- | --------------------------------------------------------------------------------------- |
| Repository     | Monorepo mit `client/` und `server/`                                                    |
| Frontend       | Angular, Standalone Components, TypeScript, HTML und CSS                                |
| Backend        | NestJS, TypeScript, native ESM                                                          |
| Runtime        | Jeweils vom verwendeten Framework unterstützte Node.js-Version gemäß Paketkonfiguration |
| Styling        | Tailwind CSS; SCSS schrittweise ablösen                                                 |
| Datenbank      | Gemeinsame MariaDB mit TypeORM                                                          |
| Authentication | Firebase Authentication                                                                 |
| Kommunikation  | REST; Socket.IO bei fachlichem Echtzeitbedarf                                           |
| REST-Vertrag   | Backendseitiges Swagger/OpenAPI, daraus generierter Angular-Client                      |
| Tests          | Vitest und offizielle Framework-Testwerkzeuge                                           |
| Toolchain      | npm, GitHub, GitHub Actions, native Framework-Build-Werkzeuge                           |
| Hosting        | Bestehendes statisches Frontend-Webhosting und Heroku für das Backend                   |

Konkrete Dependency- und Runtime-Versionen stehen in [client/package.json](../../../client/package.json) und [server/package.json](../../../server/package.json). Backend-Imports verwenden die ESM-kompatiblen `.js`-Endungen; TypeORM-Relationen berücksichtigen die `Relation<T>`-Konvention.

## 2.2 Organisatorische Randbedingungen

Ein Entwickler betreibt und entwickelt die Plattform mit KI-Unterstützung. Unnötige teambezogene Prozesse, zusätzliche Abstraktionen und vorsorgliche Infrastruktur werden vermieden. Native Framework-Funktionen haben Vorrang; zusätzliche Dependencies benötigen konkreten Mehrwert. Unterstützte stabile Versionen werden regelmäßig aktualisiert; Vorabversionen benötigen eine Begründung. Die [Repository-Konventionen](../../../AGENTS.md) regeln die Entwicklung und Dokumentation.
