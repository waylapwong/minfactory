# 5. Bausteinsicht

## Inhaltsverzeichnis

- [5.1 REST-API und Fehlervertrag](#51-rest-api-und-fehlervertrag)
- [5.2 Datenmodell, Integrität und Migrationen](#52-datenmodell-integrität-und-migrationen)
  - [5.2.1 Relationales Modell](#521-relationales-modell)
  - [5.2.2 Historie und Änderungen](#522-historie-und-änderungen)
  - [5.2.3 Migrationskonzept](#523-migrationskonzept)
  - [5.2.4 Offene physische Details für Implementierungstickets](#524-offene-physische-details-für-implementierungstickets)
- [5.3 Angular-Frontend und UI-Zustände](#53-angular-frontend-und-ui-zustände)
  - [5.3.1 Architektur](#531-architektur)
  - [5.3.2 Ansichten](#532-ansichten)
  - [5.3.3 Lokaler State und Konflikte](#533-lokaler-state-und-konflikte)
  - [5.3.4 Validierung/Barrierefreiheit](#534-validierungbarrierefreiheit)
- [5.4 Fachliche Bausteine im Überblick](#54-fachliche-bausteine-im-überblick)
  - [5.4.1 Frontend](#541-frontend)
  - [5.4.2 Backend](#542-backend)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/05-building-block-view.md).

## 5.1 REST-API und Fehlervertrag

Die Schnittstellenverträge sind in [Kapitel 3](03-system-scope-and-context.md#31-rest-api-und-fehlervertrag) beschrieben.

<a id="511-endpunkte"></a>
- [Endpunkte](03-system-scope-and-context.md#311-endpunkte)
<a id="512-dto-beispiele"></a>
- [DTO-Beispiele](03-system-scope-and-context.md#312-dto-beispiele)
<a id="513-validierung-und-zugriff"></a>
- [Validierung und Zugriff](03-system-scope-and-context.md#313-validierung-und-zugriff)
<a id="514-fehlervertrag"></a>
- [Fehlervertrag](03-system-scope-and-context.md#314-fehlervertrag)

## 5.2 Datenmodell, Integrität und Migrationen

> Soll-Konzept v1.0.0 · [Übersicht](README.md)

### 5.2.1 Relationales Modell

| Tabelle                 | Felder (fachlicher Kern)                                                                                                                                                                                                                             | Integrität                                                                                                                                                           |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `minsplit_groups`       | `id UUID PK`, `creator_id FK` (minFactory-User), `name`, `description NULL`, `status ACTIVE/SETTLING/CLOSED`, `version BIGINT=1`, `share_token UNIQUE`, `next_booking_sequence BIGINT=1`, `next_event_sequence BIGINT=1`, `created_at`, `updated_at` | Index `creator_id,status`; Tokenrotation atomar, genau ein gültiger Token je Gruppe                                                                                  |
| `minsplit_participants` | `id UUID PK`, `group_id FK`, `name VARCHAR(20)`, `normalized_name VARCHAR(20)`, `join_sequence BIGINT`, `is_active BOOL`, `is_creator BOOL`                                                                                                          | UNIQUE(`group_id,normalized_name`), UNIQUE(`group_id,join_sequence`); entfernte Datensätze behalten (Namen reserviert, Referenzen gültig), Ersteller immer aktiv |
| `minsplit_expenses`     | `id UUID PK`, `group_id FK`, `payer_id FK`, `title`, `amount_cents BIGINT`, `booking_sequence BIGINT`, `cancelled_at NULL`, `replacement_for_expense_id NULL`, `created_at`                                                                          | `amount_cents > 0`, UNIQUE(`group_id,booking_sequence`); stornierte Buchungen bleiben für Chronik                                                                    |
| `minsplit_settlements`  | `id UUID PK`, `group_id FK`, `position INT`, `debtor_id FK`, `creditor_id FK`, `amount_cents BIGINT`, `is_confirmed BOOL`                                                                                                                            | UNIQUE(`group_id,position`), `amount_cents > 0`; Planzeilen nach Fixierung unveränderlich, nur Bezahlstatus schaltbar                                            |
| `minsplit_history`      | `id UUID PK`, `group_id FK`, `event_sequence BIGINT`, `operation_id UUID`, `actor_participant_id FK`, `event_type`, `subject_id`, `details JSON`, `created_at`                                                                                       | UNIQUE(`group_id,event_sequence`); append-only, niemals still ändern                                                                                                 |

Gruppensnapshot der Schlussabrechnung: `total_cents`, `eligible_total_cents`, `remainder_cents`, `share_cents` in `minsplit_groups` nach Statusübergang unveränderlich speichern; die Restverteilung je Zahler in einer klar definierten `remainder_by_payer`-JSON-Struktur oder einer schlanken Kindtabelle persistieren, um die einmalige Berechnung unverändert wiedergeben zu können. Nur technische Snapshots, keine getrennt fortzuschreibenden aktuellen Salden. Für eine 0-Cent-Gruppe sind alle Summen null.

Normalisierung: `name.trim()` und anschließendes Unicode-casefolding bzw. eine äquivalente konsistente Groß-/Kleinschreibungs-Normalisierung in Service und DB-Unique-Index; die Anzeige nutzt den Originalnamen. Bei DB-Collation-unabhängigem Schlüssel muss dieselbe Normalisierung überall gelten. Namen bleiben nach Entfernung reserviert; Umbenennung auf einen Namen, den eine andere aktive oder entfernte Person besitzt, wird abgewiesen. Historische Actor- und Payer-FKs verweisen weiterhin auf ehemals aktive Personen; sie erscheinen trotzdem nicht im Live-Gruppendiagramm oder Zahlungsplan.

Gruppeninterne Reihenfolge: Der Ersteller erhält `join_sequence=1`, neue Teilnehmer monoton höhere Werte; Entfernung und Rename verändern sie nicht. Eine ebenfalls monotone `booking_sequence` legt bei gleichem Timestamp deterministisch den Rest-Cent-Träger fest; Stornos erhalten keine neue Buchungsnummer, Ersatzbuchungen dagegen immer. `event_sequence` ordnet auch viele Ereignisse derselben Transaktion zuverlässig. Alle Countervergabe unter Gruppenzeilensperre; keine Wiederverwendung.

Kontrollen: FK für Gruppenzugehörigkeit, positive Geldwerte, nichtnegative/fachlich korrekte Summen, `version >= 1`, eine Schließphase pro Gruppe, mindestens zwei aktive Personen: geeignete DB-Constraints soweit möglich, gruppenübergreifende/aggregierte Invarianten im transaktionalen Service. Bei Erstellerlöschung im bestehenden minFactory-Accountlöschpfad zugehörige Gruppen und deren Kinder vollständig entfernen. Den echten DB-User-FK an das vorhandene Modell anpassen.

### 5.2.2 Historie und Änderungen

Chronikdatensätze speichern Referenz-IDs auf Akteur/Subjekt, nicht eine zweite, später widersprüchliche Anzeigenamensquelle. Für `PARTICIPANT_RENAMED` bleiben alter und neuer Name als Ereignisdaten unverändert, während andere Einträge den aktuellen Anzeigenamen auflösen. Bei `EXPENSE_CANCELLED` und `EXPENSE_CREATED` verweisen Eventdetails auf getrennte Expense-IDs und bei Ersatz auch aufeinander. Bei `PAYMENT_CONFIRMED`/`PAYMENT_CANCELLED` wird ausschließlich der aktuelle Zahlungsstatus verändert; die Chronik zeichnet jeden Wechsel neu auf. Events existieren, solange die Gruppe existiert; nach Löschung sind sie einschließlich Tokens vollständig entfernt.

### 5.2.3 Migrationskonzept

Versionierte TypeORM-Migrationen mit Up/Down erstellen, gemäß den [plattformweiten Migrationsregeln](../minfactory/07-deployment-view.md) ohne Schema-Synchronisierung in allen Umgebungen. Indizes, FKs und passende Cascades von Gruppe zu Kindtabellen in einer kontrollierten DB-Migration vorsehen; Löschungen müssen atomar sein. Namentliche Begrenzungen, Unique-Constraints, offene Historienreferenzen und finanzielle Nichtnegativ-/Integerregeln sowohl im Service als auch dort, wo MariaDB es unterstützt, absichern. Keine bestehende minApp-Tabelle umschreiben. UTC-Zeitstempel; keine fachliche Abhängigkeit von lokaler Zeitzone. Reale Migrationen sind nicht Teil dieses Dokumentationsauftrags.

### 5.2.4 Offene physische Details für Implementierungstickets

Exakte User-FK-Spalte, konkrete MariaDB-Kollation und vorhandenes Migrationen-Deployment an bestehendem Code ausrichten; Die Freigabetoken-Spalte erlaubt dem berechtigten Ersteller das erneute Kopieren des aktuell gültigen Links; Rest-Cent-Snapshots können als einfache Spalten/JSON oder bei Bedarf als kleine separate Tabelle abgebildet werden. Keine zusätzliche Event-Sourcing-Infrastruktur: Die Chronik ist ein Audit-Read-Model, die Tabellen bleiben Source of Truth.

---

## 5.3 Angular-Frontend und UI-Zustände

> Soll-Konzept v1.0.0 · [Übersicht](README.md) · [Fachliche Benutzerabläufe](../../business/minsplit/03-specific-requirements.md)

### 5.3.1 Architektur

Das minSplit-Feature folgt der [Plattform-Bausteinsicht](../minfactory/05-building-block-view.md) und den [Frontend-Konzepten](../minfactory/08-crosscutting-concepts.md). Feature-Services halten Gruppen- und Zahlungsstände; Ersteller-, Ausgaben- und Umbuchungsdialoge verwenden Signal Forms. Ersteller-Routen sind geschützt, öffentliche `/shared/:token`-Route nicht.

### 5.3.2 Ansichten

| Ort                        | Inhalt                                                                                                                            |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Erstellergruppenübersicht  | Eigene Gruppen in ACTIVE, SETTLING, CLOSED gruppiert; 3-Punkte-Löschen nach Eingabe des exakten Gruppennamens                     |
| Übersicht (Gruppentab) | Ganz oben lokal gemerkte aktive handelnde Person, wechselbar; gruppenphasenabhängige Diagramme und Aktionen                   |
| Chronik                | Einzelereignisse neueste zuerst, dynamisch aktuelle Namen, Rename mit Alt-/Neuname, Storno/Neuverbuchung getrennt                 |
| Teilnehmer             | Aktive Personen; Ersteller kann in ACTIVE hinzufügen/umbenennen/entfernen, in SETTLING umbenennen, in CLOSED nur lesen            |
| Einstellungen          | Nur beim authentifizierten Ersteller; Link kopieren/erneuern, irreversiblen Phasenwechsel mit Warnung auslösen, dauerhaft löschen |

ACTIVE: Kreisdiagramm der tatsächlich gezahlten gültigen Ausgaben pro aktivem Zahler, gesamte gültige Ausgaben in der Mitte, darunter unverbindliche Salden je Person ohne konkreten Empfänger. Ausgaben-Modal mit Titel, beliebigem aktivem Zahler und Betrag; Storno über zugehörige Aktion. Keine Ausgleichszahlungen.

SETTLING: Statt Kreisdiagramm horizontale Saldenbalken ausschließlich aktiver Personen, linke Seite `<0` („schuldet“), rechte Seite `>0` („erhält“), Mittelpunkt 0. Ausgeklammerte Rest-Cent gehören nicht in Saldenbalken; separat Hinweis je betroffenem Zahler und Betrag. Verrechenbare Gesamtausgaben als Geldbetrag separat anzeigen. Unterhalb unveränderlicher Zahlungsplan mit allen vorgeschlagenen Positionen, sichtbarem Status OFFEN/BEZAHLT, Anzahl und Fortschritt `confirmed/total` sowie „Ausgleichszahlung erfassen“ mit Auswahl genau einer offenen Zeile. Bestätigte Zahlungen stornierbar; nach jeder erfolgreichen Aktion neu dargestellte Salden. Keine neuen Ausgaben oder Teilnehmerwechsel.

CLOSED: Letzter Stand von Salden, Plan, Zahlungsstatus, Chronik und Teilnehmern schreibgeschützt. Offene Zahlungszeilen bleiben offen. Der Ersteller darf über administrative Einstellungen Link rotieren oder Gruppe löschen; kein fachlicher Statuswechsel mehr.

### 5.3.3 Lokaler State und Konflikte

Die Personenauswahl speichert Teilnehmer-ID pro Gruppe und Browser/Endgerät lokal, nicht einen Anzeigenamen; ein beim erneuten Laden inaktiver Teilnehmer wird verworfen und die Person neu ausgewählt. Jeder mutierende Request nimmt den `expectedVersion` des zuletzt erfolgreich geladenen/gespeicherten Gruppenstands. Bei Erfolg Serverantwort mit neuer Version/Salden übernehmen, niemals lokal die Version schätzen.

Bei 409 aktuelle Daten nicht automatisch über ungespeicherte Formulare legen. Lokale Entwürfe behalten, verständlichen Dialog mit Aktion „Neu laden“ anzeigen; vor Verwerfen explizit bestätigen. Bei Netzwerkfehlern nicht blind erneut senden: Ausgang ist möglicherweise auf Server angekommen; aktuellen Stand manuell prüfen. Keine automatischen Retries oder WebSockets; andere Änderungen erscheinen beim Neuladen.

### 5.3.4 Validierung/Barrierefreiheit

Signal Forms mit Trim, Eindeutigkeit aktiver und entfernter Namensreserve (letztlich serverseitig maßgeblich), 20 Zeichen und Betrag in Euro mit maximal zwei Nachkommastellen. Client konvertiert Dezimalstring ohne Float-Rundung in Integer-Cent. Gemeinsame UI- und Barrierefreiheitsvorgaben gemäß [minDesign](../../design/README.md) und Plattform-SRS. Diagramme stellen Salden und Zahlungsstatus zusätzlich textuell bereit; die fachliche Darstellung folgt der [minSplit-SRS](../../business/minsplit/03-specific-requirements.md). Öffentliche Ansicht darf keinen globalen Auth-Guard voraussetzen.

## 5.4 Fachliche Bausteine im Überblick

Die folgende Whitebox konkretisiert die Feature-Ebene der [Plattform-Bausteinsicht](../minfactory/05-building-block-view.md). Die Bezeichnungen beschreiben logische Verantwortlichkeiten, keine zusätzlich vorgeschriebenen Klassen.

### 5.4.1 Frontend

```mermaid
flowchart TD
    E["Ersteller-Ansichten und Einstellungen"] --> S["Feature-Services und Gruppenstate"]
    G["Gruppenansichten"] --> S
    S --> A["REST-Datenzugriff / Repository"]
    A --> C["Generierter OpenAPI-Client"]
    S --> L["Lokale Teilnehmerauswahl"]
```

| Baustein | Verantwortung |
| --- | --- |
| Ersteller-Ansichten | Gruppenverwaltung, Teilnehmerpflege, Phasenwechsel und Freigabe |
| Gruppenansichten | Übersicht, Ausgaben, Salden, Zahlungsplan und Chronik |
| Feature-Services | Bestätigter Gruppenstand, Version, Lade- und Fehlerzustände, lokale Teilnehmerauswahl |
| REST-Datenzugriff | Kapselung geschützter und linkgebundener Schnittstellen |

### 5.4.2 Backend

```mermaid
flowchart TD
    E["Geschützte Ersteller-Schnittstelle"] --> S["Gruppen-Anwendungsfälle"]
    G["Öffentliche Gruppen-Schnittstelle"] --> S
    S --> D["Gruppen-Aggregat"]
    D --> B["Ausgaben- und Saldenregeln"]
    D --> Z["Abrechnungs- und Zahlungsregeln"]
    S --> P["Persistenz-Repository"]
    P --> DB[("Gruppe, Teilnehmer, Ausgaben, Zahlungen und Chronik")]
```

| Baustein | Verantwortung |
| --- | --- |
| Ersteller-Schnittstelle | Eigentümergebundene Verwaltung und administrative Aktionen |
| Gruppen-Schnittstelle | Linkgebundener Zugriff und zulässige Aktionen aktiver Teilnehmer |
| Gruppen-Anwendungsfälle | Berechtigungen, Versionsprüfung und atomare Transaktionskoordination |
| Gruppen-Aggregat | Gruppenphasen, Teilnehmerbestand und fachliche Konsistenz |
| Ausgaben- und Saldenregeln | Ganzzahlige Cent-Berechnung, Storno und Ersatzbuchung |
| Abrechnungs- und Zahlungsregeln | Rest-Cent, deterministischer Zahlungsplan und Zahlungsstatus |
| Persistenz-Repository | Gemeinsames Speichern der Änderung, Version und Chronikereignisse |

Die konkreten Schnittstellen, Datenmodelle und Frontend-Vorgaben stehen in den vorangehenden Abschnitten; offene technische Festlegungen bleiben unverändert.
