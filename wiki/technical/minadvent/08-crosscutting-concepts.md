# 8. Querschnittliche Konzepte

## Inhaltsverzeichnis

- [Inhaltsverzeichnis](#inhaltsverzeichnis)
- [8.1 Sicherheit und Datenschutz](#81-sicherheit-und-datenschutz)
  - [8.1.1 Authentifizierte Ersteller](#811-authentifizierte-ersteller)
  - [8.1.2 Öffentliche Empfängerlinks](#812-öffentliche-empfängerlinks)
  - [8.1.3 Abwehrmaßnahmen und Eingaben](#813-abwehrmaßnahmen-und-eingaben)
  - [8.1.4 Accountlöschung](#814-accountlöschung)
  - [8.1.5 Sicherheits-Unit-Tests](#815-sicherheits-unit-tests)
- [8.2 Teststrategie und Architektur-Review](#82-teststrategie-und-architektur-review)
  - [8.2.1 Testwerkzeuge und Umfang](#821-testwerkzeuge-und-umfang)
  - [8.2.2 Fachliche und technische Szenarien](#822-fachliche-und-technische-szenarien)
  - [8.2.3 Review der Architektur](#823-review-der-architektur)
  - [8.2.4 Konkret vor Umsetzung zu entscheiden](#824-konkret-vor-umsetzung-zu-entscheiden)

## Inhaltsverzeichnis

- [8.1 Sicherheit und Datenschutz](#81-sicherheit-und-datenschutz)
  - [8.1.1 Authentifizierte Ersteller](#811-authentifizierte-ersteller)
    - [8.1.1.1 Öffentliche Empfängerlinks](#8111-öffentliche-empfängerlinks)
    - [8.1.1.2 Abwehrmaßnahmen und Eingaben](#8112-abwehrmaßnahmen-und-eingaben)
    - [8.1.1.3 Accountlöschung](#8113-accountlöschung)
    - [8.1.1.4 Sicherheits-Unit-Tests](#8114-sicherheits-unit-tests)
- [8.2 Teststrategie und Architektur-Review](#82-teststrategie-und-architektur-review)
  - [8.2.1 Testwerkzeuge und Umfang](#821-testwerkzeuge-und-umfang)
    - [8.2.1.1 Fachliche und technische Szenarien](#8211-fachliche-und-technische-szenarien)
    - [8.2.1.2 Review der Architektur](#8212-review-der-architektur)
    - [8.2.1.3 Konkret vor Umsetzung zu entscheiden](#8213-konkret-vor-umsetzung-zu-entscheiden)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/08-crosscutting-concepts.md).

## 8.1 Sicherheit und Datenschutz

> **Soll-Konzept v1.0.0** · [Übersicht](README.md)

### 8.1.1 Authentifizierte Ersteller

Vorhandene Firebase Authentication und minFactory-Benutzerintegration nutzen. Ersteller-Routen registrieren die Guards in dieser Reihenfolge: `FirebaseGuard`, `MinFactoryUserGuard`, `AuthorizationGuard`. `FirebaseGuard` validiert den Bearer-Token und setzt `request.identity`; `MinFactoryUserGuard` löst daraus den minFactory-Domänenbenutzer auf, den `@User()` bereitstellt; `AuthorizationGuard` wertet die mit `@Can()` deklarierte Policy aus. Ressourcenabhängige Eigentümerprüfung erfolgt in Service/Policy mit der vorhandenen `AuthorizationService`-/`@Can()`-Architektur: nur eigene Kalender verwalten, fremder Kalender → **403** ohne Inhaltsfreigabe. Eigenschaftsprüfung ist bei Listen ebenso wichtig wie bei einzelnen Mutationen. Nicht dem vom Client gelieferten Owner vertrauen.

Der letzte Türchen-Öffnungszeitpunkt ist ein owner-only Verhaltensdatum und wird ausschließlich über die authentifizierte Kalenderverwaltung bereitgestellt. Shared-Responses enthalten ihn nicht. Gespeichert wird nur der letzte Zeitpunkt; beim Schließen des Türchens wird er gelöscht, und die Kaskadenlöschung des Kalenders entfernt ihn ebenfalls. Bestands-Türchen ohne Zeitpunkt bleiben NULL, ohne einen Wert aus anderen Daten abzuleiten.

### 8.1.2 Öffentliche Empfängerlinks

Ein Kalender besitzt vor **ausdrücklicher Veröffentlichung keinen** Shared Token. Veröffentlichen erzeugt mit kryptografischem CSPRNG **mindestens 256 Bit Entropie**; pro Kalender höchstens ein aktiver Token. Fachlich bewusst gewählte Klartextspeicherung in der Datenbank erhöht den Schutzbedarf: Token nie in Logs, Tracing-Daten, Telemetrie oder Client-Fehlermeldungen schreiben; DB-Zugriff begrenzen, Backups schützen. Keine Tokenhistorie nötig.

Token steht im Browser-URL-Pfad und ist ein **Bearer Secret**: jeder Besitzer darf den persönlich adressierten Kalender sehen und verfügbare Türen öffnen. Empfängername ist kein Identitätsnachweis. Freigabe-Token nicht in Indexen, Sitemaps, Referer oder Analytics übertragen; `Referrer-Policy: no-referrer`, restriktive Cache-Header (`Cache-Control: no-store`) für geteilte Antworten, CSP und bestehendes Helmet beachten. Keine localStorage-Persistenz des Tokens. Externe Links mit `rel="noopener noreferrer"` öffnen. HTTPS voraussetzen.

Widerruf muss den Token **sofort atomar** invalidieren. In `ARCHIVED` bleiben Token und Link gültig; Widerruf, Wiederveröffentlichung und Rotation sind bis zum Wiederherstellen gesperrt. Archivieren und Wiederherstellen ändern den Token nicht. Widerruf oder Löschung liefern auf dem alten Link einheitlich **404** mit neutralem Text „Dieser Adventskalender ist nicht verfügbar.“ Keine Unterscheidung unbekannt/widerrufen/gelöscht, keine Existenzlecks. Empfängerzugriff niemals durch globalen Firebase-Guard blockieren.

### 8.1.3 Abwehrmaßnahmen und Eingaben

- Angemessene **Rate Limits** für Shared GET/PUT, tokenbasierte Brute-Force-Abwehr ohne neue unnötige Infrastruktur; ungültige Token gleich behandeln.
- Jedes Türchen speichert einen einfachen Text von höchstens 512 Zeichen, keine HTML-Inhalte. Inhalte bei der Darstellung als Text behandeln; Angulars Standard-Sanitization nicht durch generelles Bypass-Trust aushebeln.
- Textlänge serverseitig durchsetzen. Bestehende formatierte Texte während der Migration in Klartext mit Zeilenumbrüchen umwandeln, nicht als HTML interpretieren.
- Angemeldete Ersteller-CORS und anonyme Shared-Routen ohne unbeabsichtigte Cross-Origin-Ausweitung prüfen; Content- und Auth-Guards getrennt anwenden.
- Für PUTs, Linkänderungen und Statuswechsel globale Version und Kalenderstatus in **derselben DB-Transaktion** unter geeigneter Sperre prüfen. Archivierung und Erstöffnung dürfen nicht gleichzeitig beide mit veralteten Voraussetzungen durchgehen.

### 8.1.4 Accountlöschung

Vorhandenen Firebase/MySQL-Konto-Löschpfad prüfen und um die **vollständige** Entfernung sämtlicher Kalender, Türen, Veröffentlichungstokens und Fortschrittszustände ergänzen. FK-Kaskaden gelten für MySQL, aber Accountlöschung über Firebase und MySQL ist nicht eine einzige verteilte ACID-Transaktion: Teilausfälle explizit im bestehenden Löschablauf behandeln (z. B. idempotente Wiederaufnahme gemäß vorhandenem Pattern), keine zusätzliche persistente Job-Tabelle erfinden. Alte Freigabelinks müssen nach erfolgreicher Entfernung sofort nicht mehr verfügbar sein. Keine Wiederherstellung oder Aufbewahrung von geöffneten Türchen nach Accountlöschung.

### 8.1.5 Sicherheits-Unit-Tests

Für v1.0.0 ausschließlich isolierte Unit-Tests mit Mocks vorsehen: fremder Kalenderzugriff und Owner-Filterung, ungültige Tokens ohne Existenzinformationen, Tokenrotation/Widerruf, validierte Inhalte, fehlende Token-/Inhaltsdaten in Logs oder Fehlerantworten sowie idempotente Accountlöschung bei simuliertem Teilausfall. HTTP-/Security-Integrationsläufe, Lasttests und Tests gegen echte Datenbanken sind nicht vorgesehen. Rate Limits, Referrer-/Cache-Header und CORS bleiben verbindliche Implementierungsanforderungen; ihre Konfiguration wird nicht als eigener Testlauf vorausgesetzt.

---

## 8.2 Teststrategie und Architektur-Review

> **Geplanter Soll-Zustand v1.0.0** · [Übersicht](README.md)

### 8.2.1 Testwerkzeuge und Umfang

Für v1.0.0 sind ausschließlich Unit-Tests vorgesehen: Backend mit Jest/ts-jest, Frontend mit Jasmine/Karma. Datenbankzugriffe, Guards, Zeitquellen und externe Dienste werden über wiederverwendbare Feature-Mocks ersetzt; keine API-, Integrations-, Datenbank-, E2E-, Last-, Security- oder Regressionstestläufe. Bestehende Mock-Verzeichnisse verwenden, keine Inline-Mocks. Die Produktivregeln bleiben serverseitig maßgeblich.

### 8.2.2 Fachliche und technische Szenarien

Die produktspezifischen Prüffälle stehen in [Kapitel 10](10-quality-requirements.md).

### 8.2.3 Review der Architektur

- Repository-Konventionen: Angular Standalone/Signals, TailwindCSS, NestJS-Module, DTO/Domain/Entity-Mapper, TypeORM-Repositories, Firebase/minFactory-Guards, Swagger-Generierung.
- Fachliche Vollständigkeit: Jahreswahl, 24 Türen, ein Textfeld mit maximal 512 Zeichen, Türchen-Datumsregeln, manuelle Statuswechsel, Bearbeitbarkeit, löschen, keine Sondervorschau; Regeln als isolierte Service-Unit-Tests mit festen Eingaben und Mocks abbilden.
- Sicherheit: Token-Entropie, Widerruf/Rotation, Caching/Referrer/Logs, Klartextdarstellung, Fremdeigentum und Kontolöschung durch gezielte Unit-Tests der jeweiligen Fachlogik abdecken.
- Transaktionen: Versions-, Status- und ARCHIVED-Sperren über Unit-Tests mit gemocktem TypeORM-Manager prüfen; keine echten Datenbank- oder Race-Testläufe voraussetzen.
- Fehlervertrag: 409 für Versionen/fachliche Regeln, 403 für Rechte, 400 für Formfehler, 404 für Shared Token, getrennte maschinenlesbare Codes.
- Keine vorgeschriebene unnötige Klassenstruktur und keine neuen Frameworks.

### 8.2.4 Konkret vor Umsetzung zu entscheiden

Die vertragliche HTTP-Semantik ist verbindlich; kleinere umsetzungsabhängige Details bleiben im späteren Implementierungsticket zu bestätigen: tatsächliche Ersteller-Routen/-DTO-Bezeichner, physische Block-Payload-Abbildung, genaue Rate-Limits, Rollout/DB_SYNCHRONIZE-Strategie und konkrete Account-Löschwiederaufnahme. Sie dürfen die beschriebenen Fachregeln nicht ändern. Dokumentations-PR implementiert keine Funktionalität.
