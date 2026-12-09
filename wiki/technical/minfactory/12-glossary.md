# 12. Glossar

Technische Begriffe im Kontext von minFactory. Fachliche Begriffe stehen in der [Plattform-SRS](../../business/minfactory/05-appendices.md) und den jeweiligen minApp-SRS; englische Entsprechungen im Quellcode konsistent verwenden. MinApp-Glossare ergänzen nur kontextspezifische Begriffe und verweisen auf gemeinsame Definitionen. Mehrdeutige Begriffe werden auf ihren Kontext begrenzt; bevorzugte Bezeichnungen und gebräuchliche Abkürzungen zusammenführen. Glossar gemeinsam mit betroffener Dokumentation bei Begriffsänderungen aktualisieren.

| Begriff                            | Bedeutung                                                                                                                               |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| ACK (Acknowledgement)              | Native Socket.IO-Rückmeldung über den bestätigten Ausgang eines Commands; Zustandsupdates sind getrennt.                                |
| ADR (Architecture Decision Record) | Stabil identifizierter Eintrag mit Kontext, Entscheidung, Begründung und Konsequenzen; siehe [Kapitel 9](09-architecture-decisions.md). |
| Aggregate                          | Fachliche Konsistenzgrenze zusammengehöriger Domain Objects.                                                                            |
| Aggregate Root                     | Domain Object, das den Zugriff auf ein Aggregat und dessen Invarianten kontrolliert.                                                    |
| Application Layer                  | Schicht zur Orchestrierung von Anwendungsfällen und fachlichen Zustandsänderungen.                                                      |
| Application State                  | Vom Service verwalteter Anwendungszustand, einschließlich fachlicher Daten und Ablaufzustand.                                           |
| Authentication                     | Prüfung einer Identität; minFactory nutzt Firebase Authentication.                                                                      |
| Authorization                      | Entscheidung über erlaubte Aktionen anhand wirksamer Rollen und fachlicher Berechtigungen.                                              |
| Bounded Context                    | Abgegrenzter fachlicher Bereich mit eigenem Domänenmodell und eindeutiger Sprache.                                                      |
| Build Artifact                     | Aus einem geprüften Commit erzeugtes deploybares Frontend- oder Backend-Artefakt.                                                       |
| CI/CD                              | Continuous Integration und Continuous Deployment; automatisierte Prüfungen und Bereitstellung.                                          |
| Command                            | Anforderung einer fachlichen Aktion, insbesondere über Socket.IO; kein Nachweis einer erfolgten Zustandsänderung.                       |
| Commit SHA                         | Eindeutiger Git-Commit-Bezeichner, in minFactory technische Kompatibilitätsversion.                                                     |
| Component                          | UI-Baustein für Darstellung und lokale technische Interaktion; untergeordnete Components verwenden Inputs und Outputs.                  |
| Controller                         | Backend-Transportadapter für REST.                                                                                                      |
| Core                               | Gemeinsame technische Infrastruktur und plattformweite technische Dienste.                                                              |
| Correlation ID                     | Eindeutiger Bezeichner zur Korrelation einer technischen Verarbeitung, insbesondere eines Socket-Commands.                              |
| Data Layer                         | Schicht zur Kapselung von Datenquellen und eigenständigen Datenspeichern.                                                               |
| DDD (Domain-Driven Design)         | Strategische und taktische Modellierung fachlicher Domänen und Regeln.                                                                  |
| Domain Model                       | Frameworkunabhängiges Modell fachlicher Daten, Regeln und Verhalten.                                                                    |
| DTO (Data Transfer Object)         | Transportmodell für einen expliziten Datenvertrag.                                                                                      |
| Entity                             | Im DDD fachliches Objekt mit eigener Identität; im TypeORM-Kontext persistierbares Datenbankmodell.                                     |
| Event                              | Mitteilung über einen Vorgang oder eine Zustandsinformation; im Socket-Kontext eine übermittelte Nachricht.                             |
| Feature                            | Fachlich abgegrenzter Funktionsbereich mit eigenen Bausteinen.                                                                          |
| Fix Forward                        | Korrektur eines fehlerhaften Releases durch ein nachfolgendes Release statt regulärem Rollback.                                         |
| Gateway                            | Backend-Transportadapter für Socket.IO.                                                                                                 |
| Guard                              | Baustein zur Prüfung von Zugriffsvoraussetzungen oder Navigationsbedingungen.                                                           |
| Healthcheck                        | Technische Erreichbarkeits- oder bei Bedarf Infrastrukturprüfung ohne Offenlegung vertraulicher Details.                                |
| Idempotency                        | Wiederholung einer Operation erzeugt keine zusätzlichen unbeabsichtigten fachlichen Effekte.                                            |
| In-Memory Repository               | Eigenständiger flüchtiger Datenspeicher mit synchronen Zugriffsmethoden.                                                                |
| Invariant                          | Fachliche Bedingung, die an maßgeblichen Konsistenzgrenzen eingehalten werden muss.                                                     |
| Mapper                             | Baustein zur Konvertierung zwischen getrennten Modelltypen nach Quellmodell und Verantwortung.                                          |
| Migration                          | Versionierte, explizite Änderung des Datenbankschemas oder vorhandener Daten.                                                           |
| Mock                               | Test-Double zur kontrollierten Nachbildung einer Abhängigkeit.                                                                          |
| Modular Monolith                   | Gemeinsame Anwendung mit logisch getrennten Featuremodulen statt unabhängiger Dienste.                                                  |
| Observability                      | Nachvollziehbarkeit des Betriebs und technischer Fehler durch Logs, Metriken und Korrelation.                                           |
| OpenAPI                            | Maschinenlesbarer REST-Vertrag, aus dem NestJS-Backend erzeugt; Grundlage des Angular-Clients.                                          |
| Page                               | Angular-Seitenbaustein zur Layout- und Interaktionskoordination und Nutzung von Services.                                               |
| Persistent State                   | Fachlich dauerhaft gespeicherter Zustand, der gemäß Aufbewahrungsregeln Prozessneustarts übersteht.                                     |
| Policy                             | Baustein zur rollen- oder ressourcenbezogenen Autorisierungsentscheidung.                                                               |
| Presentation Layer                 | Schicht für UI bzw. Transportadapter; keine eigenständige Geschäftslogik.                                                               |
| Principal                          | Wirksam ermittelte Identität eines handelnden Akteurs im jeweiligen Zugriffskontext.                                                    |
| Projection                         | Empfängerbezogene Umwandlung eines internen Zustands in zulässige Ausgabedaten.                                                         |
| Quality Scenario                   | Überprüfbare Beschreibung einer Situation, eines Ereignisses, des erwarteten Verhaltens und eines Erfolgskriteriums.                    |
| Release                            | Bereitstellung geprüfter Anwendungsartefakte für den Betrieb; fachliche minApp-Versionen sind davon unabhängig.                         |
| Repository                         | Data-Layer-Baustein zur Kapselung externer Datenzugriffe oder eigenständiger In-Memory-Datenspeicher.                                   |
| Request ID                         | UUID-v4-Korrelationsbezeichner eines REST-Requests im Header X-Request-Id.                                                              |
| Resource Version                   | Monoton steigende ganzzahlige Version einer konfliktanfälligen fachlichen Konsistenzgrenze.                                             |
| Service                            | Application-Layer-Baustein zur Orchestrierung fachlicher Anwendungsfälle und Zustände.                                                  |
| Shared                             | Gemeinsame wiederverwendbare Bausteine ohne featurebezogene Geschäftslogik.                                                             |
| Signal                             | Reaktiver Angular-Zustandswert; schreibbare Signals in Services gekapselt.                                                              |
| Signal Forms                       | Native Angular-Formulararchitektur auf Signal-Basis; Standard für neue fachliche Formulare.                                             |
| Single Instance                    | Genau eine gleichzeitig aktive Backend-Instanz.                                                                                         |
| Snapshot                           | Vollständiger, für den jeweiligen Empfänger zulässiger Zustand einer Ressource.                                                         |
| Soll-Zustand                       | Abgestimmte fachliche bzw. technische Zielbeschreibung.                                                                                 |
| SPA (Single Page Application)      | Statisch bereitgestellte Angular-Anwendung mit clientseitigem Rendering und Routing.                                                    |
| Technical Debt                     | Bewusst akzeptierte technisch nachteilige Lösung mit konkretem möglichem späterem Verbesserungsnutzen.                                  |
| Timeout                            | Festgelegte Wartezeitgrenze für eine Kommunikationsoperation; kein Beleg für fehlgeschlagene Mutation.                                  |
| Transaction                        | Atomare fachlich zusammengehörige Gruppe von Datenänderungen.                                                                           |
| Transient State                    | Flüchtiger Zustand, der bei Backend-Prozessneustart verworfen und nicht rekonstruiert wird.                                             |
| Ubiquitous Language                | Konsistente fachliche Sprache eines Bounded Contexts in Kommunikation, Dokumentation und Quellcode.                                     |
| UI State                           | Rein technischer bzw. temporärer Darstellungs- und Interaktionszustand.                                                                 |
| Unit Test                          | Isolierte Prüfung öffentlich beobachtbaren Verhaltens eines Bausteins.                                                                  |
| Unknown Outcome                    | Nicht eindeutig feststellbarer Ausgang einer ausgelösten Aktion; weder bestätigter Erfolg noch Ablehnung.                               |
| Value Object                       | Fachliches Objekt ohne eigene Identität, definiert durch seine Werte und Regeln.                                                        |
| ViewModel                          | Für die UI aufbereitetes Modell, aus Anwendungszustand abgeleitet.                                                                      |
