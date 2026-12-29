# 9. Architekturentscheidungen

## Inhaltsverzeichnis

- [9.1 MINRPS-ADR-001 – Persistenz und Betrieb](#91-minrps-adr-001--persistenz-und-betrieb)
- [9.2 MINRPS-ADR-002 – Autorität und Regeln](#92-minrps-adr-002--autorität-und-regeln)
- [9.3 MINRPS-ADR-003 – Nebenläufigkeit](#93-minrps-adr-003--nebenläufigkeit)
- [9.4 MINRPS-ADR-004 – Namensintegrität](#94-minrps-adr-004--namensintegrität)
- [9.5 MINRPS-ADR-005 – Kommunikation](#95-minrps-adr-005--kommunikation)
- [9.6 MINRPS-ADR-006 – Geheimhaltung](#96-minrps-adr-006--geheimhaltung)
- [9.7 MINRPS-ADR-007 – Rundensteuerung](#97-minrps-adr-007--rundensteuerung)
- [9.8 MINRPS-ADR-008 – Command-Fehler](#98-minrps-adr-008--command-fehler)
- [9.9 MINRPS-ADR-009 – Verbindung und Identität](#99-minrps-adr-009--verbindung-und-identität)
- [9.10 MINRPS-ADR-010 – Fehler- und Schnittstellenverträge](#910-minrps-adr-010--fehler--und-schnittstellenverträge)
- [9.11 MINRPS-ADR-011 – Singleplayer](#911-minrps-adr-011--singleplayer)
- [9.12 MINRPS-ADR-012 – Frontend-State](#912-minrps-adr-012--frontend-state)
- [9.13 MINRPS-ADR-013 – REST-Übersicht](#913-minrps-adr-013--rest-übersicht)
- [9.14 MINRPS-ADR-014 – Sicherheit und Logging](#914-minrps-adr-014--sicherheit-und-logging)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/09-architecture-decisions.md).

Die abgestimmten Entscheidungen gelten für die Zielarchitektur. Offene Festlegungen stehen in [Kapitel 11](11-risks-and-technical-debt.md). Begründungen ergeben sich aus der [minRPS-SRS](../../business/minrps/README.md) und den Architekturverträgen der Plattform.

Gemeinsame Architekturentscheidungen gelten gemäß [Plattform-ADRs](../minfactory/09-architecture-decisions.md); ersatzlos entfallene redundante ADR-Kennungen werden nicht erneut vergeben.

## 9.1 MINRPS-ADR-001 – Persistenz und Betrieb

**Kontext:** Spielmetadaten und laufende Begegnungen besitzen unterschiedliche fachliche Lebensdauern.

**Entscheidung:** Spielmetadaten dauerhaft speichern; Matches ausschließlich flüchtig, bei erstem gültigem Join erzeugen und bei null Teilnehmern entfernen. Gemeinsame Betriebsregeln siehe MINFACTORY-ADR-016 und MINFACTORY-ADR-018.

**Begründung:** Spielidentität und Begegnung haben unterschiedliche fachliche Lebensdauern.

**Konsequenzen:** Kein Redis, kein Restore von Begegnungen; Betriebsrandbedingung

## 9.2 MINRPS-ADR-002 – Autorität und Regeln

**Kontext:** Verspätete Aktionen müssen eindeutig von gültigen Aktionen einer laufenden Begegnung unterschieden werden.

**Entscheidung:** Explizite Begegnungsphase, Begegnungs-ID und Rundennummer; gemeinsame reine serverseitige Ergebnisregel für Singleplayer und Multiplayer.

**Begründung:** Begegnungs- und Rundenidentitäten unterscheiden gültige Aktionen von verspäteten Aktionen.

**Konsequenzen:** Alte Aktionen abweisen; Frontend nur Darstellung und Eingabe

## 9.3 MINRPS-ADR-003 – Nebenläufigkeit

**Kontext:** Beitritt, Löschung und Spielaktionen konkurrieren um denselben Spielzustand.

**Entscheidung:** Kritische asynchrone Abläufe durch gemeinsame Sperre pro Spiel-ID serialisieren; synchrone Domain-Mutationen und geordnete Zustellung. Keine Ressourcenversionierung: atomare Existenz-/Belegungsprüfung genügt gemäß MINFACTORY-ADR-015. Spiel-ID-Sperre mit nativen Promises umfasst sämtliche Mutationen und Sync; Verbindungskontext verhindert konkurrierenden Join. Geordnete Veröffentlichung siehe Kapitel 6.

**Begründung:** Join, Löschung und Spielaktionen konkurrieren um denselben Spielzustand.

**Konsequenzen:** Keine globale Sperre; keine verteilte Konsistenz; Versandordnung explizit sicherstellen

## 9.4 MINRPS-ADR-004 – Namensintegrität

**Kontext:** Spielnamen müssen auch bei konkurrierender Erstellung eindeutig bleiben.

**Entscheidung:** Bestehende Namen unverändert erhalten. Neue Namen vor der Längenvalidierung im Frontend und erneut im Backend mit `trim()` an den Rändern bereinigen; Zeichenvorrat gemäß MINFACTORY-REQ-092 prüfen und innere Leerzeichen erhalten. Persistente Eindeutigkeit atomar durch einen Unique-Constraint auf `VARCHAR(64)` unter den Datenbank- und Tabellenvorgaben durchsetzen; keine spaltenspezifischen Zeichensatz- oder Vergleichs-Overrides verwenden. Die bereits ausgeführte Migration bleibt unverändert; eine neue Migration stellt die Standardvorgaben wieder her, ohne Bestandsnamen zu ändern, siehe Kapitel 8/11.

**Begründung:** Die fachliche Namenseindeutigkeit muss auch bei konkurrierender Erstellung gelten.

**Konsequenzen:** Die Datenbank-Standardsemantik bestimmt, welche Namen gleich sind; entsprechende Duplikate werden durch den Index atomar abgewiesen. Case-insensitive Namenssuche bleibt davon unabhängig.

## 9.5 MINRPS-ADR-005 – Kommunikation

**Kontext:** Die Spielverwaltung benötigt keine laufende Echtzeitteilnahme; Spielaktionen benötigen einen geordneten Zustandspfad.

**Entscheidung:** REST für Verwaltung und Singleplayer, Socket.IO für aktive Teilnahme. Vollständige empfängerbezogene Snapshots über Service-lokalen read-only Observable statt globalem Eventbus. Join/Sync mit Snapshot im ACK; reguläre Events gemäß Kapitel 3/6.

**Begründung:** Verwaltung benötigt keine laufende Echtzeitteilnahme; ein geordneter Zustandspfad vermeidet getrennte Update-Logik.

**Konsequenzen:** Ein konsistenter Zustandsfluss; vollständige Snapshots verursachen Übertragungsaufwand

## 9.6 MINRPS-ADR-006 – Geheimhaltung

**Kontext:** Die gewählten Gesten unterliegen rollen- und phasenabhängigen Sichtbarkeitsregeln.

**Entscheidung:** Eigener Projektionsservice statt Maskierung einzelner Eventpfade

**Begründung:** Alle Ausgabewege müssen dieselben Sichtbarkeitsregeln anwenden.

**Konsequenzen:** Jede Zustandsausgabe muss Projektion durchlaufen

## 9.7 MINRPS-ADR-007 – Rundensteuerung

**Kontext:** Die verbindliche Ergebnisphase darf nicht von einem Client-Timer abhängen.

**Entscheidung:** Service besitzt Ergebnis-Timer; Serverübergang statt Client-Timer oder Restzeit im Multiplayer

**Begründung:** Die Ergebnisphase ist serverseitig verbindlich und darf nicht durch Client-Timer entschieden werden.

**Konsequenzen:** Maximal ein Timer pro Spiel; Netzwerkverzögerungen beeinflussen sichtbare Dauer

## 9.8 MINRPS-ADR-008 – Command-Fehler

**Kontext:** Ein unklarer Aktionsausgang muss geklärt werden können, ohne die bestehende Teilnahme unbeabsichtigt zu beenden.

**Entscheidung:** Bei fehlgeschlagenem manuellem Sync bleibt die Teilnahme erhalten und Mutationen bleiben gesperrt. Gemeinsame Fehlerklärung und Timeout gemäß Plattformvertrag; jede serverseitige Play-Ablehnung erfordert manuelle Zustandsabfrage.

**Begründung:** Ein fehlgeschlagener Sync darf die bestehende Teilnahme nicht unbeabsichtigt beenden.

**Konsequenzen:** Nur erfolgreicher aktueller manueller Sync-ACK mit Snapshot entsperrt Aktionen; reguläre Snapshots bleiben sichtbar; Verlassen bleibt möglich

## 9.9 MINRPS-ADR-009 – Verbindung und Identität

**Kontext:** Die Teilnahme ist verbindungsbezogen; Transportmitgliedschaft und fachliche Rollen sind getrennt.

**Entscheidung:** UUID pro Socket; native Rooms und typisiertes socket.data gemäß MINFACTORY-ADR-011. Disconnect statt Leave; nur Join enthält Spiel-ID, keine Client-Akteur-ID. Fehlgeschlagener Join baut Verbindung nach vollständiger Bereinigung ab. Pro Socket höchstens ein laufender Join. Plattform-Auth-Kontext unabhängig aktualisieren; Zugriff vor Commands und geschützter Ausgabe prüfen.

**Begründung:** Transportmitgliedschaft und fachliche Rollen bleiben getrennt; die Teilnahme ist verbindungsbezogen.

**Konsequenzen:** Einfacher Lifecycle und serverseitige Autorisierung; Retry beginnt als neuer Zuschauer; entspricht den gemeinsamen Socket.IO-Konventionen gemäß MINFACTORY-ADR-011

## 9.10 MINRPS-ADR-010 – Fehler- und Schnittstellenverträge

**Kontext:** REST- und Socket.IO-Schnittstellen benötigen ihre jeweiligen Fehler- und Datenverträge.

**Entscheidung:** Getrennte Socket-Typen und isolierte Vertragstests statt Shared-Package oder AsyncAPI; verbindliche Namen, Payloads und Fehler in Kapitel 3. Ausschließlich isolierte Unit-Tests, keine manuellen technischen Integrationsprüfungen (Abweichung gemäß Kapitel 8/11). Gemeinsame Validierungs- und Fehlerverträge gelten.

**Begründung:** Die REST- und Socket-Verträge haben unterschiedliche Transportformen; eine zusätzliche gemeinsame Infrastruktur ist nicht erforderlich.

**Konsequenzen:** Vertrag muss beidseitig gepflegt werden; kein manuelles Editieren generierter REST-Dateien

## 9.11 MINRPS-ADR-011 – Singleplayer

**Kontext:** Singleplayer benötigt serverseitige Spielregeln, aber keine dauerhafte Begegnungspersistenz.

**Entscheidung:** Zustandslose REST-Ergebnisberechnung; lokale Begegnungs-, Runden- und Versuchsidentität und Ergebnisphase; manuelle Verfügbarkeitsprüfung über öffentlichen GET /health ohne DB.

**Begründung:** Singleplayer benötigt keine serverseitige Begegnungspersistenz.

**Konsequenzen:** Keine persistenten Sessions, kein Polling, keine automatische Wiederholung; jede serverseitige Spielzugablehnung erfordert manuelle Verfügbarkeitsprüfung; unbekannte Runde verwerfen

## 9.12 MINRPS-ADR-012 – Frontend-State

**Kontext:** Die Spielübersicht und der laufende Spielzustand besitzen unterschiedliche Lebensdauern im Frontend.

**Entscheidung:** Root-Services mit explizitem Reset, getrennte Verbindungs-, Spiel- und Aktionszustände, lokale unbestätigte Geste, keine optimistischen Mutationen, computed ViewModels; lokale Filter/Sortierung auf vollständiger Liste; vorhandener Guard plus beforeunload.

**Begründung:** Die vorhandene vollständige Liste erlaubt lokale Filterung; Spielzustand wird beim Verlassen explizit bereinigt.

**Konsequenzen:** Kein zusätzlicher Store, keine Pagination, keine Echtzeitübersicht; Browsergrenzen beachten

## 9.13 MINRPS-ADR-013 – REST-Übersicht

**Kontext:** Konkurrierende lokale REST-Operationen erschweren die Klärung eines unbekannten Schreibausgangs.

**Entscheidung:** Gegenseitiger Ausschluss der REST-Operationen innerhalb einer Client-Instanz; bei unbekanntem Schreibausgang oder zustandsbedingter Löschablehnung gesamte Übersicht manuell aktualisieren; Erstellung und Löschung bis Erfolg sperren.

**Begründung:** Konkurrierende lokale REST-Operationen könnten die Klärung eines unbekannten Schreibausgangs erschweren.

**Konsequenzen:** Keine Idempotency-Keys, keine automatische Abfrage bei unbekanntem Ausgang; Suche/Filter bleiben nutzbar

## 9.14 MINRPS-ADR-014 – Sicherheit und Logging

**Kontext:** Die gemeinsame Schutzarchitektur gilt auch für minRPS; Gesten sind während einer Runde vertraulich.

**Entscheidung:** Keine minRPS-spezifischen Rate-Limits oder Audit-Infrastruktur; Gesten und vollständige Spiel-Payloads nicht protokollieren.

**Begründung:** Die gemeinsamen Schutzmechanismen gelten auch für minRPS; Gesten sind während einer Runde vertraulich.

**Konsequenzen:** Gemeinsame Schutzlücken dokumentieren; keine Gesten oder kompletten Payloads loggen
