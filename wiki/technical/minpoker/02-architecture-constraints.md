# 2. Randbedingungen

## Technische und organisatorische Randbedingungen

- Bestehendes Angular-/NestJS-Monorepo, TypeORM und relationale Datenbank; keine zweite Datenbank, kein zusätzlicher Broker und kein eigener Microservice ohne nachgewiesenen Bedarf.
- Die Regeln aus [AGENTS.md](../../../AGENTS.md), das bestätigte Projektwissen aus [AGENTS_MEMORY.md](../../../AGENTS_MEMORY.md) und die [Dokumentationskonventionen](../../documentation-conventions.md) gelten.
- Clean Architecture, Feature-Isolation, bestehende Mapper-Richtungen und Dependency Injection werden fortgeführt. Domain Objects bleiben frei von Framework-, Transport- und Persistenzabhängigkeiten.
- REST-Modelle werden über den bestehenden Swagger/OpenAPI-Prozess generiert; generierte Client-Dateien dürfen nicht manuell angepasst werden.
- Socket.IO bleibt der Multiplayer-Transport. Authentifizierung und ressourcenbezogene Autorisierung erfolgen serverseitig; die bestehenden [Plattformkonzepte](../minfactory/08-crosscutting-concepts.md) sind zu berücksichtigen.
- Gestaltung, Barrierefreiheit und gemeinsame Komponenten folgen [minDesign](../../design/README.md). Die Browseransicht ist nicht die Quelle fachlicher Wahrheiten.
- Bestehende Datenbankmigrationen bleiben unverändert; Änderungen erfolgen in neuen Migrationen. Datenverlust durch Altpartienmigration bedarf einer ausdrücklichen Entscheidung.
- Keine Echtgeld- oder Zahlungsintegration; sämtliche Chipwerte sind ganzzahlig und nur einem Turnier zugeordnet.

## Abgrenzung des Auftrags

#312 erstellt Dokumentation, keine Implementierung. Die in Kapitel 9 vorgeschlagenen Entscheidungen gelten als Review-Entwurf. Fehlende fachliche Präzisierungen bleiben in Kapitel 11 offen. Es werden weder neue Release-Zusagen noch verbindliche Kapazitäts-/Latenz-SLAs erfunden.
