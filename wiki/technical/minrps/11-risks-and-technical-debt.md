# 11. Risiken und technische Schulden

## Referenzstand

Statische Prüfung von main bzw. Ausgangsstand task/329: [a794fbb vom 08.12.2026](https://github.com/waylapwong/minfactory/commit/a794fbbbdd10ae71b81bf278ad8ad99b8875cd52). Quellen: [Frontend](../../../client/src/app/features/minrps), [Backend](../../../server/src/features/minrps), [fachliche Verifikation](../../business/minrps/04-verification.md), [AGENTS.md](../../../AGENTS.md), [CD-Workflow](../../../.github/workflows/cd.yml). Kapitel 1–10 beschreiben das abgestimmte Soll, nicht den nachgewiesenen Ist-Zustand. Diese Dokumentationsänderung implementiert keine der Zieländerungen.

## Zentraler Soll-Ist-Abgleich

| Bereich | Referenzstand / Abweichung | Ziel / Zuordnung |
| --- | --- | --- |
| Persistenz | TypeORM-Metadaten und flüchtige Match-Map vorhanden; Match-Erzeugung auch ohne gültigen Join möglich, leere Matches bleiben bestehen | Existenzgesicherter lazy Join, Cleanup; [#344](https://github.com/waylapwong/minfactory/issues/344), [#354](https://github.com/waylapwong/minfactory/issues/354), [#355](https://github.com/waylapwong/minfactory/issues/355) |
| Spielname | Spalte und DTO maximal 16, keine explizite DB-Eindeutigkeit | 64, Unicode, Unique-Index, Migration; [#342](https://github.com/waylapwong/minfactory/issues/342) |
| Spielerstellung | Bestehender REST-Create und lokaler Cache; automatischer Zuschauerbeitritt fehlt | Bestätigter Create und anschließender Join; [#343](https://github.com/waylapwong/minfactory/issues/343) |
| Spiellöschung | Keine vollständige serverseitige Belegungsprüfung und gemeinsame Join-/Delete-Sperre; 404 im Client wie erfolgreiche Entfernung behandelt | Atomare Prüfung, gezielte Konfliktaktualisierung und separate Hinweise; [#344](https://github.com/waylapwong/minfactory/issues/344) |
| Übersicht | Root-Service und computed ViewModels vorhanden; bisher primär Datumssortierung, Zielzustände und Filter fehlen | Belegungssortierung, lokale Suche/Filter, Lade-/Fehlerzustände, REST-Aktionssperre; [#345](https://github.com/waylapwong/minfactory/issues/345), [#346](https://github.com/waylapwong/minfactory/issues/346), [#347](https://github.com/waylapwong/minfactory/issues/347) |
| Rollen und Identität | Separate Player-ID-Map und Room-System; Commands enthalten matchId und playerId; Seat mit Name, nicht durchgängig an Socket-Akteur gebunden | Native Rooms, socket.data, feste Plätze und serverseitige Autorisierung; [#348](https://github.com/waylapwong/minfactory/issues/348), [#349](https://github.com/waylapwong/minfactory/issues/349), [#354](https://github.com/waylapwong/minfactory/issues/354) |
| Teilnehmeranzeige | Teilnehmerwechsel erzeugen Updates, Anzeige/Benachrichtigungen nicht vollständig | Neutrale Belegung, Zuschaueranzahl und nicht blockierende Hinweise; [#350](https://github.com/waylapwong/minfactory/issues/350) |
| Domain und Runden | Gemeinsames Game-Modell für unterschiedliche Lebensdauern; unvollständige Phasenprüfung; Gateway-Timer nur mit Spiel-ID | Getrennte Modelle, gemeinsame reine Ergebnisregel, Begegnungs-ID/Rundennummer, Service-Timer; [#351](https://github.com/waylapwong/minfactory/issues/351) |
| Geheimhaltung | Play-Pfad maskiert teilweise, andere Pfade versenden vollständige Gesten | Zentraler empfängerbezogener Projektionsservice für alle Events und Sync; [#352](https://github.com/waylapwong/minfactory/issues/352) |
| Snapshots / Historie | Zustandsupdates und Historie vorhanden, Perspektive/Bestätigungsstatus und Zuschauerdarstellung unvollständig | Vollständiger zulässiger Snapshot und perspektivische ViewModels; [#350](https://github.com/waylapwong/minfactory/issues/350), [#353](https://github.com/waylapwong/minfactory/issues/353) |
| Beitritt | Client prüft Existenz separat und verbindet parallel; Backend-Join ohne DB-Existenzprüfung; automatisches Redirect bei nicht existentem Spiel | Expliziter Join-Lifecycle, ACK, verbindliche Existenzprüfung, Fehleransichten, vollständiger Verbindungsabbau; [#354](https://github.com/waylapwong/minfactory/issues/354) |
| Socket-Kommunikation | Commands/Events getrennt definiert; Connected/Updated, kein expliziter ACK-/Sync-Vertrag, kein Service-Observable für alle Mutationen; Socket-Konfiguration ohne explizites autoConnect=false oder reconnection=false | Geordneter Stream, native ACKs, Sync, expliziter Lifecycle und neue Verbindung bei Retry; [#354](https://github.com/waylapwong/minfactory/issues/354), [#355](https://github.com/waylapwong/minfactory/issues/355) |
| Singleplayer | REST bereits zustandslos; Frontend-Timer 2000 ms, fehlende sichere Versuchsinvalidierung und Fehler-/Verfügbarkeitszustände | 3 Sekunden, lokale Identitäten, kontrollierte Fehler und manuelle Health-Prüfung; [#351](https://github.com/waylapwong/minfactory/issues/351), [#355](https://github.com/waylapwong/minfactory/issues/355) |
| Navigation | Gemeinsamer leaveGameGuard in beiden Spielrouten vorhanden; Browser-Lifecycle, direkte Spiel-ID-Wechsel und Disconnect-Ausnahmen nicht vollständig | Guard wiederverwenden, beforeunload und sichere Lifecycle-Bereinigung; [#356](https://github.com/waylapwong/minfactory/issues/356) |
| REST-/Socket-Fehler | REST-Fehlerstruktur vorhanden; nur wenige minRPS-spezifische Codes; keine konsistente Socket-ACK-Hülle | Gemeinsame Semantik, strukturelle WS-Validierung und transportspezifische Fehler; [#344](https://github.com/waylapwong/minfactory/issues/344), [#354](https://github.com/waylapwong/minfactory/issues/354), [#355](https://github.com/waylapwong/minfactory/issues/355) |
| Logging | REST verwendet LoggerService; Gateway protokolliert rohe Commands und Events via console.warn | Zentraler Logger ohne Gesten oder vollständige Zustände; insbesondere [#352](https://github.com/waylapwong/minfactory/issues/352), technischer Umfang noch abgleichen |
| Health | AppController und MinRpsController besitzen keinen Health-Endpunkt | Gemeinsamer GET /health, Plattformergänzung für [#355](https://github.com/waylapwong/minfactory/issues/355) |
| Plattformkonvention | AGENTS.md empfiehlt vorhandene Room-/Player-ID-Systeme | Bewusste minRPS-spezifische Zielabweichung T30/T31; Konvention bei Umsetzung abstimmen, keine Änderung an anderen Features |

Die Ticketzuordnung ist eine technische Orientierung, keine Aussage, dass alle technischen Maßnahmen bereits in den jeweiligen Issue-Texten enthalten sind. Nach Freigabe der Dokumentation müssen insbesondere Health, gemeinsame Sperren, Projektionsservice, ACK/Sync, Logging, Migration und Fehlerverträge mit den Umsetzungsschritten der 15 Tickets #342–#356 abgeglichen werden. Übergreifende Schutzmaßnahmen und Plattformkonventionen gegebenenfalls separat planen; keine neuen Tickets im Dokumentationsauftrag.

## Verbleibende Risiken und Verifikation

| Risiko / offene Verifikation | Behandlung |
| --- | --- |
| Kein gemeinsamer Rate-Limiter im gesichteten Core; minAdvent besitzt einen eigenen Guard | Plattformrisiko; keine minRPS-Sonderlösung |
| Plattformweite Qualitätsanforderungen noch Platzhalter | Verweis erhalten, keine erfundenen Qualitätsziele |
| Produktive Anzahl gleichzeitig aktiver Backend-Instanzen nicht verifiziert | Single-Instance-Randbedingung vor Betrieb prüfen |
| MariaDB-Version, Zeichensatz und konkrete Kollation unbekannt | Unicode- und Unique-Semantik vor Migration anhand realer DB prüfen, auch Emojis und kanonisch äquivalente Zeichen |
| Produktive Altdaten unbekannt | Vor Migration Konflikte und ungültige Namen ermitteln, Backup und kontrollierte Schreibpause; keine automatische Löschung |
| Keine automatisierten Integrationstests | Manuelle Prüfung realer Race Conditions, Socket-Kompatibilität, DB-Migration und Neustart |
| Vollständige Listen und Snapshots, unbegrenzte fachliche Teilnehmerzahlen | Ressourcen- und Übertragungsaufwand beobachten; keine unbegründeten Kapazitätsgrenzen einführen |
| Keine zusätzliche Zustandsversion | Reihenfolge bei asynchronem Join, Sync, Timer und Projektion sicherstellen; keine verspäteten alten Snapshots |
| Unbekannter REST-Ausgang trotz manuellem Refresh | In-flight Backend-Operation kann noch abschließen; erneute serverseitige Integritätsprüfung, keine Erfolgsvortäuschung |
| Ergebnisdauer und Disconnect-Erkennung abhängig von Transport | Server bestimmt Ergebnisphase; Cleanup bei erkanntem Disconnect, nicht garantiert zum physikalischen Verbindungsverlust |
| Browser-Navigationsschutz | Browserabhängige beforeunload-Einschränkungen, keine garantierte Abfrage bei jedem Prozessabbruch |
| Getrenntes Frontend-/Backend-Deployment | Kompatible Rollout-Reihenfolge bei Vertragsänderungen prüfen; bestehende Clients dürfen keine unzulässigen Aktionen bewirken |

Single Instance, flüchtiger Match-Zustand und Unit-Test-Strategie sind bewusste Architekturentscheidungen, nicht pauschal technische Schulden. Die dargestellten Risiken sind statisch identifiziert; es wurden keine Produktionsdaten, Laufzeit-, Last- oder Integrationstests für die Zielarchitektur geprüft.
