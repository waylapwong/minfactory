# 8. Querschnittliche Konzepte

## Inhaltsverzeichnis

- [Inhaltsverzeichnis](#inhaltsverzeichnis)
- [8.1 Sicherheit, Zugriffe und Datenschutz](#81-sicherheit-zugriffe-und-datenschutz)
  - [8.1.1 Authentifizierte Ersteller](#811-authentifizierte-ersteller)
  - [8.1.2 Freigabelink als Bearer Secret](#812-freigabelink-als-bearer-secret)
  - [8.1.3 Bedrohungsmodell und Schutz](#813-bedrohungsmodell-und-schutz)
  - [8.1.4 Account- und Gruppenlöschung](#814-account--und-gruppenlöschung)
- [8.2 Unit-Tests und Review](#82-unit-tests-und-review)
  - [8.2.1 Teststrategie](#821-teststrategie)
  - [8.2.2 Prüffälle](#822-prüffälle)
  - [8.2.3 Dokumentations-Review](#823-dokumentations-review)
  - [8.2.4 Vor Implementierung am aktuellen Code konkretisieren](#824-vor-implementierung-am-aktuellen-code-konkretisieren)

## Inhaltsverzeichnis

- [8.1 Sicherheit, Zugriffe und Datenschutz](#81-sicherheit-zugriffe-und-datenschutz)
  - [8.1.1 Authentifizierte Ersteller](#811-authentifizierte-ersteller)
    - [8.1.1.1 Freigabelink als Bearer Secret](#8111-freigabelink-als-bearer-secret)
    - [8.1.1.2 Bedrohungsmodell und Schutz](#8112-bedrohungsmodell-und-schutz)
    - [8.1.1.3 Account- und Gruppenlöschung](#8113-account--und-gruppenlöschung)
- [8.2 Unit-Tests und Review](#82-unit-tests-und-review)
  - [8.2.1 Teststrategie](#821-teststrategie)
    - [8.2.1.1 Prüffälle](#8211-prüffälle)
    - [8.2.1.2 Dokumentations-Review](#8212-dokumentations-review)
    - [8.2.1.3 Vor Implementierung am aktuellen Code konkretisieren](#8213-vor-implementierung-am-aktuellen-code-konkretisieren)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/08-crosscutting-concepts.md).

## 8.1 Sicherheit, Zugriffe und Datenschutz

> **Soll-Konzept v1.0.0** · [Übersicht](README.md)

### 8.1.1 Authentifizierte Ersteller

Vorhandene Firebase-/minFactory-Integrationen verwenden: `FirebaseGuard`, `MinFactoryUserGuard`, `AuthorizationGuard`, vorhandene `@Can()`-/Policy- und `@User()`-Konventionen. Für jede Erstelleraktion (Create/List/Get, Teilnehmerverwaltung, Status, Rotation, Delete) eigene Gruppenzugehörigkeit anhand authentifizierter **minFactory-User-ID** serverseitig prüfen. Der Gruppen-Creator bleibt Teilnehmer und ist nicht entfernbar. Ein öffentlicher Link oder eine vom Client genannte handelnde Person **verleiht keine Eigentümerrechte**.

### 8.1.2 Freigabelink als Bearer Secret

Beim Erstellen der Gruppe einen kryptografisch sicheren Token mit **mindestens 256 Bit Entropie** erzeugen; **genau einen** gültigen Token pro Gruppe. Den **aktuellen Token** wie bei der bestehenden minAdvent-Spezifikation in einer geschützten eindeutigen Datenbankspalte vorhalten, sodass der angemeldete Ersteller den bestehenden Link jederzeit wieder abrufen/kopieren kann. Das ist eine bewusst sicherheitssensible reversible Speicherung: DB-Berechtigungen und Backups besonders schützen. Nur der Ersteller darf den Token über authentifizierte Routen lesen; öffentliche Responses enthalten ihn nicht. Diese Details sind technische Sicherheitsentscheidungen, keine zusätzliche fachliche Zugangshürde.

Bei Rotation den bisher gespeicherten **Klartext-Token in `minsplit_groups.share_token` atomar durch einen neuen CSPRNG-Token ersetzen**, globale Version einmal erhöhen; nach Commit ist ausschließlich der neue Token gültig. Es existiert für v1.0.0 kein zusätzliches Token-Hash- oder Digest-Feld. Gleichzeitige Linkzugriffe/Rotationen werden im Gruppen-Transaktionskontext erneut geprüft. Öffentliche Antworten für ungültigen/rotierten/gelöschten Token: derselbe neutrale **404 GROUP_UNAVAILABLE**, ohne Gruppenexistenz zu verraten.

Token im Pfad ist geheim: HTTPS, `Referrer-Policy: no-referrer`, `Cache-Control: no-store` für tokenbasierte Antworten, keine Indexierung, keine Token in Serverlogs, URL-Logging, Tracing, Analytics, Querystrings anderer Dienste oder Client-Fehlern. Client-Speicherung der **handelnden Teilnehmer-ID** ist erlaubt; das Geheimnis selbst nicht erneut in Local/SessionStorage ablegen. Externe URLs mit `noopener noreferrer`; vorhandene CORS-/Helmet/CSP-Regeln beibehalten. Client darf keine dritte Partei mit Token im Referer kontaktieren.

### 8.1.3 Bedrohungsmodell und Schutz

Linkbesitz berechtigt **alle** phasenabhängigen öffentlichen Aktionen. Die gewählte `actorParticipantId` muss zur Gruppe gehören und aktiv sein, ist aber **unverifiziert**; jeder Linkinhaber könnte jede aktive Identität auswählen. Die Chronik dokumentiert deshalb nur die _behauptete_ handelnde Person, keinen beweissicheren Absender. Erstelleraktionen verwenden die authentifizierte Creator-ID, nicht die Personenauswahl. Einen einzelnen entfernten Benutzer allein durch Entfernen **nicht** vom Shared-Link-Zugriff aussperren; dazu ist Linkrotation für **alle** bisherigen Linkinhaber nötig.

**Rate Limiting neu einführen**, da derzeit kein bestehendes NestJS-Throttler-/Proxy-IP-Pattern vorausgesetzt werden kann: `@nestjs/throttler` in die NestJS-Anwendung integrieren und öffentliche GET-/Schreibendpunkte mit konfigurierbaren, getrennten Limits schützen. Die Client-IP ausschließlich aus der vom HTTP-Server ermittelten Remote-Adresse beziehungsweise aus Forwarded-Headern **nur bei explizit konfigurierten vertrauenswürdigen Reverse-Proxys** ableiten (`trust proxy` auf bekannte Proxy-Hops/Netze begrenzen, nicht pauschal allen Headern vertrauen). Am Eintrittsproxy untrusted `X-Forwarded-For`-Header bereinigen/überschreiben; andernfalls den Header ignorieren. Nur so lassen sich IP-Spoofing und das irrtümliche gemeinsame Limitieren aller Clients hinter demselben Proxy vermeiden. Limits für fehlgeschlagene Tokenzugriffe ebenso wie reguläre Zugriffe setzen; bei Überschreitung `429` und nach Möglichkeit `Retry-After` ausgeben. Token niemals im Klartext in Rate-Limit-Keys oder Logs verwenden; bei Bedarf nur einen nicht rückrechenbaren Digest mit serverseitigem Secret für tokenbezogene Limits benutzen. Für mehrere Serverinstanzen muss ein geteilter Throttling-Speicher vorgesehen werden; keine zusätzlichen Infrastrukturkomponenten für eine Einzelinstanz vorab verlangen. Alle Teilnehmer-IDs, Expense-/Settlement-IDs auf Gruppenzugehörigkeit kontrollieren; Verwechslungen gruppenübergreifender IDs abweisen. DTO-Whitelist, Servervalidierung für Namen, Beträge, Längen, Zustände und Versionen; nutzergenerierten Text sicher als Text rendern (keine HTML-Injektion). Loggen nur operationale Metadaten, Status-/Fehlercode, Request-ID/Laufzeit ohne Token, Beschreibungen, Teilnehmernamen und Geldhistorie.

### 8.1.4 Account- und Gruppenlöschung

Gruppenlöschung verlangt im UI ausdrückliche Bestätigung mit exaktem Gruppennamen; serverseitig in einer Transaktion Version, Owner und `confirmationName` überprüfen. Kinddaten (Participants, Expenses, Settlements, History und ggf. Remainder-Snapshots) samt Freigabetoken durch FK-Cascade bzw. gleichwertige Transaktionslöschung vollständig entfernen. Bei Löschung des minFactory-Accounts die verknüpften Gruppen in den bestehenden Löschablauf einbinden; Firebase/MySQL sind keine gemeinsame verteilte ACID-Transaktion, Teilausfälle entsprechend vorhandener Wiederaufnahme-/Idempotenzkonvention behandeln. Keine Archivierung nach endgültiger Löschung.

---

## 8.2 Unit-Tests und Review

> **Soll-Konzept v1.0.0** · [Übersicht](README.md) · [Fachliche Beispiele](../../business/minsplit/03-specific-requirements.md)

### 8.2.1 Teststrategie

Nur isolierte **Unit-Tests**, Backend mit bestehendem Jest/ts-jest, Frontend mit bestehenden Angular/Jasmine-/Karma-Mitteln; Repository, Guards, EntityManager/Transaktion, CSPRNG, Clock und API-Services über wiederverwendbare **separate Mocks**. Keine Inline-Mocks und keine für v1.0.0 geforderten API-, Integrations-, E2E-, realen DB-, Last- oder Regressionstests. Sicherheit und Nebenläufigkeitslogik im jeweiligen Service/Guard mit Mocks prüfen; keine zusätzliche Test-Infrastruktur einführen.

### 8.2.2 Prüffälle

Die produktspezifischen Prüffälle stehen in [Kapitel 10](10-quality-requirements.md).

### 8.2.3 Dokumentations-Review

- Fachliche Source of Truth vollständig geprüft: [Gruppen](../../business/minsplit/03-specific-requirements.md), [Ausgaben](../../business/minsplit/03-specific-requirements.md), [Abrechnung](../../business/minsplit/03-specific-requirements.md), [Benutzerabläufe](../../business/minsplit/03-specific-requirements.md).
- API-Authentifizierung und Swagger/Mapper-/Repository-Namensgebung anhand der aktuellen minFactory-Projektkonventionen ausrichten, nicht neue parallele Infrastruktur schaffen.
- Konsistenz: Rest-Cent werden nie in Ausgleichsplan/Salden aufgenommen; Ersatzbuchungen erhalten neue Sequenzen; nur aktive Personen erscheinen in Abrechnungsbalken; jeder bestätigte Plantransfer führt schließlich alle Salden auf null.
- Dokumentationsänderung umfasst keine lauffähige Feature-Implementierung; für einen Markdown-only-PR sind keine betroffenen ausführbaren Unit-Tests/Linter vorhanden.

### 8.2.4 Vor Implementierung am aktuellen Code konkretisieren

Die exakten Controller-/DTO-Namen und genutzten Auth-/Datenbank-Relationen, maximale Längen von Gruppenname/Beschreibung/Ausgabentitel, Tokenanzeige nach Hashspeicherung, physische Ablage des Remainder-Snapshots und die Transaktionsintegration in vorhandene Repositories sind auf Implementierungstickets zu übertragen. Diese Detailentscheidungen dürfen die in der fachlichen Dokumentation fixierten Regeln nicht ändern.
