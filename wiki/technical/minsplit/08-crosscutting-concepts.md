# 8. Querschnittliche Konzepte

## Inhaltsverzeichnis

- [8.1 Sicherheit, Zugriffe und Datenschutz](#81-sicherheit-zugriffe-und-datenschutz)
  - [8.1.1 Authentifizierte Ersteller](#811-authentifizierte-ersteller)
  - [8.1.2 Freigabelink als Bearer Secret](#812-freigabelink-als-bearer-secret)
  - [8.1.3 Bedrohungsmodell und Schutz](#813-bedrohungsmodell-und-schutz)
  - [8.1.4 Account- und Gruppenlöschung](#814-account--und-gruppenlöschung)
- [8.2 Produktspezifische Qualitätssicherung](#82-produktspezifische-qualitätssicherung)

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

Die gemeinsame [Teststrategie](../minfactory/10-quality-requirements.md) gilt. Die produktspezifischen Prüffälle stehen in [Kapitel 10](10-quality-requirements.md).
