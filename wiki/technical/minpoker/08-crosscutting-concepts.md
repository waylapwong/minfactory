# 8. Querschnittliche Konzepte

## Inhaltsverzeichnis

- [8.1 Autorisierung und Identität](#81-autorisierung-und-identität)
- [8.2 Kommunikation und Fehler](#82-kommunikation-und-fehler)
- [8.3 Persistenz, Konsistenz und Datenlebenszyklus](#83-persistenz-konsistenz-und-datenlebenszyklus)
- [8.4 Timer und Wiederherstellung](#84-timer-und-wiederherstellung)
- [8.5 Zufall, Pokerregeln und Chipintegrität](#85-zufall-pokerregeln-und-chipintegrität)
- [8.6 Frontend, Logging und Betrieb](#86-frontend-logging-und-betrieb)
- [8.7 Teststrategie](#87-teststrategie)

## 8.1 Autorisierung und Identität

Für Authentication und Authorization gelten die [Plattformkonzepte](../minfactory/08-crosscutting-concepts.md).

- Registrierter Principal wird aus verifiziertem Token und minFactory-Benutzer abgeleitet. Gäste erhalten über `POST /minpoker/guest-session` ein kryptografisch zufälliges, widerrufbares opakes Credential im sitzungsgebundenen Cookie. Serverseitig nur den Hash speichern und Gültigkeit bei Zugriff prüfen. TLS, HttpOnly und Secure verwenden; SameSite über `MINPOKER_COOKIE_SAME_SITE` und erlaubte Origins über die explizite Umgebungsvariable `MINFACTORY_ALLOWED_ORIGINS` passend zur tatsächlichen Bereitstellung konfigurieren. Bei Cross-Origin-Zugriffen CSRF-Schutz und explizite CORS-Freigaben vorsehen. Browser-Sitzungswiederherstellung kann Cookies erhalten, daher serverseitigen Ablauf und Widerruf durchsetzen. Reload erlaubt manuelle Wiederverbindung mit gültigem Nachweis. Keine Übernahme über Namen oder Player-ID.
- Autorisierung jedes Commands anhand Principal, aktueller Verbindungsgeneration, Partie, Rolle, Phase und fachlicher Berechtigung. Der öffentliche Link ist keine Authentifizierung. Nur Ersteller verwaltet laut SRS; Plattformadmin-Ausnahmen dürfen nicht stillschweigend aus bestehender Delete-Policy übernommen werden.
- Gast- und Account-ID sind getrennte Namensräume. Exklusive Teilnahme wird über persistente eindeutige Principal-Zuordnung zu höchstens einer Live-Partie abgesichert; eine reine Verwaltungsanfrage belegt sie nicht. Vor Teilnahme als Account muss eine bekannte Gastteilnahme derselben Browsersitzung ausdrücklich verlassen werden; kein Zusammenführen oder Übertragen der Identitäten. Eine geräteübergreifende Erkennung derselben anonymen Person ist technisch nicht beweisbar. Bei Ausscheiden als Zuschauer bleibt die Teilnahme bis Verlassen bestehen. Sperren und Sitzreservierung bei verlorener Gastidentität sind unabhängig vom Credential-Ablauf; Entfernung durch Ersteller bleibt möglich. Gesperrte Teilnehmer erhalten keine Room-Updates; terminale Teilnehmer können keine spielverändernden Aktionen ausführen.
- Bei neuem Socket wird eine neue Session-Generation aktiviert, alte Session entzogen und private Zustellung auf aktuelle Verbindung beschränkt. Ein alter Socket darf weder Commands ausführen noch einen neuen Socket durch Disconnect-Ereignis entwerten.
- Öffentliche IDs sind partielokale Pseudonyme, keine Account-IDs. Öffentliche Teilnehmeridentität besteht aus der pseudonymen ID und dem beim Join gewählten unveränderlichen Namen; kein Avatarfeld. Kein Token, Accountprofil oder private Karten in öffentlichen Projektionen, URLs, Logs oder Fehlermeldungen.
- Turnier- und Teilnehmernamen nutzen die gemeinsame Namensvalidierung gemäß MINFACTORY-REQ-092 mit domänenspezifischer Länge von 1–64 UTF-16-Codeeinheiten. Die partielokale Namensreserve umfasst Spieler und Zuschauer; bei Join gemeinsam mit der exklusiven Teilnahme transaktional und ohne Unterscheidung der Groß-/Kleinschreibung absichern. Seat enthält keinen Namen. Die konkrete Persistenzvergleichssemantik richtet sich nach dem Plattformstandard; die erforderliche case-insensitive Gleichheit muss eingehalten werden.

## 8.2 Kommunikation und Fehler

REST folgt den Plattformkonventionen für Controller, DTO-Validierung, Request-ID, Swagger-Operation-IDs und Client-Generierung. Vorgesehene Operationen: öffentliche Liste, eigene Liste, Create, Delete, read-only Summary sowie die sitzungsgebundene Gast-Session. Status-/Zählwerte stammen aus dauerhafter autoritativer Quelle. REST-Delete und Socket-Kommandos verwenden dieselbe Konsistenzgrenze.

Socket.IO verwendet die plattformweite Command-/Event-Trennung. Konzeptioneller Command-Umschlag:

| Feld             | Zweck                                                   |
| ---------------- | ------------------------------------------------------- |
| gameId           | Partieadressierung, serverseitig geprüft                |
| commandId        | Eindeutige Wiederholungsidentität pro Principal/Partie  |
| handId / turnId  | Bindung von Pokeraktion an konkrete Hand und Zug        |
| action + payload | Validierter typisierter Inhalt; Einsatz in ganzen Chips |

Die Verbindung liefert Principal und Generation serverseitig. Join ist eine atomare Teilnahmeoperation mit Namensreservierung; Sync ist eine ausdrücklich ausgelöste lesende Operation; für Mutationen gelten aktuelle fachliche Zustandsprüfung und spezifische Fachguards; keine Ressourcenversion in Socket-Commands. Veraltete spielverändernde Commands werden ohne Mutation abgelehnt; der Client klärt Konflikte ausdrücklich gemäß Plattformvertrag; bei Wiederholung derselben ID wird das gespeicherte Ergebnis zurückgegeben, auch wenn der fachliche Zustand inzwischen fortgeschritten ist. Derselbe Schlüssel mit abweichendem Payload wird abgelehnt. Interne Commands für Timer verwenden systemseitig erzeugte eindeutige IDs. Fehlercodes unterscheiden ungültige Aktion, unberechtigt, Konflikt, nicht vorhanden, temporär nicht verfügbar; Client zeigt verständlichen Text. Bei unbekanntem Ausgang oder Zustandskonflikt bleiben betroffene Aktionen bis zur ausdrücklich ausgelösten lesenden Zustandsklärung gesperrt.

Snapshots enthalten gameId, Phase und serverseitigen Zeitbezug. Empfängerbezogene vollständige Snapshots enthalten öffentliche und gegebenenfalls zulässige private Daten gemeinsam, ohne Ressourcenversion; Zustellung nur an die autorisierte aktuelle Session in Mutationsreihenfolge gemäß Plattformvertrag. Client verwirft falsche Partie und alte Verbindungskontexte, löscht alte Karten bei Handwechsel, Rollenverlust oder Sessionwechsel. Bei unvollständigem Zustand sperrt er betroffene Aktionen bis ausdrücklich ausgelöstem lesendem Sync. ACK und Events folgen erst nach erfolgreicher Mutation und bei dauerhaften Änderungen nach Commit. Keine automatische Wiederholung, Wiederverbindung oder Fehler-Synchronisierung. Commands und ACKs werden über die Command-ID zugeordnet. Aktionsbuttons bleiben vom ersten Klick bis zur Bestätigung oder Ablehnung deaktiviert. Bei unklarem Ausgang ist manuelle Zustandsklärung erforderlich. Deduplizierung erfolgt für die aktuelle Hand bzw. innerhalb der jeweiligen Konsistenzgrenze.

Die Git-Commit-basierte Kompatibilitätsprüfung gemäß MINFACTORY-ADR-020 gilt für REST und Socket.IO. Inkompatible Mutationen werden vor fachlicher Ausführung blockiert; der Client bietet manuelles Neuladen an.

## 8.3 Persistenz, Konsistenz und Datenlebenszyklus

Der persistente Turnierstand wird vor der ersten Hand und nach jedem vollständigen Handabschluss atomar gespeichert. Die laufende Hand wird nicht persistiert. Dauerhafte Verwaltungsdaten, Identitätszuordnungen und terminale Ergebnisse werden bei ihrer Änderung gespeichert. Physische Tabellen- und Spaltennamen bleiben Entwurf.

| Logischer Bestand | Lebensdauer und Inhalt                                                                                                                       |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Game              | Dauerhaft: UUID, Eigentümer, Name, Status, bestätigter Turnierstand und Version                                                              |
| Participation     | Dauerhafte exklusive Principal-Zuordnung, Teilnehmerreferenz, eindeutiger unveränderlicher Teilnehmername und optionaler Sitz; keine Avatare |
| GuestCredential   | Serverseitig Hash/Principal und Widerruf/Ablauf speichern; Client-Nachweis nur für aktuelle Browsersitzung; keine Kartendaten                |
| Laufende Hand     | Flüchtig: Hand-ID, Karten, Deck, Einsätze, Pots, Zugzustand und Handtimer                                                                    |
| CommandReceipt    | Deduplizierung innerhalb der jeweiligen Konsistenzgrenze; keine dauerhafte Handhistorie                                                      |
| Summary           | Dauerhafter terminaler Turnierstand bzw. dessen Projektion                                                                                   |

Mutationen pro Partie serialisieren; fachliche Regeln und Deduplizierung vor Änderung prüfen; erwartete Version ausschließlich bei versionierten REST-Ressourcen. Handaktionen werden atomar im flüchtigen Zustand ausgeführt. Beim vollständigen Handabschluss werden aktualisierte Stacks, Platzierungen, Handzähler und bestätigte Turnierzeit gemeinsam mit der Version atomar gespeichert. Erst nach Commit gilt die Hand als dauerhaft abgeschlossen. Dauerhafte Verwaltungsänderungen werden transaktional ausgeführt. Bei Teilnahmeänderungen bleiben die gemeinsame Sperrreihenfolge und die eindeutige Principal- und Namenszuordnung maßgeblich. Bei Leave, Entfernung oder Accountlöschung einer wartenden Teilnahme werden Name, Sitz und exklusive Teilnahme atomar freigegeben; bloßer Verlust des Gastnachweises oder der Verbindung löst keine solche Mutation aus.

Ressourcenversionen gemäß MINFACTORY-ADR-015 nur für REST, sofern einfachere atomare Zustandsprüfungen nicht ausreichen. Atomare Fachprüfungen haben Vorrang. Wo sie nicht ausreichen, wird die erwartete REST-Ressourcenversion gemäß Plattformvertrag geprüft. Neue Hand-/Zugidentitäten und aktuelle Session-Kontexte schützen vor verspäteten Socket-Spielaktionen.

Keine persistierte Kartenfolge, keine abrufbare Handhistorie und kein Wiederaufbau verlorener Hände. Dauerhafte Ausscheidens-, Sperr- und Verwaltungsentscheidungen bleiben bei Recovery wirksam. Der bestätigte Stand wird mit diesen Änderungen abgeglichen; die verlorene Hand bleibt verworfen. Accountlöschung folgt dem Plattformvertrag. Partie-Löschung entfernt zugehörige Daten und invalidiert Link, flüchtigen Zustand und Timer.

Accountlöschung folgt MINFACTORY-ADR-010: sämtliche eigenen Partien einschließlich laufender Turniere löschen; in fremden wartenden Partien Teilnahme, Name und gegebenenfalls Sitz unmittelbar freigeben; in gestarteten fremden Partien personenbezogene Accountzuordnungen entfernen, fachliche Teilnahme- und Ergebnisdaten nach MINPOKER-REQ-063 erhalten. Alte Sessions und Zugriffsrechte dürfen nicht weiterwirken. Der plattformweite dauerhafte, wiederaufnehmbare Löschprozess bleibt maßgeblich.

## 8.4 Timer und Wiederherstellung

Der Server entscheidet alle Zeitübergänge. Laufende Handtimer, Generationen und Deadlines sind flüchtig. Client-Countdowns sind Anzeige, keine Autorität.

- Zugzeit 60 Sekunden, Blind-Level 10 Minuten, Karten-Runout 1 Sekunde pro Stufe, Ergebnisphase 5 Sekunden gemäß SRS. Timer-Generation verhindert verspätete Callbacks; Blind-Level-Wechsel nur beim Handbeginn.
- Pause im selben Prozess friert Restzeiten und aktive Spielzeit ein. Fortsetzen setzt Deadlines aus Restdauer neu. Keine planmäßige Pause; alle im Sit-out lösen automatische Pause aus.
- Nach Neustart bleiben persistente Lobby-/Teilnahmedaten, Namen, Sitzreservierungen und Sperren gültig. Für gestartete Turniere gilt ausschließlich der letzte bestätigte persistente Turnierstand. Die verlorene Hand wird nicht rekonstruiert, alte Timer und Socket-Sessions werden ungültig. Ausfallzeit wird nicht zur aktiven Spielzeit gerechnet. Die Zeit der verworfenen Hand wird ebenfalls verworfen; die bestätigte Turnierzeit an der letzten Handgrenze bleibt maßgeblich.
- Bei nicht lesbarem oder unzuverlässigem dauerhaftem Turnierstand keine blinde Reinitialisierung; fehlerbedingter Abbruch mit verlässlichen Daten. Bei fehlgeschlagenem Handabschluss-Commit kein bestätigtes dauerhaftes Ergebnis veröffentlichen.

## 8.5 Zufall, Pokerregeln und Chipintegrität

Serverseitig kryptografisch geeignete Zufallsquelle (z. B. Node crypto.randomInt) für unverzerrtes Shuffle; Deck-/Ziehzustand während der laufenden Hand ausschließlich flüchtig halten. Eine neue Hand erhält einen neu gemischten Deckzustand. Domain erhält kontrollierbare Zufallsinputs für deterministische Unit-Tests. Handbewertung als reine Funktion über gültige Karten, keine Abhängigkeit von UI. Die Pot-Abrechnung ermittelt Beitragsstufen aus ganzzahligen Einsätzen, gibt ungematchte Beträge zurück, wertet berechtigte Spieler je Pot aus und verteilt Restchips exakt nach SRS.

Invarianten je Mutation: alle Karten eindeutig, Stack/Einsätze nicht negativ, keine doppelten Sitze, gültiger Zug, nur berechtigte Gewinner. Summe aus Stacks, noch gebundenen Einsätzen und absichtlich entnommenen Chips entspricht Anfangsbestand; bereits ausgezahlte Pots dürfen nicht nochmals als gebunden gezählt werden. Rückerstattung bei Abbruch berücksichtigt ausgeschiedene Spieler und entnommene Chips. Ergebnis und Zähler werden gemeinsam fixiert.

## 8.6 Frontend, Logging und Betrieb

Signals halten autoritative Projektionen und lokale UI-Eingaben getrennt. ViewModels berechnen Anzeige in BB (max. zwei Dezimalstellen), Rotation und Formatierung; Einsatzeingabe bleibt Chips. Server liefert Call-/Min-/Max-Grenzen, Raise-Recht und Pot-Grundlage oder fertige Quick-Select-Werte aus derselben Domain-Berechnung. Client blockiert betroffene Interaktion bei fehlender Verbindung/Sync, zeigt den letzten bekannten berechtigten Zustand und ermöglicht ausdrücklich ausgelöste Wiederverbindung bzw. lesenden Sync und behandelt Bestätigungen nach minDesign. Gemeinsame Loggingregeln gemäß MINFACTORY-ADR-021; insbesondere keine Handkarten oder Secrets in Browser- oder Server-Logs. Log nur korrelierbare Request-/Command-ID, Partie-ID, Fehlerklasse und Dauer; keine vollständigen Snapshots. Die Teststrategie steht in [Abschnitt 8.7](#87-teststrategie).

## 8.7 Teststrategie

| Ebene                     | Prüfungen im Architekturentwurf                                                                                                                                                                                                  |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Domain                    | Vitest-Unit-Tests für Root, Hand, Karten/Ranking, No-Limit-Regeln, Potberechnung, Platzierungen; feste Deckreihenfolge und kontrollierte Zeit, Grenzwerte der SRS                                                                |
| Application               | Vitest mit vorhandenen Mock-Providern für Repositories, Policies, Uhr/Scheduler und Room-System; Commit/Rejection, REST-Konfliktstrategie, Deduplizierung, Handgrenzen, Projektion                                               |
| Adapter/Mapper            | DTO-/Command-Validierung, öffentliche/private Payload-Felder, Entity-Roundtrip, keine Credentials/Karten in Logs                                                                                                                 |
| Frontend                  | Vitest mit Angular TestBed, vorhandene zentrale Mocks; Subscription-Lifecycle, stale Snapshot, Reconnect, erlaubte Aktionen, Eingabeeinheit, responsive Views                                                                    |
| Persistenz und Konkurrenz | Technische Prüfszenarien an realer DB für Locks/Unique Constraints, Crash zwischen Commit/Emit, Migration/Roundtrip; gezielte manuelle Systemprüfungen gemäß [Plattform-Teststrategie](../minfactory/10-quality-requirements.md) |

Fachliche Fälle MINPOKER-V-001–MINPOKER-V-008, MINPOKER-V-028, MINPOKER-V-052 decken Identität/Zugang ab; MINPOKER-V-009–MINPOKER-V-024, MINPOKER-V-039, MINPOKER-V-047–MINPOKER-V-048, MINPOKER-V-053–MINPOKER-V-054 Pokerregeln; MINPOKER-V-025–MINPOKER-V-037, MINPOKER-V-040–MINPOKER-V-041, MINPOKER-V-049–MINPOKER-V-051, MINPOKER-V-056 Lebenszyklus/Timer; MINPOKER-V-042–MINPOKER-V-046, MINPOKER-V-055 Integrität und Neustart. Die fachlichen Fälle sind den zuständigen Tests und manuellen Prüfungen zuzuordnen. Tests kontrollieren fachliche Ergebnisse statt bloßer Existenz, verwenden keine probabilistischen Shuffle-Assertions und setzen Mock-Zustände zurück.

Für Tests und Prüfungen gilt die [Plattform-Teststrategie](../minfactory/08-crosscutting-concepts.md).
