# 8. Querschnittliche Konzepte

## Inhaltsverzeichnis

- [8.1 Sicherheit und Datenschutz](#81-sicherheit-und-datenschutz)
  - [8.1.1 Authentifizierte Ersteller](#811-authentifizierte-ersteller)
  - [8.1.2 Öffentliche Empfängerlinks](#812-öffentliche-empfängerlinks)
  - [8.1.3 Abwehrmaßnahmen und Eingaben](#813-abwehrmaßnahmen-und-eingaben)
  - [8.1.4 Accountlöschung](#814-accountlöschung)
  - [8.1.5 Sicherheits-Unit-Tests](#815-sicherheits-unit-tests)
- [8.2 Produktspezifische Qualitätssicherung](#82-produktspezifische-qualitätssicherung)
- [8.3 Transaktionen und Konsistenz](#83-transaktionen-und-konsistenz)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/08-crosscutting-concepts.md).

## 8.1 Sicherheit und Datenschutz

### 8.1.1 Authentifizierte Ersteller

Erstelleraktionen folgen MINFACTORY-ADR-008 und MINFACTORY-ADR-009. Nur eigene Kalender sind verwaltbar; fremde private und unbekannte Kalender liefern denselben neutralen 404 gemäß MINFACTORY-ADR-013. Eigentümerfilter gelten auch für Listen.

Der letzte Türchen-Öffnungszeitpunkt ist ein owner-only Verhaltensdatum und wird ausschließlich über die authentifizierte Kalenderverwaltung bereitgestellt. Shared-Responses enthalten ihn nicht. Gespeichert wird nur der letzte Zeitpunkt; beim Schließen des Türchens wird er gelöscht, und die Kaskadenlöschung des Kalenders entfernt ihn ebenfalls. Bestands-Türchen ohne Zeitpunkt bleiben NULL, ohne einen Wert aus anderen Daten abzuleiten.

### 8.1.2 Öffentliche Empfängerlinks

Freigabetoken folgen MINFACTORY-ADR-017 und dem Kalenderlebenszyklus (MINADVENT-ADR-010). Pro Kalender höchstens ein aktiver Token; keine Tokenhistorie.

Der Token im URL-Pfad berechtigt seinen Inhaber zur Empfängeransicht und zulässigen Türchenaktionen. Der Empfängername ist kein Identitätsnachweis. Schutz von Freigabelinks, Cache, Referrer und Telemetrie gemäß [Plattformkonzepten](../minfactory/08-crosscutting-concepts.md); keine zusätzliche Tokenpersistenz im Browser.

Widerruf muss den Token **sofort atomar** invalidieren. In `ARCHIVED` bleiben Token und Link gültig; Widerruf, Wiederveröffentlichung und Rotation sind bis zum Wiederherstellen gesperrt. Archivieren und Wiederherstellen ändern den Token nicht. Widerruf oder Löschung liefern auf dem alten Link einheitlich **404** mit neutralem Text „Dieser Adventskalender ist nicht verfügbar.“ Keine Unterscheidung unbekannt/widerrufen/gelöscht, keine Existenzlecks. Empfängerzugriff niemals durch globalen Firebase-Guard blockieren.

### 8.1.3 Abwehrmaßnahmen und Eingaben

- Gemeinsamen Rate-Limiting-Mechanismus für Shared GET/PUT nutzen; strengere Limits bei Bedarf.
- Jedes Türchen speichert einen einfachen Text von höchstens 512 Zeichen, keine HTML-Inhalte. Inhalte bei der Darstellung als Text behandeln; Angulars Standard-Sanitization nicht durch generelles Bypass-Trust aushebeln.
- Textlänge serverseitig durchsetzen. Bestehende formatierte Texte während der Migration in Klartext mit Zeilenumbrüchen umwandeln, nicht als HTML interpretieren.
- Ersteller- und Empfängerzugriff getrennt autorisieren; gemeinsame Origin- und Validierungsregeln gelten.
- Für PUTs, Linkänderungen und Statuswechsel globale Version und Kalenderstatus in **derselben DB-Transaktion** unter geeigneter Sperre prüfen. Archivierung und Erstöffnung dürfen nicht gleichzeitig beide mit veralteten Voraussetzungen durchgehen.

### 8.1.4 Accountlöschung

Der gemeinsame Accountlöschprozess gemäß MINFACTORY-ADR-010 entfernt sämtliche eigenen Kalender, Türchen, Freigabetokens und Fortschrittszustände vollständig. Alte Links bleiben ungültig; geöffnete Türchen werden nicht wiederhergestellt.

### 8.1.5 Sicherheits-Unit-Tests

Kalenderspezifische Sicherheitsprüfungen: Eigentümerfilter, neutrale Fehler, Tokenrotation/Widerruf, Klartextdarstellung, Schutz von Inhalten und Tokens sowie vollständige Löschung bei simuliertem Teilausfall. Die gemeinsame Teststrategie gilt; siehe [Kapitel 10](10-quality-requirements.md).

## 8.2 Produktspezifische Qualitätssicherung

Die gemeinsame [Teststrategie](../minfactory/08-crosscutting-concepts.md#812-teststrategie-und-codequalität) gilt. Die produktspezifischen Prüffälle stehen in [Kapitel 10](10-quality-requirements.md).

## 8.3 Transaktionen und Konsistenz

Alle mutierenden Requests werden gegen den einen Kalender-Aggregatzustand serialisiert (Kalenderzeile per `SELECT ... FOR UPDATE` in einer MariaDB/TypeORM-Transaktion). Nach Autorisierung und Tokenprüfung erfolgt die erwartete Versionskontrolle vor fachlichen Zustandsverletzungen. Veraltete Versionen liefern ohne Seiteneffekt `409 VERSION_CONFLICT`, auch bei einem PUT auf bereits `OPENED`. Danach wird der aktuelle Status geprüft: Änderungen an einem `ARCHIVED`-Kalender liefern `409 CALENDAR_ARCHIVED`; ungültige Statuswechsel liefern `409 INVALID_STATUS_TRANSITION`. Erlaubte Statuswechsel erhöhen die Version genau einmal. Löschen bleibt in jedem Zustand möglich.

Eine Shared-GET-Abfrage akzeptiert `PUBLISHED` und `ARCHIVED`. Eine Türchen-Erstöffnung prüft die Version und lehnt `ARCHIVED` mit `409 CALENDAR_ARCHIVED` ab. `OPENED`-Inhalte bleiben über GET verfügbar. Widerruf setzt `activeToken` auf NULL und Status auf `DRAFT` atomar; dadurch kann ein parallel laufender PUT nicht mit einem teilweise gültigen Link fortfahren.
