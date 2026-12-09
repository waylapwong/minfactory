# 9. Architekturentscheidungen

## Inhaltsverzeichnis

- [9.1 MINFACTORY-ADR-001 – Modularer Monolith und Monorepo](#91-minfactory-adr-001--modularer-monolith-und-monorepo)
- [9.2 MINFACTORY-ADR-002 – Verbindlicher Technologiestack](#92-minfactory-adr-002--verbindlicher-technologiestack)
- [9.3 MINFACTORY-ADR-003 – Drei-Schichten-Architektur mit Domain Models](#93-minfactory-adr-003--drei-schichten-architektur-mit-domain-models)
- [9.4 MINFACTORY-ADR-004 – Domain-Driven Design und Bounded Contexts](#94-minfactory-adr-004--domain-driven-design-und-bounded-contexts)
- [9.5 MINFACTORY-ADR-005 – Feature-Isolation und gemeinsame Plattformverträge](#95-minfactory-adr-005--feature-isolation-und-gemeinsame-plattformverträge)
- [9.6 MINFACTORY-ADR-006 – Serverseitige fachliche Autorität](#96-minfactory-adr-006--serverseitige-fachliche-autorität)
- [9.7 MINFACTORY-ADR-007 – Signal-basierte Zustands- und Formularverwaltung](#97-minfactory-adr-007--signal-basierte-zustands--und-formularverwaltung)
- [9.8 MINFACTORY-ADR-008 – Firebase Authentication und interne Accountidentität](#98-minfactory-adr-008--firebase-authentication-und-interne-accountidentität)
- [9.9 MINFACTORY-ADR-009 – Rollen- und ressourcenbasierte Autorisierung](#99-minfactory-adr-009--rollen--und-ressourcenbasierte-autorisierung)
- [9.10 MINFACTORY-ADR-010 – Systemübergreifender Accountlebenszyklus](#910-minfactory-adr-010--systemübergreifender-accountlebenszyklus)
- [9.11 MINFACTORY-ADR-011 – REST, OpenAPI und Socket.IO](#911-minfactory-adr-011--rest-openapi-und-socketio)
- [9.12 MINFACTORY-ADR-012 – Manuelle Wiederverbindung und Echtzeitsynchronisation](#912-minfactory-adr-012--manuelle-wiederverbindung-und-echtzeitsynchronisation)
- [9.13 MINFACTORY-ADR-013 – Einheitlicher Fehlervertrag und Fehlerbehandlung](#913-minfactory-adr-013--einheitlicher-fehlervertrag-und-fehlerbehandlung)
- [9.14 MINFACTORY-ADR-014 – MariaDB, TypeORM und relationale Persistenz](#914-minfactory-adr-014--mariadb-typeorm-und-relationale-persistenz)
- [9.15 MINFACTORY-ADR-015 – Transaktionen und Ressourcenversionierung](#915-minfactory-adr-015--transaktionen-und-ressourcenversionierung)
- [9.16 MINFACTORY-ADR-016 – Flüchtige Zustände ohne Wiederherstellung](#916-minfactory-adr-016--flüchtige-zustände-ohne-wiederherstellung)
- [9.17 MINFACTORY-ADR-017 – UUID-v4-Freigabetokens und Klartextspeicherung](#917-minfactory-adr-017--uuid-v4-freigabetokens-und-klartextspeicherung)
- [9.18 MINFACTORY-ADR-018 – Gemeinsames Hosting und Single-Instance-Betrieb](#918-minfactory-adr-018--gemeinsames-hosting-und-single-instance-betrieb)
- [9.19 MINFACTORY-ADR-019 – Paralleles Deployment und Fix Forward](#919-minfactory-adr-019--paralleles-deployment-und-fix-forward)
- [9.20 MINFACTORY-ADR-020 – Git-Commit-basierte Kompatibilitätsprüfung](#920-minfactory-adr-020--git-commit-basierte-kompatibilitätsprüfung)
- [9.21 MINFACTORY-ADR-021 – Zentrale Observability mit Better Stack](#921-minfactory-adr-021--zentrale-observability-mit-better-stack)
- [9.22 MINFACTORY-ADR-022 – Unit-Tests als automatisierte Teststrategie](#922-minfactory-adr-022--unit-tests-als-automatisierte-teststrategie)

Die ADRs enthalten aktuell gültige, abgestimmte Entscheidungen. IDs bleiben stabil und werden nicht erneut vergeben. Bei Änderung desselben Themas wird der ADR nach Abstimmung aktualisiert; Git bewahrt die Historie. Relevante Alternativen stehen in der Begründung; Details in den verlinkten Kapiteln. Langfristige Änderungen an Architekturverträgen, Systemgrenzen, Technologien, Sicherheit oder Qualitätsmerkmalen benötigen einen ADR. Abgestimmte minApp-Ausnahmen werden im betreffenden Plattform-ADR kenntlich gemacht und mit dem minApp-ADR verlinkt. Offene Vorschläge und temporäre Umsetzungsstände bleiben außerhalb der verbindlichen arc42.

## 9.1 MINFACTORY-ADR-001 – Modularer Monolith und Monorepo

**Kontext:** Eigenständige minApps teilen Plattform und Betrieb.

**Entscheidung:** Ein Monorepo mit gemeinsamem Angular-Frontend und NestJS-Backend als modularer Monolith.

**Begründung:** Separate Repositories oder Microservices erhöhen Entwicklungs- und Betriebsaufwand ohne belegten Nutzen.

**Konsequenzen:** Gemeinsame Deployments und Infrastruktur; Feature-Isolation ist logisch, nicht prozessbezogen.

[Architekturdetails](04-solution-strategy.md)

## 9.2 MINFACTORY-ADR-002 – Verbindlicher Technologiestack

**Kontext:** Gemeinsame Technologien müssen für einen einzelnen Entwickler wartbar bleiben.

**Entscheidung:** Angular Standalone, NestJS, TypeScript, Tailwind CSS, MariaDB/TypeORM, Firebase Authentication und native Toolchain gemäß Kapitel 2.

**Begründung:** Etablierte Werkzeuge und native Mechanismen reduzieren Integrationsaufwand; freie Technologiewahl schafft unnötige Vielfalt.

**Konsequenzen:** Frameworkkompatible Node.js-Versionen und stabile unterstützte Dependencies pflegen; keine Versionen in arc42 duplizieren.

[Architekturdetails](02-architecture-constraints.md)

## 9.3 MINFACTORY-ADR-003 – Drei-Schichten-Architektur mit Domain Models

**Kontext:** Fachliche Regeln sollen unabhängig von technischen Details bleiben.

**Entscheidung:** Presentation → Application → Data; Domain Models gehören fachlich zur Application-Schicht und sind frameworkunabhängig. Konkrete Services und Repositories ohne eigene Interfaces.

**Begründung:** Pragmatische Clean-Architecture-Prinzipien statt obligatorischer Interfaces und zusätzlicher Use-Case-Schichten.

**Konsequenzen:** Transport, Orchestrierung und Datenzugriff bleiben getrennt; die Architektur ist keine strikte Dependency-Inversion-Variante der klassischen Clean Architecture.

[Architekturdetails](05-building-block-view.md)

## 9.4 MINFACTORY-ADR-004 – Domain-Driven Design und Bounded Contexts

**Kontext:** MinApps besitzen unterschiedliche Geschäftsregeln und Begriffe.

**Entscheidung:** Strategisches und taktisches DDD verbindlich, Patterns bedarfsgerecht; minFactory und jede minApp grundsätzlich eigener Bounded Context.

**Begründung:** Ein globales Domain Model würde unterschiedliche Fachlichkeiten koppeln; vollständige Pattern-Schemata wären bei einfachen Apps unnötig.

**Konsequenzen:** Ubiquitous Language, Invarianten, Aggregate und Value Objects im jeweiligen Kontext; weitere Grenzen nur bei Bedarf.

[Architekturdetails](04-solution-strategy.md)

## 9.5 MINFACTORY-ADR-005 – Feature-Isolation und gemeinsame Plattformverträge

**Kontext:** Gemeinsame Funktionen sollen konsistent bleiben, ohne MinApps zu koppeln.

**Entscheidung:** Feature First; keine direkten fachlichen minApp-Abhängigkeiten; Core/Shared und minFactory-Feature mit eindeutiger Verantwortung.

**Begründung:** Vorsorgliche Shared-Packages oder Eventbus erhöhen Kopplung; gemeinsame Funktionen nur bei tatsächlichem Bedarf zentralisieren.

**Konsequenzen:** Verbindliche Plattformverträge, abgestimmte Ausnahmen mit Verweis auf jeweiligen minApp-ADR; keine generelle Ausnahme aus Altcode ableiten.

[Architekturdetails](05-building-block-view.md)

## 9.6 MINFACTORY-ADR-006 – Serverseitige fachliche Autorität

**Kontext:** Gemeinsam genutzte Zustände benötigen verlässliche Regeln und Zugriffsprüfungen.

**Entscheidung:** Backend entscheidet über gemeinsame/persistente Zustände; Frontend übernimmt erst bestätigte Ergebnisse.

**Begründung:** Optimistische fachliche Änderungen können falsche Erfolgsaussagen und Konflikte erzeugen.

**Konsequenzen:** Unbekannte Aktionsausgänge benötigen ausdrückliche Zustandsklärung; lokale UI bleibt unmittelbar bedienbar.

[Architekturdetails](06-runtime-view.md)

## 9.7 MINFACTORY-ADR-007 – Signal-basierte Zustands- und Formularverwaltung

**Kontext:** Angular-Frontend benötigt nachvollziehbare reaktive Zustände.

**Entscheidung:** Services kapseln Signals, computed für Ableitungen, RxJS für kontinuierliche Ströme; Signal Forms verbindlich für neue Formulare.

**Begründung:** Nativer Framework-Ansatz vermeidet zusätzliche Stores und parallele Formulartechnologien als dauerhaften Standard.

**Konsequenzen:** Bestehende Reactive Forms und betroffene minDesign-Komponenten schrittweise migrieren; eigenständige In-Memory-Repositories bleiben synchron.

[Architekturdetails](08-crosscutting-concepts.md)

## 9.8 MINFACTORY-ADR-008 – Firebase Authentication und interne Accountidentität

**Kontext:** Externe Anmeldedaten und fachliche Accountidentität haben getrennte Verantwortlichkeiten.

**Entscheidung:** Firebase UID eindeutig zu interner UUID zuordnen; Bearer-ID-Tokens serverseitig prüfen.

**Begründung:** E-Mail als Schlüssel ist veränderbar; eigene Session-Infrastruktur schafft unnötigen Aufwand.

**Konsequenzen:** Accountauflösung und E-Mail-Bestätigung beeinflussen effektive Berechtigung; keine manuelle Account-Token-Speicherung.

[Architekturdetails](08-crosscutting-concepts.md)

## 9.9 MINFACTORY-ADR-009 – Rollen- und ressourcenbasierte Autorisierung

**Kontext:** Plattformrollen allein entscheiden nicht über konkrete Ressourcen.

**Entscheidung:** Guards, Decorators und Policies mit @nestjs/authorization; wirksame Rollen und fachliche Ressourcenberechtigungen im Backend prüfen.

**Begründung:** Frontend- oder reine Transportprüfungen reichen für fachliche Zugriffsgrenzen nicht aus.

**Konsequenzen:** Öffentliche Operationen ausdrücklich kennzeichnen; geschützte Socket-Commands und Ausgaben auch nach Verbindungsaufbau prüfen; Authentifizierungskontext gemäß Kapitel 8.2 aktualisieren.

[Architekturdetails](08-crosscutting-concepts.md)

## 9.10 MINFACTORY-ADR-010 – Systemübergreifender Accountlebenszyklus

**Kontext:** Firebase und MariaDB besitzen keine gemeinsame ACID-Transaktion.

**Entscheidung:** Idempotente Registrierung; Accountlöschung mit Sperre und dauerhaft nachvollziehbarem, wiederaufnehmbarem Fortschritt über alle beteiligten Systeme.

**Begründung:** Einfache sequenzielle Löschung ohne Wiederaufnahme gefährdet fachliche Vollständigkeit; allgemeines Saga-Framework unnötig.

**Konsequenzen:** Teilausfälle müssen sicher fortsetzbar sein; Erfolg erst bei vollständigem fachlichem Abschluss (MINFACTORY-REQ-054 bis MINFACTORY-REQ-062).

[Architekturdetails](08-crosscutting-concepts.md)

## 9.11 MINFACTORY-ADR-011 – REST, OpenAPI und Socket.IO

**Kontext:** Reguläre Zugriffe und Echtzeitfunktionen benötigen geeignete Verträge.

**Entscheidung:** Ressourcenorientiertes REST mit generiertem OpenAPI-Client, Socket.IO bei fachlichem Echtzeitbedarf; typisierte Socket-Verträge nach Kapitel 8.5 (gemeinsame ACK-Struktur und Benennung). Native Rooms und typisiertes `socket.data` bevorzugen; eigene Repositories nur bei zusätzlichem fachlichem Bedarf.

**Begründung:** Ein Transport für alle Zwecke oder zusätzliche GraphQL-Infrastruktur bietet keinen belegten Mehrwert.

**Konsequenzen:** Keine manuelle Bearbeitung generierter Dateien; gleiche fachliche Services und Konsistenzgrenzen über beide Transporte.

[Architekturdetails](08-crosscutting-concepts.md)

## 9.12 MINFACTORY-ADR-012 – Manuelle Wiederverbindung und Echtzeitsynchronisation

**Kontext:** Verbindungsabbrüche und verspätete Nachrichten dürfen keine unklaren Änderungen verursachen.

**Entscheidung:** Keine automatische Socket-Wiederverbindung; ausdrücklicher Neuaufbau, ACK und separate Zustandsupdates, Snapshots bevorzugt.

**Begründung:** Automatische Wiederverbindung erschwert die eindeutige fachliche Teilnahme; Deltas erhöhen Synchronisationsaufwand.

**Konsequenzen:** Nutzer müssen neu verbinden; veraltete Zustände verwerfen, private Projektionen und Lifecycle beachten.

[Architekturdetails](06-runtime-view.md)

## 9.13 MINFACTORY-ADR-013 – Einheitlicher Fehlervertrag und Fehlerbehandlung

**Kontext:** REST und Socket.IO müssen fachliche und technische Fehler konsistent vermitteln.

**Entscheidung:** Stabile maschinenlesbare Codes; Services behandeln fachliche/anwendungsbezogene Fehler, zentrale Transportmechanismen übersetzen sämtliche Fehler. Standard-Timeout 10 Sekunden. HTTP 403 bei fehlender Aktionsberechtigung für eine berechtigt bekannte Ressource; neutraler HTTP 404, wenn bereits ihre Existenz geschützt ist.

**Begründung:** Rohmeldungen oder individuell pro Transport implementierte Fachlogik gefährden Konsistenz und Geheimhaltung.

**Konsequenzen:** Keine automatischen Wiederholungen; unbekannter Ausgang blockiert konkurrierende Aktionen bis zur manuellen Klärung.

[Architekturdetails](08-crosscutting-concepts.md)

## 9.14 MINFACTORY-ADR-014 – MariaDB, TypeORM und relationale Persistenz

**Kontext:** Dauerhafte Anwendungsdaten benötigen konsistente, kontrolliert migrierbare Speicherung.

**Entscheidung:** Gemeinsame MariaDB mit featurebezogenen Tabellen, TypeORM und expliziten versionierten Migrationen.

**Begründung:** Separate Datenbanken oder NoSQL je minApp verursachen zusätzlichen Betrieb; automatischer Schema-Sync gefährdet Daten.

**Konsequenzen:** Constraints und fachliche Regeln ergänzen sich; Migrationen in der Release-Phase, keine Startup-Migration.

[Architekturdetails](08-crosscutting-concepts.md)

## 9.15 MINFACTORY-ADR-015 – Transaktionen und Ressourcenversionierung

**Kontext:** Konkurrierende Änderungen an fachlichen Ressourcen dürfen keine Daten überschreiben.

**Entscheidung:** Atomare fachliche Konsistenzgrenzen und vom Service koordinierte Transaktionen. Ressourcenversionierung ausschließlich für REST-Ressourcen, deren fachliche Konflikte nicht durch einfachere atomare Zustandsprüfungen verhindert werden können: `expectedVersion` prüfen und bei erfolgreicher Mutation die monoton steigende ganzzahlige `version` genau einmal erhöhen; alte Werte dürfen nicht erneut gültig werden. WebSocket-Verträge enthalten keine Ressourcenversionen. Aktionen werden geordnet anhand des aktuellen Zustands geprüft; unabhängige gültige Aktionen blockieren einander nicht. Bei zustandsbedingter Ablehnung oder unklarem Ausgang manuelle Zustandsabfrage vor weiteren betroffenen Mutationen. Technische Kompatibilitätsprüfung bleibt unberührt.

**Begründung:** Last-write-wins und globale Sperren sind für konfliktanfällige Ressourcen ungeeignet bzw. unnötig restriktiv.

**Konsequenzen:** Veraltete Änderungen ohne Nebeneffekt ablehnen; Nutzer lädt aktuellen Stand ausdrücklich, keine automatische Zusammenführung.

[Architekturdetails](08-crosscutting-concepts.md)

## 9.16 MINFACTORY-ADR-016 – Flüchtige Zustände ohne Wiederherstellung

**Kontext:** Prozesslokale Zustände erhöhen die Einfachheit des Betriebs.

**Entscheidung:** Alle flüchtigen Zustände bei Prozessneustart verwerfen; keine Rekonstruktion aus persistenten Daten. Dauerhafte fachliche Daten bleiben erhalten.

**Begründung:** Recovery flüchtiger Zustände erhöht technische Komplexität und Betriebsaufwand.

**Konsequenzen:** Laufende flüchtige Aktivitäten können verloren gehen. Widersprechende minApp-Anforderungen müssen fachlich angepasst werden; keine stillschweigende Ausnahme.

[Architekturdetails](07-deployment-view.md)

## 9.17 MINFACTORY-ADR-017 – UUID-v4-Freigabetokens und Klartextspeicherung

**Kontext:** Ressourcenbezogene Links sollen sicher zufällig erzeugt und erneut kopierbar sein.

**Entscheidung:** Kryptografisch sichere UUID v4 unabhängig von Ressourcen-ID; Klartextspeicherung in geschützter Datenbank zulässig.

**Begründung:** 256-Bit-Tokens und verschlüsselte Speicherung wurden zugunsten eines einfacheren gemeinsamen Formats und Speicherverfahrens nicht gewählt.

**Konsequenzen:** 122 Zufallsbits; bei Datenbank-/Backup-Abfluss können gültige Links offengelegt werden. Restrisiko bewusst akzeptiert; Logs, Referrer und Caches absichern.

[Architekturdetails](08-crosscutting-concepts.md)

## 9.18 MINFACTORY-ADR-018 – Gemeinsames Hosting und Single-Instance-Betrieb

**Kontext:** Einfacher Betrieb ohne eigenständiges Skalierungsziel.

**Entscheidung:** Statisches Webhosting, Heroku mit einer aktiven Backend-Instanz, bestehende externe MariaDB und Firebase.

**Begründung:** Mehrinstanzbetrieb und Multi-Cloud-Abstraktion schaffen nicht benötigte Komplexität.

**Konsequenzen:** Einzelne Infrastrukturkomponenten sind Ausfallpunkte; mehrere aktive Instanzen benötigen gesonderte Entscheidung.

[Architekturdetails](07-deployment-view.md)

## 9.19 MINFACTORY-ADR-019 – Paralleles Deployment und Fix Forward

**Kontext:** Frontend und Backend werden auf getrennten Hosting-Systemen veröffentlicht.

**Entscheidung:** Beide Artefakte desselben geprüften Commits parallel und unabhängig bereitstellen; korrigierende Releases statt regulärer Rollbacks.

**Begründung:** Koordinierte oder unterbrechungsfreie Releases benötigen zusätzliche Komplexität.

**Konsequenzen:** Teildeployments können Funktionen zeitweise sperren; Migrationen bei Fehler kontrolliert prüfen und korrigieren.

[Architekturdetails](07-deployment-view.md)

## 9.20 MINFACTORY-ADR-020 – Git-Commit-basierte Kompatibilitätsprüfung

**Kontext:** Parallele Releases und alte Browser-Clients können inkompatible Verträge verwenden.

**Entscheidung:** Vollständige Commit-SHA in beide CI-Artefakte integrieren; jede Abweichung inkompatibel, serverseitig Mutationen verhindern, manuelles Neuladen anbieten.

**Begründung:** Separate manuell gepflegte Vertragsversionen erfordern zusätzliche Pflege; SHA-Vergleich ist eindeutig.

**Konsequenzen:** Auch rein interne Änderungen benötigen passende Artefakte; bei Teildeployment bleibt Sperre bis Fix Forward bestehen.

[Architekturdetails](08-crosscutting-concepts.md)

## 9.21 MINFACTORY-ADR-021 – Zentrale Observability mit Better Stack

**Kontext:** Ein Betreiber benötigt nachvollziehbare Störungen und sichere Korrelation.

**Entscheidung:** Zentraler LoggerService, strukturierte Logs, Request-/Command-IDs, Better Stack für Logging, Monitoring, Error Tracking und Healthchecks.

**Begründung:** Mehrere parallele Logging-Systeme oder umfassende vorsorgliche Tracing-Infrastruktur erhöhen Aufwand.

**Konsequenzen:** Externe Dienstabhängigkeit; sensible Daten konsequent ausschließen, gezielt alarmieren.

[Architekturdetails](08-crosscutting-concepts.md) · [Issue #139](https://github.com/waylapwong/minfactory/issues/139)

## 9.22 MINFACTORY-ADR-022 – Unit-Tests als automatisierte Teststrategie

**Kontext:** Qualität muss mit begrenztem Entwicklungsaufwand überprüfbar sein.

**Entscheidung:** Vitest-Unit-Tests als Standard, öffentliche Methoden und risikorelevantes Verhalten prüfen; systemübergreifende Szenarien gezielt manuell prüfen.

**Begründung:** Pauschale Coverage-Quoten und zusätzliche automatisierte Testarten ohne gesonderte Entscheidung sind nicht erforderlich.

**Konsequenzen:** Integrationsfehler können Unit-Tests entgehen; manuelle Prüfungen und CI bleiben verbindlich.

[Architekturdetails](10-quality-requirements.md)
