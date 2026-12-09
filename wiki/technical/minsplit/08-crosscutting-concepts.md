# 8. Querschnittliche Konzepte

## Inhaltsverzeichnis

- [8.1 Sicherheit, Zugriffe und Datenschutz](#81-sicherheit-zugriffe-und-datenschutz)
  - [8.1.1 Authentifizierte Ersteller](#811-authentifizierte-ersteller)
  - [8.1.2 Freigabelink als Bearer Secret](#812-freigabelink-als-bearer-secret)
  - [8.1.3 Bedrohungsmodell und Schutz](#813-bedrohungsmodell-und-schutz)
  - [8.1.4 Account- und Gruppenlöschung](#814-account--und-gruppenlöschung)
- [8.2 Produktspezifische Qualitätssicherung](#82-produktspezifische-qualitätssicherung)
- [8.3 Transaktionen und Konsistenz](#83-transaktionen-und-konsistenz)
- [8.4 Chronik](#84-chronik)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/08-crosscutting-concepts.md).

## 8.1 Sicherheit, Zugriffe und Datenschutz

### 8.1.1 Authentifizierte Ersteller

Erstellerzugriffe folgen MINFACTORY-ADR-008 und MINFACTORY-ADR-009. Für jede Erstelleraktion (Create/List/Get, Teilnehmerverwaltung, Status, Rotation, Delete) eigene Gruppenzugehörigkeit anhand authentifizierter **minFactory-User-ID** serverseitig prüfen. Der Gruppen-Creator bleibt Teilnehmer und ist nicht entfernbar. Ein öffentlicher Link oder eine vom Client genannte handelnde Person **verleiht keine Eigentümerrechte**.

### 8.1.2 Freigabelink als Bearer Secret

Beim Erstellen der Gruppe einen Freigabetoken gemäß MINFACTORY-ADR-017 erzeugen; genau einen gültigen Token pro Gruppe. Nur der authentifizierte Ersteller darf den aktuellen Token erneut abrufen oder kopieren; öffentliche Responses enthalten ihn nicht.

Bei Rotation den bisher gespeicherten **Klartext-Token in `minsplit_groups.share_token` atomar durch einen neuen UUID-v4-Freigabetoken ersetzen**, globale Version einmal erhöhen; nach Commit ist ausschließlich der neue Token gültig. Es existiert für v1.0.0 kein zusätzliches Token-Hash- oder Digest-Feld. Gleichzeitige Linkzugriffe/Rotationen werden im Gruppen-Transaktionskontext erneut geprüft. Öffentliche Antworten für ungültigen/rotierten/gelöschten Token: derselbe neutrale **404 GROUP_UNAVAILABLE**, ohne Gruppenexistenz zu verraten.

Schutz des geheimen URL-Pfads gemäß [Plattformkonzepten](../minfactory/08-crosscutting-concepts.md). Nur die handelnde Teilnehmer-ID darf lokal gespeichert werden, nicht zusätzlich der Freigabetoken.

### 8.1.3 Bedrohungsmodell und Schutz

Linkbesitz berechtigt **alle** phasenabhängigen öffentlichen Aktionen. Die gewählte `actorParticipantId` muss zur Gruppe gehören und aktiv sein, ist aber **unverifiziert**; jeder Linkinhaber könnte jede aktive Identität auswählen. Die Chronik dokumentiert deshalb nur die _behauptete_ handelnde Person, keinen beweissicheren Absender. Erstelleraktionen verwenden die authentifizierte Creator-ID, nicht die Personenauswahl. Einen einzelnen entfernten Benutzer allein durch Entfernen **nicht** vom Shared-Link-Zugriff aussperren; dazu ist Linkrotation für **alle** bisherigen Linkinhaber nötig.

Gemeinsames Rate Limiting für öffentliche Lese- und Schreibzugriffe einschließlich ungültiger Tokenzugriffe; strengere Limits bei Bedarf. Alle Teilnehmer-IDs, Expense-/Settlement-IDs auf Gruppenzugehörigkeit kontrollieren; Verwechslungen gruppenübergreifender IDs abweisen. Gemeinsame Validierungs- und Loggingregeln gelten. Insbesondere keine Beschreibungen, Teilnehmernamen oder Geldhistorie in technischen Logs.

### 8.1.4 Account- und Gruppenlöschung

Gruppenlöschung verlangt im UI ausdrückliche Bestätigung mit exaktem Gruppennamen; serverseitig in einer Transaktion Version, Owner und `confirmationName` überprüfen. Kinddaten (Participants, Expenses, Settlements, History und ggf. Remainder-Snapshots) samt Freigabetoken durch FK-Cascade bzw. gleichwertige Transaktionslöschung vollständig entfernen. Der gemeinsame Accountlöschprozess gemäß MINFACTORY-ADR-010 entfernt alle eigenen Gruppen einschließlich ihrer Kinddaten. Keine Archivierung nach endgültiger Löschung.

## 8.2 Produktspezifische Qualitätssicherung

Die gemeinsame [Teststrategie](../minfactory/08-crosscutting-concepts.md#812-teststrategie-und-codequalität) gilt. Die produktspezifischen Prüffälle stehen in [Kapitel 10](10-quality-requirements.md).

## 8.3 Transaktionen und Konsistenz

`group.version` beginnt nach Create bei 1. Jeder erfolgreiche tatsächlich zustandsändernde Request verlangt `expectedVersion` und erhöht die Version exakt einmal. Dazu gehören Statuswechsel, Hinzufügen/Umbenennen/Entfernen, einzelne Ausgabenaktionen, Zahlungsbestätigung/-storno, Linkrotation und Löschung (bei Löschung keine fortbestehende Ressource/Version). Reine GETs und lokale Personenauswahl sind keine Mutationen. Fehlgeschlagene oder wegen fachlicher Konflikte abgelehnte Requests ändern nichts.

Einzelner transaktionaler Ablauf für alle Gruppenmutationen:

1. Anonymen Token bzw. authentifizierten Nutzer identifizieren; für Ersteller Owner-Berechtigung, für öffentliche Änderungen eine aktive handelnde Teilnehmer-ID prüfen.
2. Innerhalb einer MariaDB/TypeORM-Transaktion die Gruppenzeile über `SELECT ... FOR UPDATE` sperren und Token/Eigentümerschaft erneut prüfen (besonders relevant bei Linkrotation).
3. Zuerst `expectedVersion` mit gespeicherter Version vergleichen, dann Status-, Ressourcen- und Geschäftsregeln; bei Konflikt Transaktion abbrechen.
4. Gesamte Änderung, zugehörige Einzel-Chronikereignisse und genau eine Versionsinkrementierung schreiben. Erst danach committen; erfolgreiche Response liefert neue Version.
5. Parallele Anfragen treffen nach dem Sperren auf die inzwischen aktualisierte Version und werden mit `409 VERSION_CONFLICT` abgelehnt, nicht stillschweigend wiederholt. Gesperrte/gelöschte Tokens ergeben neutralen 404.

Teilnehmerentfernung: Gruppe sperren; Mindestzahl und Ersatzvalidität prüfen; alle gültigen Ausgaben des Entfernten stabil sortiert laden; jedes Original stornieren und mit neuem `bookingSequence` für den Ersatz neu erfassen; jeweils gesonderte Chronik-Ereignisse erzeugen; Teilnehmer inaktiv setzen; Gruppenversion nur einmal erhöhen. Bei irgendeinem Fehler vollständiger Rollback, niemals Teilübertragung. Die historischen Buchungen bleiben in der Chronik; die Verteilung wird über die nun aktiven Teilnehmer neu abgeleitet. Private Auslagen zwischen dem Entfernten und Ersatz werden nicht modelliert.

## 8.4 Chronik

Jede erfolgreiche fachliche Änderung erzeugt ein oder mehrere append-only Ereignisse: Gruppe erstellt, Teilnehmer angelegt/umbenannt/entfernt, Ausgabe erfasst/storniert, die individuellen Umbuchungen, Statuswechsel, Zahlung bestätigt/storniert, Link erneuert. Für die Teilnehmerentfernung entstehen mehrere Ereignisse innerhalb derselben Transaktion mit gemeinsamer `operationId`, eindeutig geordnet durch `eventSequence`. Keine nachträglichen Änderungen historischer Ereignisse; Namensfelder werden beim Lesen über stabile Teilnehmer-IDs dynamisch aufgelöst. Beim Rename speichert das Ereignis selbst die alten und neuen Namen als historischen Sachverhalt. Alle Einträge neueste zuerst; Gruppenlöschung löscht auch Chronik. Änderungen der lokal gewählten Person und bloße Lesezugriffe werden nicht protokolliert.
