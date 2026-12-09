# 4. Lösungsstrategie

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/04-solution-strategy.md).

minRPS folgt der Drei-Schichten-Architektur und Feature-Isolation der Plattform. Services koordinieren Anwendungsfälle; frameworkunabhängige Domain Objects kapseln Spielregeln und Zustandsübergänge; Controller und Gateways sind Transportadapter.

```mermaid
flowchart TD
    UI["Angular UI"] --> FS["Feature-Services / Signals"]
    FS --> R["REST-Repositories"]
    FS --> W["Socket-Repository"]
    R --> HTTP["REST-Controller"]
    W --> GW["Socket-Gateway"]
    HTTP --> AS["Game- und Singleplayer-Service"]
    GW --> MP["Multiplayer-Service"]
    AS --> D["Gemeinsame reine Ergebnisregel"]
    MP --> D
    AS --> DB[("Persistente Metadaten")]
    MP --> RAM[("Flüchtige Matches")]
    MP --> EV["Read-only Observable"]
    EV --> GW
```

| Strategie                          | Begründung                                                                                                                                        |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Serverautorität                    | Einheitliche Ergebnisse, Rollen- und Rundenvalidierung; Frontend besitzt keine fachliche Entscheidungsautorität                                   |
| Hybrid-Kommunikation               | REST für Spielverwaltung und zustandslosen Singleplayer; Socket.IO für aktive Multiplayer-Teilnahme                                               |
| Getrennte Datenlebensdauer         | Dauerhafte Spiellinks ohne Wiederherstellung veralteter Begegnungen                                                                               |
| Empfängerprojektion                | Geheimhaltung an einer zentralen Transportgrenze unabhängig vom auslösenden Ereignis                                                              |
| Synchronisierte Mutation           | Kritische asynchrone Abläufe pro Spiel serialisieren; Existenz, Belegung und aktuelle fachliche Zustände atomar prüfen; keine Ressourcenversionen |
| Explizite Zustände und Identitäten | Alte Commands, Timer und Antworten können sicher verworfen werden                                                                                 |
| Einfacher Client-State             | Root-Services, Signals und computed ViewModels statt zusätzlichem Store                                                                           |
| Kontrollierte Fehlerbehandlung     | ACK mit Join-/Sync-Snapshot, ausdrücklich ausgelöster Klärungs-Sync und manuelle Wiederholung statt impliziter Retries                            |

Die ausführlichen Verträge und Konsequenzen stehen in [Kapitel 3](03-system-scope-and-context.md), [Kapitel 5](05-building-block-view.md), [Kapitel 6](06-runtime-view.md) und [Kapitel 9](09-architecture-decisions.md).
