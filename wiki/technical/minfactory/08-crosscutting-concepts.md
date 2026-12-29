# 8. Querschnittliche Konzepte

## Inhaltsverzeichnis

- [8.1 Authentication und Accountidentität](#81-authentication-und-accountidentität)
- [8.2 Authorization und minApp-Zugriff](#82-authorization-und-minapp-zugriff)
- [8.3 Accountlöschung und Datenlebenszyklus](#83-accountlöschung-und-datenlebenszyklus)
- [8.4 REST und OpenAPI](#84-rest-und-openapi)
- [8.5 Socket.IO-Vertrag und Kommunikationsgrenzen](#85-socketio-vertrag-und-kommunikationsgrenzen)
- [8.6 Validierung und Fehlervertrag](#86-validierung-und-fehlervertrag)
- [8.7 Persistenz, Transaktionen und Versionen](#87-persistenz-transaktionen-und-versionen)
- [8.8 Frontend-Zustand und Formulare](#88-frontend-zustand-und-formulare)
- [8.9 minDesign und UI-Standards](#89-mindesign-und-ui-standards)
- [8.10 Sicherheit und Datenschutz](#810-sicherheit-und-datenschutz)
- [8.11 Logging, Tracing und Monitoring](#811-logging-tracing-und-monitoring)
- [8.12 Teststrategie und Codequalität](#812-teststrategie-und-codequalität)
- [8.13 Technische Kompatibilität und fachliche Versionen](#813-technische-kompatibilität-und-fachliche-versionen)

## 8.1 Authentication und Accountidentität

Firebase Authentication verwaltet Anmeldedaten, Sitzungen, E-Mail-Bestätigung und Passwortwiederherstellung; minFactory verwaltet fachliche Accounts und Berechtigungen. Firebase UID ist eindeutige externe Identität, interne UUID die fachliche Account-ID. Ein zentraler Angular HTTP-Interceptor überträgt Firebase-ID-Tokens als Bearer-Token ausschließlich an das eigene Backend. Zentrale Guards prüfen das Token und lösen die Accountidentität auf; ein Decorator stellt sie bereit. Die effektive Rolle ergibt sich serverseitig aus Anmeldestatus, verifiziertem E-Mail-Status und interner Berechtigung. Unangemeldete und unbestätigte Nutzer haben Guest-Berechtigungen; unbestätigte Accounts dürfen ihre dafür vorgesehenen Accountfunktionen nutzen. Verifizierte User und Admin erben Guest-Berechtigungen, Admin zusätzlich User-Berechtigungen. Account- und minApp-Identitäten bleiben getrennt.

Die Registrierung ist anhand der Firebase UID wiederaufnehmbar und idempotent. Erfolg erst melden, wenn Firebase und interner Account angelegt sind. Firebase-E-Mail-Funktionen nutzen, soweit sie die fachlichen Anforderungen erfüllen; Abweichungen separat lösen. Die [Plattform-SRS](../../business/minfactory/03-specific-requirements.md) definiert insbesondere Bestätigungsfristen, Passwortanforderungen, Profil und Sitzungssemantik. Accountzustand und erforderliche Tokenwiderrufe serverseitig wirksam prüfen; gelöschte oder gesperrte Accounts dürfen keine geschützten Aktionen ausführen.

Laufzeitablauf: [Kapitel 6.6](06-runtime-view.md#66-registrierung).

## 8.2 Authorization und minApp-Zugriff

Bestehendes `@nestjs/authorization` mit Guards, Decorators und Policies verwenden. Rollenwerte sind stabile fachliche Strings. Ressourcenbezogene Policies werden im relevanten Anwendungsfall innerhalb seiner Konsistenzgrenze ausgewertet; reine Routenprüfungen reichen nicht. Geschützte Zugriffe sind der sichere Standard; öffentliche Operationen ausdrücklich kennzeichnen. Frontend-Guards und abgeleitete Berechtigungen dienen der Nutzerführung, ersetzen keine Backend-Prüfung. Bei Socket.IO authentifizierte Verbindungen mit Firebase-ID-Token beim Aufbau prüfen; bei geschützten Commands wirksame Berechtigung erneut prüfen. Abgelaufene oder widerrufene Berechtigungen dürfen nicht weiter genutzt werden; betroffene Verbindungen dürfen keine geschützten Aktionen ausführen.

Eine zentrale serverseitig maßgebliche minApp-Registrierung definiert Lebenszyklus, Kategorie, erforderliche Berechtigung und relevante Metadaten. Katalog, Navigation und Zugriff nutzen diese Information konsistent. Die fachlichen Lebenszyklus- und Sichtbarkeitsregeln stehen in der SRS; insbesondere geplante minApps nicht offenlegen oder aufrufbar machen. Gastidentitäten sind ausschließlich minApp-spezifisch; keine allgemeine anonyme Accountidentität.

Gemeinsamer Socket-Authentifizierungskontext ist von fachlicher Teilnehmeridentität getrennt. Bei Aufbau vorhandenes Firebase-Token serverseitig validieren; ohne gültigen Account nur zulässigen Gastzugriff gewähren. Bei Änderung der Sitzung oder Token-Erneuerung aktualisiert der gemeinsame typisierte Auth-Command `minfactory.auth.update` (Payload: `idToken: string | null`, gemeinsame Korrelations-ID; null für Gastkontext) den Kontext innerhalb derselben Verbindung anhand serverseitig validierter Zugangsdaten (kein Vertrauen in Client-Rollen). Bei Abmeldung Kontext auf Guest zurücksetzen. Der Erfolgs-ACK bestätigt nur den validierten Kontextwechsel; fehlender Plattformzugriff führt zu Zugriffscode und kontrolliertem Verbindungsende. Der Server prüft auch ohne Auth-Command vor geschützter Ausgabe und Mutation die aktuell wirksame Berechtigung; bei unsicherer Berechtigung keine geschützte Ausgabe. Berechtigung vor jedem Command und vor geschützter Ausgabe anhand aktuell wirksamer Plattformregeln prüfen; abgelaufene/widerrufene Rechte nicht weiterverwenden. Bei entfallenem Zugriff Ausgabe und Commands sperren, fachlichen Lifecycle bereinigen und Verbindung beenden; sonst Verbindung/Teilnehmer erhalten. Erkennung von Widerruf anhand serverseitiger Berechtigungsprüfung, keine unbegründete Sofort-Erkennung versprechen. Konkrete Umsetzung gemeinsamer Auth-Aktualisierung ist Plattformvoraussetzung.

## 8.3 Accountlöschung und Datenlebenszyklus

Vor Löschung ausdrückliche Sicherheitsabfrage und Prüfung des aktuellen Passworts gemäß SRS. Account zuerst für weitere Nutzung sperren. Löschfortschritt dauerhaft nachvollziehbar und wiederaufnehmbar halten; alle betroffenen minApps und Firebase einbeziehen. Eigene Ressourcen und Freigaben vollständig löschen, Beiträge zu fremden Ressourcen gemäß jeweiliger SRS löschen oder anonymisieren. Sitzungen und accountbezogene Links unwirksam machen. Keine gemeinsame ACID-Transaktion über Firebase und MariaDB voraussetzen. Bei Teilausfall Account gesperrt lassen, tatsächlichen Zustand anzeigen und ausstehende Löschschritte zuverlässig abschließen. Erfolg erst nach fachlich vollständiger Löschung melden. Wiederanmeldung mit gleicher E-Mail begründet einen neuen unabhängigen Account. Sicherungskopien und Protokolle unterliegen den noch fachlich festzulegenden Aufbewahrungsregeln; bereits wirksame Löschungen bei Restore berücksichtigen (MINFACTORY-REQ-054 bis MINFACTORY-REQ-062).

Laufzeitablauf: [Kapitel 6.7](06-runtime-view.md#67-accountlöschung).

Die Reihenfolge abhängiger Löschschritte muss die fachlichen Anforderungen erfüllen; das Diagramm zeigt die Verantwortlichkeiten, keine zusätzliche verbindliche Implementierung eines allgemeinen Saga-Frameworks.

## 8.4 REST und OpenAPI

Ressourcenorientierte URLs und featurebezogene Namensräume (z. B. `/minfactory`, `/minadvent`). GET liest, POST erstellt, PUT ersetzt vollständig, DELETE löscht; PATCH bei fachlich geeigneten Teiländerungen zulässig. Explizite Action-Endpunkte nur, wenn keine sinnvolle Ressourcenabbildung möglich ist. Keine URL-basierte API-Versionierung; gemeinsames Release und Commit-Kompatibilitätsprüfung.

Swagger/OpenAPI enthält stabile Operation IDs, Request-/Response-DTOs, relevante Statuscodes, erforderliche Header und Authentifizierungsanforderungen. Gemeinsame API-Decorators wiederverwenden. Swagger in Entwicklung oder ausdrücklich geschütztem administrativem Zugriff, nicht öffentlich in Produktion. Backend-Dekoratoren sind Quelle des REST-Vertrags; generierte Spezifikation und Angular-Client werden im Repository gepflegt, nie manuell editiert. Bei Vertragsänderung Spezifikation vom laufenden Backend übernehmen und Client mit `npm run api` generieren; Aufrufstellen und Tests aktualisieren. Referenzen: [client/package.json](../../../client/package.json), [AGENTS.md](../../../AGENTS.md).

## 8.5 Socket.IO-Vertrag und Kommunikationsgrenzen

Native Socket.IO-Rooms und typisiertes `socket.data` bevorzugen. Eigene Room- und Player-ID-Repositories nur bei zusätzlichem fachlichem Bedarf; keine redundante Abbildung des Transportzustands. Fachliche Rollen und Berechtigungen bleiben im Anwendungsfall bzw. Domain-Modell.

Featurebezogene Namespaces, explizite typisierte Commands, Events und Transport-Payloads auf beiden Seiten; Verträge durch Unit-Tests absichern. Native Acknowledgements (ACK) bestätigen Erfolg oder Fehler eindeutig; Zustandsupdates werden separat übertragen. Server prüft Identität, Ressourcenzugriff, DTO, Kompatibilität und fachliche Invarianten. Clientseitige Spieleridentitäten nicht ungeprüft vertrauen. Empfängerbezogene öffentliche/private Projektionen verhindern Offenlegung geheimer Zustände. Vollständige zulässige Snapshots bevorzugen; keine Ressourcenversionen oder `expectedVersion` in Socket-Verträgen. Der Server verarbeitet Aktionen in eindeutiger Reihenfolge und prüft den aktuellen fachlichen Zustand. Unabhängige gültige Aktionen werden angenommen. Bei zustandsbedingter Ablehnung oder unbekanntem Ausgang betroffene Mutationen bis zur erfolgreichen manuellen Zustandsabfrage sperren; reguläre Zustandsupdates ersetzen die Klärung nicht. Zustände geordnet zustellen und veraltete Antworten anhand des Verbindungs- und Aktionskontexts verwerfen.

Zentraler Standard-Timeout für REST und Socket-ACK: 10 Sekunden. Fachlich erforderliche Abweichungen ausdrücklich dokumentieren. Keine automatische Wiederholung fehlgeschlagener Lese- oder Schreiboperationen; automatische Socket-Wiederverbindung deaktivieren. Reguläre fachliche Synchronisation ist keine Fehlerwiederholung. Verbindungs- und Listener-Lifecycle gemäß [Kapitel 6](06-runtime-view.md).

Event- und Command-Namen nach `feature.resource.action` im Feature-Namespace; typisierter ACK als diskriminierte Union: `{success: true, data?: T}` oder `{success: false, error: {code: string, execution: 'not-executed' | 'unknown'}}` mit optionalen sicheren Details. Nur `execution: 'not-executed'` ist eine eindeutige Ablehnung; `unknown`, Timeout, Transportfehler und nicht klassifizierbare Rückmeldungen bedeuten unbekannten Ausgang. Stabile gemeinsame Fehlercodes zentral, domänenspezifische Codes mit Feature-Präfix; keine lokalisierten Anzeigetexte. Lesende Commands dürfen vollständige zulässige Snapshots direkt im ACK zurückgeben; reguläre Events bleiben separat. Korrelations-ID für relevante Commands gemäß Logging-Konzept, keine Ressourcenversion. Eventnamen, Felder, Datentypen, Semantik und Fehlerfälle in arc42; konkrete Typen im Code, getrennte typisierte Verträge mit gemeinsamen Testvektoren.

## 8.6 Validierung und Fehlervertrag

Frontend validiert für unmittelbares Nutzerfeedback; Backend prüft verbindlich. Native NestJS ValidationPipe mit expliziten DTO-Regeln, Whitelisting und Ablehnung unbekannter Felder. Socket-Eingaben gleichwertig prüfen. Explizite nachvollziehbare Konvertierungen bevorzugen; fehlerhafte oder mehrdeutige Werte ablehnen. Domain Models prüfen fachliche Invarianten frameworkunabhängig und melden fachliche Fehler mit stabilen Codes.

Application Services behandeln fachliche und anwendungsbezogene Fehler. Zentrale Exception Filters und Socket-Fehlermechanismen übernehmen transportbezogene Übersetzung einschließlich Fehlern aus Guards und ValidationPipes. Gemeinsame Semantik und stabile maschinenlesbare Codes, transportspezifische REST- bzw. ACK-Hüllen. Keine technischen Details an reguläre Nutzer ausgeben.

| HTTP | Semantik                                                                                                          |
| ---- | ----------------------------------------------------------------------------------------------------------------- |
| 400  | Ungültige Eingaben                                                                                                |
| 401  | Fehlende oder ungültige Authentifizierung                                                                         |
| 403  | Fehlende Aktionsberechtigung bei einer dem Anfragenden berechtigt bekannten Ressource                             |
| 404  | Nicht verfügbare Ressourcen; neutrale Antwort auch bei fehlendem Zugriff, wenn bereits die Existenz geschützt ist |
| 409  | Konflikt, insbesondere veraltete Ressourcenversion                                                                |
| 429  | Rate Limit                                                                                                        |
| 5xx  | Technischer Serverfehler                                                                                          |

Frontend ordnet Fehlercodes zentral oder fachbezogen deutschen UI-Texten zu; unbekannte Fehler mit sicherem generischem Hinweis. Unklarer Ausgang einer Mutation ist weder bestätigter Erfolg noch bestätigte Ablehnung. Konkurrierende Aktionen bis zur ausdrücklich ausgelösten geeigneten Zustandsklärung sperren; keine automatische Wiederholung oder Zusammenführung. Fehler beim Laden erforderlicher oder optionaler Seitendaten führen zum Fehlerzustand der betroffenen Seite; unabhängige Navigation und Funktionen erhalten. Leere Daten sind reguläre Leerzustände. Formulareingaben bei Fehlern soweit fachlich sinnvoll erhalten. Fachliche Fehler und Wiederherstellung werden in der minApp-SRS konkretisiert (MINFACTORY-REQ-074 bis MINFACTORY-REQ-081).

Laufzeitablauf: [Kapitel 6.10](06-runtime-view.md#610-unbekannter-aktionsausgang).

## 8.7 Persistenz, Transaktionen und Versionen

UUIDs als Standard fachlicher Ressourcen-IDs; technische Schlüssel dürfen begründet abweichen. Tabellen mit Feature-Präfix und englischen snake_case-Namen. Domain/Application Layer sichern fachliche Regeln, MariaDB zusätzlich geeignete Constraints für Eindeutigkeit und referenzielle Integrität. Application Service bestimmt fachliche Transaktionsgrenze, Repositories führen Datenzugriffe innerhalb derselben Grenze aus. Zusammengehörige Mutationen atomar; gezielte Datenbanksperren und atomare Versionsprüfungen entsprechend Konfliktpotenzial.

REST-Ressourcen benötigen nur dann monoton steigende ganzzahlige Versionen, wenn einfachere atomare Zustandsprüfungen fachliche Konflikte nicht ausreichend verhindern. Die minApp dokumentiert ihre Konsistenzgrenze und begründet die Wahl. Eine zuvor ausgegebene Ressourcenversion darf auch nach Neustart nicht erneut gültig werden. Bei versionierten Ressourcen erwartete Version explizit als `expectedVersion` ausschließlich im REST-Vertrag übergeben. Bei versionierten Ressourcen erhöhen erfolgreiche fachliche Mutationen innerhalb der betreffenden Konsistenzgrenze die Version genau einmal; fachlich konkurrierende veraltete Änderungen ohne Nebenwirkung ablehnen. Konsistenzgrenzen so wählen, dass unabhängige Änderungen einander nicht blockieren. Keine automatische Zusammenführung. WebSocket-Kommunikation verwendet keine Ressourcenversionen; aktuelle Zustandsprüfung und geordnete Verarbeitung gemäß Socket-Konventionen. Idempotenz gemäß fachlicher Operation und HTTP-Semantik; zusätzliche Command-IDs nur bei tatsächlichem Deduplizierungsbedarf. MinApp-spezifische Konsistenzgrenzen dokumentieren. Die technische Git-SHA-Kompatibilitätsprüfung gemäß Kapitel 8.13 ist keine Ressourcenversionierung.

Physische Löschung bevorzugen; Soft Deletes und fachliche Stornierungen bei fachlichem Bedarf. Löschkaskaden nur für eindeutig abhängige Kindressourcen ohne eigenständigen Lebenszyklus; featureübergreifende Accountlöschung ausdrücklich orchestrieren. TypeORM-Migrationen versionieren, generiertes SQL prüfen, notwendige Datenmigrationen ausdrücklich modellieren. Kein Schema-Sync oder Startup-Migration. UTC für persistierte Zeitpunkte, ISO-8601 in Schnittstellen; fachliche Zeitzonen ausdrücklich berücksichtigen. Geldbeträge in ganzzahligen kleinsten Währungseinheiten; keine binären Fließkommazahlen für Geldberechnungen. Eigenständige In-Memory-Datenbestände in featurebezogenen Repositories mit synchronen Zugriffsmethoden; Orchestrierung bleibt in Services.

Bei lokalen Single-Instance-Zuständen dürfen schlanke Promise-basierte Sperren je fachlicher Konsistenzgrenze asynchrone Aktionen serialisieren. Keine zusätzliche Dependency ohne Bedarf. Validierung, Mutation und unveränderliche Zustandserfassung erfolgen innerhalb derselben Grenze. Veröffentlichung einschließlich lesender ACKs erfolgt in derselben Reihenfolge, ohne nachträgliche asynchrone Projektion alter Zustände. Sperren in jedem Pfad freigeben; Einträge erst ohne aktive oder wartende Operationen entfernen. Keine verteilte Konsistenz aus lokalen Sperren ableiten.

**Gemeinsame Namensverarbeitung:** MINFACTORY-REQ-092 ist verbindlich. Fachliche Formulare trimmen Namen mit der JavaScript-Standardfunktion `trim()` vor der Längenvalidierung; das Backend trimmt sie nach Eingang erneut vor der DTO-Validierung. Innere Leerzeichen bleiben erhalten. Für die Längenprüfung gelten die jeweiligen Domänengrenzen und Standardvalidatoren. Frontend und Backend verwenden eine konsistente, wiederverwendbare Zeichenvalidierung gemäß MINFACTORY-REQ-092: lateinische Buchstaben einschließlich zugehöriger Diakritika, ASCII-Ziffern und innere Leerzeichen (U+0020). Diakritika müssen zu einem lateinischen Buchstaben gehören; insbesondere Emoji-Bestandteile und andere Sonderzeichen dürfen nicht als Akzente durchgehen. Unzulässige Eingaben werden verständlich abgelehnt, nicht stillschweigend gefiltert. Die Prüfung gilt für neue oder geänderte Namen, nicht als automatische Bestandsdatenmigration. Unicode-Normalisierung sowie spaltenspezifische Zeichensatz- oder Vergleichsvorgaben sind nicht vorgesehen. Namensgleichheit und persistente Eindeutigkeit folgen den Datenbankstandards. Suchverhalten bleibt eine getrennte Domänenregel; die minFactory-Plattformsuche ist gemäß MINFACTORY-REQ-066 case-insensitive. Persistente Konflikte werden verständlich gemeldet und durch den Unique-Constraint atomar entschieden.

## 8.8 Frontend-Zustand und Formulare

Services kapseln WritableSignals und geben lesbare Signals sowie öffentliche Methoden aus; abgeleitete Werte über `computed()`. Zustandsänderungen müssen reaktiv sichtbar werden. Angular Effects nur für notwendige Seiteneffekte gegenüber externen oder nicht reaktiven Systemen; nicht zur Synchronisierung ableitbarer Signals. Einmalige generierte REST-Observables mittels `firstValueFrom` und `async/await` verarbeiten, kontinuierliche Datenströme mit RxJS. API-Zugriff ausschließlich über Repositories; keine redundante Observable-/Signal-Abstraktion. Subscription-Lifecycle explizit, Cleanup mit geeigneten Angular-Mechanismen wie `takeUntilDestroyed`; stabile Socket-Handler, keine Mehrfachregistrierung.

Native Angular Signal Forms sind verbindlicher Standard für neue fachliche Formulare. Bestehende Reactive Forms und betroffene minDesign-Komponenten schrittweise migrieren. Pages koordinieren Formulare; Components dürfen temporären technischen UI-Zustand halten. Fachliche Zustandsverwaltung bleibt im Service. Browser-Speicher nur für fachlich erforderliche lokale Einstellungen, Identitäten oder Zustände. Keine unnötigen privaten Serverdatenkopien oder manuelle Account-Token-Speicherung. Keine allgemeine Anwendungsdaten-Cache-Infrastruktur. Sensible Antworten gegen Caching absichern, statische Build-Artefakte dürfen gecacht werden. Seitendaten bei jedem Betreten neu laden.

## 8.9 minDesign und UI-Standards

Verbindliche [minDesign](../../design/README.md)-Komponenten und verabschiedete Patterns wiederverwenden; neue gemeinsame UI-Bausteine nur bei tatsächlichem Bedarf. Zentrale Tailwind-Theme-Konfiguration und erforderliche CSS Custom Properties; gestalterische Verwendung in minDesign. Deutsch als aktuelle UI-Sprache und entsprechende Locale; keine vorsorgliche Mehrsprachigkeitsinfrastruktur. Mobile First, semantisches HTML, native Browsermechanismen und WCAG 2.2 AA als Qualitätsziel gemäß SRS. Loading, Success, Error und Empty States unterscheiden.

## 8.10 Sicherheit und Datenschutz

REST- und Socket.IO-CORS auf ausdrücklich konfigurierte erlaubte Origins beschränken; CORS ersetzt keine Autorisierung. Helmet im Backend und geeignete Sicherheitsheader auf Webhosting; CSP entsprechend benötigten Ressourcen. Plattformweiter Rate-Limiting-Mechanismus mit strengeren Limits bei sensiblen REST-/Socket-Operationen. Automatisierte Dependency-Hinweise und Audit-Werkzeuge nutzen, relevante Schwachstellen zeitnah beheben.

Geheime Freigabetokens sind kryptografisch sicher erzeugte UUID v4 (122 Zufallsbits), unabhängig von öffentlichen Ressourcen-IDs. Ressourcengebundene Berechtigungen prüfen; Tokens nicht als Accountidentität behandeln. Klartextspeicherung in geschützter Datenbank zulässig, damit berechtigte Nutzer Links erneut kopieren können. Risiko des Datenbank-/Backup-Abflusses bewusst akzeptiert ([Kapitel 11](11-risks-and-technical-debt.md)). Tokens, Passwörter, geheime Links und unnötige private Inhalte weder in Logs noch Telemetrie aufnehmen; Referrer-Weitergabe unterbinden und sensible Antworten nicht cachen. Server erzeugt nur autorisierte öffentliche und private DTOs/Projektionen; keine Geheimnisse an unberechtigte Clients übertragen.

Bereits abgestimmte funktionale Schutzanforderungen gelten. Noch nicht ausgearbeitete Datenschutzanforderungen, Aufbewahrungs- und Löschdetails erst nach fachlicher Abstimmung verbindlich definieren. Keine zusätzlichen fachlichen Datenschutzvorgaben aus technischen Annahmen ableiten.

## 8.11 Logging, Tracing und Monitoring

Zentraler LoggerService auf Basis des NestJS-Loggers, integriert mit Better Stack. Strukturierte produktive Logs mit Zeitstempel, Severity, Kontext, Request-ID und sicheren relevanten Metadaten. Debug für Entwicklung, Info/Warning/Error entsprechend Bedeutung produktiv; Log-Level konfigurierbar. REST: zentral erzeugter und serverseitig validierter `X-Request-Id`-Header (UUID v4), durch Verarbeitung weiterführen. Socket.IO: eindeutige Korrelations-ID pro relevantem Command, durch Verarbeitung weiterführen. Keine vollständigen privaten Payloads, Passwörter, Tokens, Zugangsdaten, geheimen Links oder unnötigen personenbezogenen Inhalte loggen.

Unerwartete technische Frontend-Fehler mit sicherem Kontext und vorhandener Request-ID an Better Stack melden; erwartete fachliche Fehler nicht als technische Störungen melden. Erreichbarkeit, technische Fehler und grundlegende verfügbare Infrastrukturmetriken überwachen; weitere Metriken nach Nutzen. Gezielte Alarmierung relevanter Störungen ohne Alarmflut. Technische Logs dienen Betrieb/Fehleranalyse; fachliche Chroniken bleiben eigenständige minApp-Datenbestände. Healthchecks siehe [Kapitel 7](07-deployment-view.md).

## 8.12 Teststrategie und Codequalität

Vitest als verbindlicher Unit-Test-Standard in Frontend und Backend, Angular TestBed und bei Bedarf NestJS TestingModule. Weitere automatisierte Testarten nur nach gesonderter Architekturentscheidung. Öffentliche Methoden testen, private indirekt; fachliche Regeln, Services, Repositories, Mapper, Guards, Policies und relevante Komponentenlogik entsprechend Fehlerrisiko prüfen. Erfolgs-, Fehler- und Grenzfälle, Invarianten und Zustandsübergänge abdecken; keine pauschale Coverage-Prozentvorgabe. Wiederverwendbare Test-Doubles in zuständigen `mocks/`-Verzeichnissen, keine echten externen Dienste in Unit-Tests. Bestehende Mock-Strukturen nutzen; Zustände und Spies zurücksetzen. Zeit, Zufall und asynchrone Abläufe deterministisch kontrollieren. Benachbarte `*.spec.ts`-Dateien, keine Specs im Migrationsverzeichnis.

CI prüft Linting, Unit-Tests und Build. Frontend ESLint/Angular-ESLint, Backend Oxlint, vorhandene Formatierungs- und TypeScript-Regeln. Architekturkonformität durch Reviews einschließlich KI-Unterstützung, vorhandene statische Prüfungen und gezielte zusätzliche Regeln bei wiederkehrenden Verstößen. Relevante Akzeptanzkriterien und bausteinübergreifende Abläufe vor Veröffentlichung nachvollziehbar manuell prüfen. Qualitätsszenarien in [Kapitel 10](10-quality-requirements.md).

## 8.13 Technische Kompatibilität und fachliche Versionen

Die vollständige Git-Commit-SHA ist die technische Kompatibilitätsversion. CI integriert denselben geprüften Commit in beide Artefakte, auch bei reinen Frontend- oder Backend-Änderungen. Jede Abweichung gilt als inkompatibel. Zentral beim Plattformstart und bei relevanten REST-/Socket-Antworten prüfen, ohne regelmäßiges Polling. Der Client muss seine technische Version bei relevanten Zugriffen bereitstellen; Backend muss inkompatible Mutationen vor fachlicher Ausführung verhindern. Versionsprüfung darf notwendige Kompatibilitätsinformation und sichere Fehlerbehandlung nicht blockieren. Konkrete Header-/Payload-Namen sind Implementierungsdetails.

Bei Inkompatibilität betroffene Serveraktionen sperren, verständlichen Hinweis und ausdrückliches Neuladen anbieten; keine automatische Seitenaktualisierung. Bleibt nach Neuladen ein Unterschied bestehen, weiterhin sperren und vorübergehende Nichtverfügbarkeit anzeigen; kein automatischer Retry oder Umgehen der Prüfung. Auflösung durch korrigierendes Deployment. Fachliche minApp-Versionen sind eigenständig und unabhängig von technischer Git-SHA und gemeinsamem Deployment.

Laufzeitablauf: [Kapitel 6.11](06-runtime-view.md#611-inkompatible-deployment-versionen).
