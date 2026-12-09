# 8. Querschnittliche Konzepte

## Inhaltsverzeichnis

- [8.1 Autorisierung und Identität](#81-autorisierung-und-identität)
- [8.2 Kommunikation und Fehler](#82-kommunikation-und-fehler)
- [8.3 Persistenz, Konsistenz und Datenlebenszyklus](#83-persistenz-konsistenz-und-datenlebenszyklus)
- [8.4 Timer und Wiederherstellung](#84-timer-und-wiederherstellung)
- [8.5 Zufall, Pokerregeln und Chipintegrität](#85-zufall-pokerregeln-und-chipintegrität)
- [8.6 Frontend, Logging und Betrieb](#86-frontend-logging-und-betrieb)

## 8.1 Autorisierung und Identität

Bestehende Plattformauthentifizierung: [minFactory](../minfactory/08-crosscutting-concepts.md). Ist: Gateway verlangt Firebase-Token und User-Auflösung, REST-Controller schützt alle Endpunkte. Soll:

- Registrierter Principal wird aus verifiziertem Token und minFactory-Benutzer abgeleitet. Gäste erhalten einen serverseitig ausgestellten, kryptografisch zufälligen, langlebigen und widerrufbaren Identitätsnachweis, getrennt von Account und öffentlicher Teilnehmer-ID. Vorschlag: featurebezogenes opakes Token, nur Hash serverseitig speichern; sichere Browser-Persistenz und Übertragung über TLS. Konkrete Cookie-/Origin-Konfiguration ist vor Implementierung zu prüfen (Kapitel 11). Kein Vertrauen in übermittelte Player-ID oder Namen.
- Autorisierung jedes Commands anhand Principal, aktueller Verbindungsgeneration, Partie, Rolle, Phase und fachlicher Berechtigung. Der öffentliche Link ist keine Authentifizierung. Nur Ersteller verwaltet laut SRS; Plattformadmin-Ausnahmen dürfen nicht stillschweigend aus bestehender Delete-Policy übernommen werden.
- Gast- und Account-ID sind getrennte Namensräume. Exklusive Teilnahme wird über persistente eindeutige Principal-Zuordnung zu höchstens einer Live-Partie abgesichert; eine reine Verwaltungsanfrage belegt sie nicht. Bei Ausscheiden als Zuschauer bleibt die Teilnahme bis Verlassen bestehen. Gesperrte/terminale Teilnehmer können keine spielverändernden Aktionen ausführen.
- Bei neuem Socket wird eine neue Session-Generation aktiviert, alte Session entzogen und private Zustellung auf aktuelle Verbindung beschränkt. Ein alter Socket darf weder Commands ausführen noch einen neuen Socket durch Disconnect-Ereignis entwerten.
- Öffentliche IDs sind partielokale Pseudonyme, keine Account-IDs. Kein Token, Accountprofil oder private Karten in öffentlichen Projektionen, URLs, Logs oder Fehlermeldungen.

## 8.2 Kommunikation und Fehler

REST nutzt bestehende Controller, DTO-Validierung, Request-ID, Swagger-Operation-IDs und generierten Client. Vorgesehene Operationen: öffentliche Liste, eigene Liste, Create, Delete, read-only Summary. Status-/Zählwerte stammen aus dauerhafter autoritativer Quelle. REST-Delete und Socket-Kommandos verwenden dieselbe Konsistenzgrenze.

Socket.IO behält die vorhandene Command-/Event-Trennung. Konzeptioneller Command-Umschlag:

| Feld             | Zweck                                                   |
| ---------------- | ------------------------------------------------------- |
| gameId           | Partieadressierung, serverseitig geprüft                |
| commandId        | Eindeutige Wiederholungsidentität pro Principal/Partie  |
| expectedRevision | Letzter bekannter autoritativer Stand                   |
| handId / turnId  | Bindung von Pokeraktion an konkrete Hand und Zug        |
| action + payload | Validierter typisierter Inhalt; Einsatz in ganzen Chips |

Die Verbindung liefert Principal und Generation serverseitig. Join/Sync sind Lese-/Teilnahmeoperationen mit eigener Semantik; für Mutationen gelten Revision und spezifische Fachguards. Veraltete spielverändernde Commands werden mit aktuellem Snapshot abgelehnt; bei Wiederholung derselben ID wird das gespeicherte Ergebnis zurückgegeben, auch wenn die Revision inzwischen weitergelaufen ist. Derselbe Schlüssel mit abweichendem Payload wird abgelehnt. Interne Commands für Timer verwenden systemseitig erzeugte eindeutige IDs. Fehlercodes unterscheiden ungültige Aktion, unberechtigt, Konflikt, nicht vorhanden, temporär nicht verfügbar; Client zeigt verständlichen Text und übernimmt den aktuellen Zustand.

Snapshots enthalten gameId, Revision, Phase und serverseitigen Zeitbezug. Öffentlicher Snapshot geht an den Room, privater ausschließlich an die autorisierte aktuelle Session; beide tragen dieselbe Revision. Client verwirft falsche Partie/alte Revision, zeigt nur zusammenpassende private Daten, löscht alte Karten bei Handwechsel, Rollenverlust oder Sessionwechsel. Bei Lücke/fehlender privater Projektion fordert er einen vollständigen Snapshot an. Ack/Events erst nach Commit; verlorene Zustellung ist durch Sync reparierbar. Keine automatische neue Wette bei Reconnect.

## 8.3 Persistenz, Konsistenz und Datenlebenszyklus

Vorschlag: vorhandene relationale DB und TypeORM mit versioniertem serialisiertem Aggregate-Snapshot, suchbaren Metadaten und separater Teilnahmezuordnung/Command-Deduplizierung. Physische Tabellen-/Spaltennamen bleiben Entwurf. Keine parallele Wahrheit in Metadaten und Snapshot: Status und Revision werden gemeinsam geschrieben.

| Logischer Bestand | Schlüssel / Inhalt                                                                             |
| ----------------- | ---------------------------------------------------------------------------------------------- |
| Game              | UUID, owner, name, status, revision, snapshotSchemaVersion, aktueller Snapshot                 |
| Participation     | principalKey eindeutig für Live-Teilnahme, gameId, Teilnehmerreferenz                          |
| GuestCredential   | Hash/Principal, Widerruf bzw. Lebensdauer; keine Kartendaten                                   |
| CommandReceipt    | gameId, principalKey, commandId eindeutig; Payload-Fingerprint und minimales Ergebnis/Revision |
| Summary           | Teil des terminalen Game-Zustands oder Projektion derselben Transaktion                        |

Mutation: Transaktion öffnen, betroffene Identitäts-/Game-Sperren in fester Reihenfolge (Principal vor Game bei Teilnahmeänderung; keine beliebige weitere Sperre innerhalb einer bereits gehaltenen Game-Sperre, betroffene Principals vorab bestimmen und nach Lock erneut prüfen; bei Änderung Retry), Receipt prüfen, aktuellen Snapshot validieren, Domain anwenden, Integritätsprüfung, Zustand und Receipt speichern, Commit, dann Events/Scheduler. Unique Constraint schützt globale Teilnahme auch bei konkurrierenden Erstbeitritten. Konflikt/Rollback veröffentlicht keine neue Revision. Keine persistierten Domänenobjekte mit Framework-Referenzen; EntityMapper stellt Typen, Karten und Collections wieder her.

Receipt-Aufbewahrung mindestens für zulässige Wiederholungsfenster; für ältere Commands verhindern Hand-/Turn-/Revisionsguards erneute Wirkung. Die genaue Retention muss vor Umsetzung festgelegt werden. Es werden keine öffentlich abrufbaren Handverläufe gespeichert; aktueller Handzustand und notwendige technische Deduplizierungsdaten dienen ausschließlich Spielintegrität. Terminale Partie löscht nicht benötigte private Karten/Deckdaten nach Ergebnisphase; Summary und Sperr-/Identitätsdaten nur solange erforderlich. Partie-Löschung entfernt zugehörige Daten und invalidiert Link, Caches und Timer. Backup-Retention und Konto-Löschung sind in Kapitel 11 offen.

## 8.4 Timer und Wiederherstellung

Der Server entscheidet alle Zeitübergänge. Laufende Phase, Timer-ID/Generation, Restdauer und letzte belastbare Zeitmarke werden zusammen mit dem Snapshot persistiert. Eine monotone Laufzeituhr dient der Berechnung während des Prozesses; persistente Zeitmarken dienen nur Wiederherstellung und Synchronisierung. Client-Countdown ist Anzeige, keine Autorität.

- Zugzeit 60 Sekunden, Blind-Level 10 Minuten, Karten-Runout 1 Sekunde pro Stufe, Ergebnisphase 5 Sekunden gemäß SRS. Timer-Generation verhindert verspätete Callbacks; Blind-Level-Wechsel nur beim Handbeginn.
- Pause friert Restzeiten und aktive Spielzeit ein. Fortsetzen setzt Deadlines aus Restdauer neu. Keine planmäßige Pause; alle im Sit-out lösen automatische Pause aus.
- Dauerhafte Checkpoints auch ohne Spieleraktionen und Shutdown-Hook begrenzen Verlust der zuletzt bekannten aktiven Zeit; Recovery verwendet ausschließlich belastbare Checkpoints, nicht die gesamte Wallclock-Differenz bis Neustart. Alle unterbrochenen Turniere werden pausiert wiederhergestellt; Verbindungsstatus wird neu aufgebaut. Alte Timer/Socket-Generationen werden ungültig.
- Ein harter Prozessabsturz kann zwischen Checkpoints liegen: exakte Ausfallgrenze ist ohne zusätzliche belastbare Laufzeiterfassung nicht bekannt. Die Checkpoint-Toleranz und Messstrategie sind vor Implementierung fachlich/technisch abzustimmen (Kapitel 11); keine Behauptung, dass beliebig genaue Recovery bereits gelöst ist.
- Bei Schema-/Integritätsfehler keine blinde Reinitialisierung. Verlässliche Daten gesondert erhalten, fehlerbedingten Abbruch speichern und unbekannte Angaben in Summary kennzeichnen. Bei nicht erreichbarer DB keine Spielmutation bestätigen; nach Wiederverfügbarkeit Recovery ausführen.

## 8.5 Zufall, Pokerregeln und Chipintegrität

Serverseitig kryptografisch geeignete Zufallsquelle (z. B. Node crypto.randomInt) für unverzerrtes Shuffle; Deck-/Ziehzustand vor Veröffentlichung dauerhaft speichern, bei Recovery nicht neu mischen. Domain erhält kontrollierbare Zufallsinputs für deterministische Unit-Tests. Handbewertung als reine Funktion über gültige Karten, keine Abhängigkeit von UI. Die Pot-Abrechnung ermittelt Beitragsstufen aus ganzzahligen Einsätzen, gibt ungematchte Beträge zurück, wertet berechtigte Spieler je Pot aus und verteilt Restchips exakt nach SRS.

Invarianten je Mutation: alle Karten eindeutig, Stack/Einsätze nicht negativ, keine doppelten Sitze, gültiger Zug, nur berechtigte Gewinner. Summe aus Stacks, noch gebundenen Einsätzen und absichtlich entnommenen Chips entspricht Anfangsbestand; bereits ausgezahlte Pots dürfen nicht nochmals als gebunden gezählt werden. Rückerstattung bei Abbruch berücksichtigt ausgeschiedene Spieler und entnommene Chips. Ergebnis und Zähler werden gemeinsam fixiert.

## 8.6 Frontend, Logging und Betrieb

Signals halten autoritative Projektionen und lokale UI-Eingaben getrennt. ViewModels berechnen Anzeige in BB (max. zwei Dezimalstellen), Rotation und Formatierung; Einsatzeingabe bleibt Chips. Server liefert Call-/Min-/Max-Grenzen, Raise-Recht und Pot-Grundlage oder fertige Quick-Select-Werte aus derselben Domain-Berechnung. Client blockiert Interaktion bei fehlender Verbindung/Sync, zeigt zuletzt bekannten öffentlichen Zustand und behandelt Bestätigungen nach minDesign. Handkarten und Secrets nie in Browser-/Server-Debuglogs; aktuelles JSON-Logging in Gateway, Service und Mapper muss bereinigt werden. Log nur korrelierbare Request-/Command-ID, Partie-ID, Revision, Fehlerklasse und Dauer; keine vollständigen Snapshots. Teststrategie siehe Kapitel 10.
