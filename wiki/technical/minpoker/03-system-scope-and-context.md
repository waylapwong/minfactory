# 3. Kontextabgrenzung

## Inhaltsverzeichnis

- [3.1 Fachlicher Kontext](#31-fachlicher-kontext)
- [3.2 Technischer Kontext (Soll)](#32-technischer-kontext-soll)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/03-system-scope-and-context.md).

## 3.1 Fachlicher Kontext

minPoker ist ein Feature von minFactory. Es besitzt Partien, Teilnehmer, Turnierzustände und Summaries; minFactory besitzt Benutzerkonten und deren Lebenszyklus. Ein Account darf mehrere Partien verwalten, während seine eigentliche Teilnahme exklusiv bleibt. Gäste benötigen kein registriertes minFactory-Konto.

## 3.2 Technischer Kontext (Soll)

```mermaid
flowchart LR
  User[Registrierte Benutzer / Gäste] --> Browser[Angular minPoker]
  Browser -->|REST HTTPS| API[NestJS REST Controller]
  Browser <-->|Socket.IO über TLS| WS[NestJS Gateway]
  API --> App[minPoker Application Services]
  WS --> App
  App --> Domain[Turnierdomain]
  App --> Repo[TypeORM Repository]
  Repo --> DB[(Bestehende relationale DB)]
  API --> Auth[minFactory / Firebase]
  WS --> Auth
```

| Schnittstelle       | Daten und Verantwortung                                                                                                                                                                 |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Browser → REST      | Öffentliche Übersicht, lesbare Summary, Erstellung, eigene Übersicht, bestätigte Löschung; REST-DTOs ohne private Karten                                                                |
| Browser ↔ Socket.IO | Identitätsbindung, Join mit Teilnehmername, Seat ohne erneute Namenswahl, zustandsgeprüfte Commands ohne Ressourcenversion, Ergebnisse, Zustandssnapshots und manuelle Wiederverbindung |
| minFactory/Firebase | Registrierte Identität und Rollen; keine Pokerzustände                                                                                                                                  |
| Gastidentität       | Serverseitig verifizierbarer pseudonymer Nachweis nur für aktuelle Browsersitzung, kein Account-Merge; siehe Kapitel 8/9                                                                |
| Datenbank           | Dauerhafte Metadaten, Turnierzustand, Identitätszuordnung, Summary; kein öffentlicher Handverlauf                                                                                       |
| minDesign           | Präsentationsregeln und gemeinsame Komponenten, keine Pokerentscheidungen                                                                                                               |

Die physische Verteilung steht in [Kapitel 7](07-deployment-view.md). Schnittstellennamen im Soll sind konzeptionell, nicht veröffentlichte API-Verträge. Der Partielink identifiziert die Partie, ist jedoch kein Berechtigungsnachweis.
