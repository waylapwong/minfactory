# 9. Architekturentscheidungen

## Inhaltsverzeichnis

- [9.1 MINSPLIT-ADR-002 – Ersteller- und Linkzugriff](#91-minsplit-adr-002--ersteller--und-linkzugriff)
- [9.2 MINSPLIT-ADR-003 – Persistenzmodell](#92-minsplit-adr-003--persistenzmodell)
- [9.3 MINSPLIT-ADR-004 – Gruppenversion](#93-minsplit-adr-004--gruppenversion)
- [9.4 MINSPLIT-ADR-006 – Gruppenphasen](#94-minsplit-adr-006--gruppenphasen)
- [9.5 MINSPLIT-ADR-007 – Ausgabenmodell](#95-minsplit-adr-007--ausgabenmodell)
- [9.6 MINSPLIT-ADR-008 – Teilnehmerentfernung](#96-minsplit-adr-008--teilnehmerentfernung)
- [9.7 MINSPLIT-ADR-009 – Schlussabrechnung](#97-minsplit-adr-009--schlussabrechnung)
- [9.8 MINSPLIT-ADR-010 – Chronik](#98-minsplit-adr-010--chronik)
- [9.9 MINSPLIT-ADR-011 – Kommunikation](#99-minsplit-adr-011--kommunikation)
- [9.10 Weiterführende Kapitel](#910-weiterführende-kapitel)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/09-architecture-decisions.md).

> **Geplanter Soll-Zustand; nicht als bereits implementiert zu verstehen.** Verbindliche Fachbasis: [minSplit fachlich](../../business/minsplit/README.md) und die dort verlinkten Detailseiten. Dokumentationsauftrag: [#202](https://github.com/waylapwong/minfactory/issues/202). Der Produktumfang entspricht dem fachlich definierten Gesamtumfang, unabhängig von der späteren Aufteilung auf Entwicklungs-Milestones bis v0.5.0.

Begründungen und Konsequenzen ergeben sich aus den dokumentierten fachlichen Anforderungen und Architekturverträgen.

Gemeinsame Architekturentscheidungen gelten gemäß [Plattform-ADRs](../minfactory/09-architecture-decisions.md); ersatzlos entfallene redundante ADR-Kennungen werden nicht erneut vergeben.

## 9.1 MINSPLIT-ADR-002 – Ersteller- und Linkzugriff

**Kontext:** Erstellerrechte und linkgebundene Teilnahme besitzen unterschiedliche Berechtigungen.

**Entscheidung:** Firebase/minFactory-Login und Eigentümerprüfung nur für Ersteller-Routen; öffentliche Gruppen-Routen ausschließlich über einen geheimen gemeinsamen Link. Die gewählte handelnde Person ist **keine Authentifizierung**.

**Begründung:** Erstellerrechte und linkgebundene Teilnahme sind fachlich verschiedene Zugriffsarten.

**Konsequenzen:** Die lokal gewählte handelnde Person ist keine authentifizierte Identität.

## 9.2 MINSPLIT-ADR-003 – Persistenzmodell

**Kontext:** Gruppendaten und unveränderliche Chronik haben unterschiedliche Verantwortlichkeiten.

**Entscheidung:** Persistenz gemäß MINFACTORY-ADR-014 mit fünf Kernressourcen: Gruppe, Teilnehmer, Ausgabe, fixierte Ausgleichszahlung, **append-only Chronik**.

**Begründung:** Die Chronik ist ein eigenständiges unveränderliches Lesemodell; der Gruppenbestand bleibt fachliche Datenquelle.

**Konsequenzen:** Gruppenlöschung umfasst alle zugehörigen Ressourcen.

## 9.3 MINSPLIT-ADR-004 – Gruppenversion

**Kontext:** Änderungen an Teilnehmern, Ausgaben, Zahlungsplan und Chronik betreffen dieselbe Konsistenzgrenze.

**Entscheidung:** **Eine globale Gruppen-Version, initial 1**: jeder mutierende Request verlangt `expectedVersion`; ein erfolgreicher Vorgang erhöht sie **einmal**, auch wenn er mehrere Ausgaben und Chronikeinträge betrifft.

**Begründung:** Teilnehmer, Ausgaben, Zahlungsplan und Chronik gehören zur gleichen Konsistenzgrenze.

**Konsequenzen:** Auch mehrteilige Änderungen erhöhen die Gruppenversion nur einmal.

## 9.4 MINSPLIT-ADR-006 – Gruppenphasen

**Kontext:** Die Abrechnung fixiert nach fachlicher Vorgabe einmalig einen Zahlungsplan.

**Entscheidung:** Statusautomat `ACTIVE → SETTLING → CLOSED`; Übergänge nur vorwärts. In `CLOSED` bleiben sämtliche fachlichen Daten unveränderlich; der Ersteller darf weiterhin den Freigabelink erneuern oder die Gruppe löschen.

**Begründung:** Die SRS definiert die Abrechnung als einmalig fixierten Vorgang.

**Konsequenzen:** Der geschlossene Gruppenstand bleibt lesbar; administrative Linkrotation und Löschung bleiben zulässig.

## 9.5 MINSPLIT-ADR-007 – Ausgabenmodell

**Kontext:** Nachvollziehbare Stornos und eine eindeutige Buchungsreihenfolge sind für die Rest-Cent-Zuordnung erforderlich.

**Entscheidung:** Storno statt Editieren; gruppenweit eindeutige fortlaufende Buchungsnummer. Geldbeträge gemäß Plattformvertrag in Integer-Cent.

**Begründung:** Stornos und Buchungsreihenfolge sind für die nachvollziehbare Rest-Cent-Zuordnung erforderlich.

**Konsequenzen:** Originalbuchungen bleiben historisch erhalten; Ersatzbuchungen erhalten neue Nummern.

## 9.6 MINSPLIT-ADR-008 – Teilnehmerentfernung

**Kontext:** Entfernte Teilnehmer erhalten keine weiteren Zahlungsansprüche; gültige Auslagen müssen entsprechend den Fachregeln behandelt werden.

**Entscheidung:** Beim Entfernen einer Person werden ihre gültigen Ausgaben **atomar storniert und auf einen verbleibenden Ersatz neu erfasst**; ehemalige Teilnehmer erhalten in minSplit keine weiteren Zahlungsansprüche.

**Begründung:** Entfernte Teilnehmer erhalten keine weiteren Zahlungsansprüche.

**Konsequenzen:** Storno, Ersatzbuchung, Teilnehmerstatus und Chronik werden gemeinsam geändert.

## 9.7 MINSPLIT-ADR-009 – Schlussabrechnung

**Kontext:** Dieselben Abrechnungsdaten müssen stets denselben Zahlungsplan ergeben.

**Entscheidung:** Einmalige centgenaue Schlussabrechnung mit ausgenommenen Rest-Cent und nach Beitrittsreihenfolge deterministisch festgelegtem Zahlungsplan.

**Begründung:** Die Abrechnung soll aus denselben Eingabedaten stets denselben Zahlungsplan erzeugen.

**Konsequenzen:** Rest-Cent bleiben außerhalb der verrechenbaren Summe; der Plan bleibt nach Fixierung unverändert.

## 9.8 MINSPLIT-ADR-010 – Chronik

**Kontext:** Historische Aktionen müssen nachvollziehbar bleiben, ohne eine zweite veränderliche Namensquelle zu führen.

**Entscheidung:** Die Chronik besteht aus unveränderlichen Einzelereignissen mit stabilen Referenzen; aktuelle Teilnehmernamen werden dynamisch angezeigt, Umbenennungen bleiben als Alt-/Neu-Ereignis erhalten.

**Begründung:** Die Chronik soll Änderungen nachvollziehbar darstellen, ohne eine zweite veränderliche Namensquelle zu führen.

**Konsequenzen:** Umbenennungen speichern Alt-/Neunamen; sonstige Einträge referenzieren stabile Teilnehmer-IDs.

## 9.9 MINSPLIT-ADR-011 – Kommunikation

**Kontext:** Fremde Änderungen werden nach dem fachlichen Modell erst beim Neuladen sichtbar.

**Entscheidung:** Gruppenverwaltung und Abrechnung ausschließlich über REST, ohne WebSockets. Fremde Änderungen erscheinen beim Neuladen.

**Begründung:** Fremde Änderungen werden nach dem bestehenden fachlichen Modell erst beim Neuladen sichtbar.

**Konsequenzen:** Keine Echtzeitverbindung für Gruppen erforderlich.

## 9.10 Weiterführende Kapitel

- [Architektur, Gruppenphasen und Transaktionen](04-solution-strategy.md)
- [Datenbank, Integrität und Migrationen](05-building-block-view.md)
- [REST-API und Fehlervertrag](05-building-block-view.md)
- [Angular-Frontend und Visualisierungen](05-building-block-view.md)
- [Sicherheit, Freigabelinks und Datenschutz](08-crosscutting-concepts.md)
- [Unit-Tests, Rechenbeispiele und Review](08-crosscutting-concepts.md)

**Nicht Bestandteil von #202:** Featurecode, echte Migrationen, generierte Clients oder API-/Integrations-/E2E-Tests.
