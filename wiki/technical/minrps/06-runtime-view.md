# 6. Laufzeitsicht

## Inhaltsverzeichnis

- [6.1 Übersicht und Spielverwaltung](#61-übersicht-und-spielverwaltung)
- [6.2 Beitritt und Löschung](#62-beitritt-und-löschung)
- [6.3 Multiplayer-Verbindungslebenszyklus](#63-multiplayer-verbindungslebenszyklus)
- [6.4 Multiplayer-Spielzustände](#64-multiplayer-spielzustände)
- [6.5 Eventstream und unsichere Command-Rückmeldung](#65-eventstream-und-unsichere-command-rückmeldung)
- [6.6 Disconnect und Navigation](#66-disconnect-und-navigation)
- [6.7 Singleplayer](#67-singleplayer)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/06-runtime-view.md).

Alle Abläufe beschreiben das Zielsystem. Die fachlichen Bedingungen und Darstellungsregeln stehen in der [SRS](../../business/minrps/03-specific-requirements.md).

## 6.1 Übersicht und Spielverwaltung

```mermaid
sequenceDiagram
    participant U as Nutzer
    participant F as GameService
    participant A as Game API
    participant D as Metadaten-Repository
    participant M as Match-Repository
    U->>F: Übersicht öffnen / manuell aktualisieren
    F->>A: GET games
    A->>D: Metadaten lesen
    A->>M: Belegung ergänzen
    A-->>F: Liste
    F-->>U: Cache ersetzen, computed Suche/Filter/Sortierung
    U->>F: Spiel erstellen
    F->>A: POST games
    A->>D: Insert mit Unique-Index
    alt Erfolg
        A-->>F: 201 mit Spiel-ID
        F-->>U: Eintrag ergänzen und Beitritt starten
    else Namenskonflikt
        A-->>F: 409
        F-->>U: Hinweis, Eingabe erhalten
    end
```

Keine periodische oder Socket-basierte Übersichtsaktualisierung. Beim Öffnen (auch bei Rückkehr aus einem Spiel) wird geladen. Suche und Filter arbeiten ausschließlich lokal auf dem zuletzt gültigen Cache; primäre Sortierung 1/2, 0/2, 2/2, sekundär neuestes Erstellungsdatum zuerst. Erstellen und Löschen aktualisieren nur den betroffenen Eintrag. Initialer Ladefehler ist kein Leerzustand; fehlgeschlagener Refresh zeigt einen seitenweiten Fehlerzustand; der Cache ist nicht als aktueller Zustand sichtbar. Suche und Filter bleiben dabei bestehen.

Pro Frontend-Instanz läuft höchstens eine Übersichts-REST-Operation (einschließlich Konfliktnachladen); weitere REST-Aktionen sind bis zur Rückmeldung gesperrt. Suche und Filter bleiben bedienbar. Verlassen der Übersicht invalidiert alte Antworten, sofern sie nicht mehr zur aktiven Ansicht gehören. Ein bestätigter eigener Erstellungserfolg löst genau einen Beitritt aus; dessen Fehler lässt das Spiel bestehen.

## 6.2 Beitritt und Löschung

```mermaid
sequenceDiagram
    participant J as Join-Client
    participant G as Gateway / Multiplayer-Service
    participant L as Sperre pro Spiel-ID
    participant D as GameService / DB
    participant M as Match-Repository
    participant X as Lösch-Client
    par Beitritt
        J->>G: Join(matchId)
        G->>L: Sperre erwerben
        G->>D: Existenz prüfen
        G->>M: Zuschauer aufnehmen
        G-->>J: ACK mit erlaubtem Snapshot
        G->>L: Sperre freigeben
    and Löschung
        X->>D: DELETE id
        D->>L: Dieselbe Sperre erwerben
        D->>M: Existenz und Belegung prüfen
        alt leer und existent
            D->>D: DB-Löschung
            D-->>X: 204
        else belegt oder nicht existent
            D-->>X: 409 oder 404
        end
        D->>L: Sperre freigeben
    end
```

Die parallelen Zweige sind durch dieselbe Sperre serialisiert; das Diagramm zeigt einen möglichen erfolgreichen Join zuerst. Die Sperre umfasst Existenzprüfung, Beitritts-Commit bzw. Belegungsprüfung und Abschluss der DB-Löschung. Sie gilt auch für konkurrierende Disconnect-Bereinigung und relevante Zustandsänderungen. Join nach erfolgreicher Löschung wird abgelehnt. Keine globale Sperre. Synchrone Domain-Mutationen werden nicht durch await unterbrochen; asynchrone kritische Schritte werden gezielt serialisiert. Promise-basierte lokale Sperren in jedem Pfad freigeben; erst ohne aktive oder wartende Operationen entfernen. Alle Mutationen einschließlich Join, Seat, Release, Play, Disconnect, Timer und DELETE sowie lesender Sync werden je Spiel-ID serialisiert. Keine Versionierung. Innerhalb der Grenze unveränderlichen Zustand erfassen und geordnet projizieren/versenden, einschließlich ACKs. Keine globale Sperre für verschiedene Spiele.

Bei zustandsbedingter Löschablehnung (Belegung oder 404) Hinweis ohne eigenen Löscherfolg anzeigen; gesamte Übersicht ausschließlich auf ausdrückliche Nutzeraktion neu laden. Bis erfolgreichem Laden Erstellung und Löschung sperren, Suche, Filter und Navigation verfügbar lassen. Fehlgeschlagene Aktualisierung hebt Sperre nicht auf; erneute Löschung nur vollständig leer und mit neuer Sicherheitsabfrage. Bei unbekanntem Ausgang von POST oder DELETE (Timeout, Transportfehler, nicht eindeutig klassifizierbarer Fehler) keine automatische Abfrage oder Wiederholung: Hinweis anzeigen und weitere Schreiboperationen bis zu einer erfolgreichen manuellen Aktualisierung sperren. Der eingegebene Name bleibt bei fehlgeschlagener Erstellung erhalten. Nach unklarer Erstellung bleibt der Nutzer in der Übersicht, kann ein gleichnamiges Spiel manuell betreten oder bei fehlendem Namen erneut erstellen. Nach unklarer Löschung wird ein fehlender Eintrag ohne eigenen Löscherfolg entfernt; ein vorhandener darf nur bei vollständiger Leere nach erneuter Sicherheitsabfrage gelöscht werden. Ein bereits ausgelöster Backend-Request kann trotz Client-Timeout noch abschließen; auch ein Refresh garantiert nicht dessen Abschluss. Der Unique-Index bzw. die erneute serverseitige Existenz- und Belegungsprüfung schützt vor doppelter Erstellung desselben Namens bzw. unzulässiger Löschung. Keine Idempotency-Keys, kein behaupteter eigener Erfolg ohne Bestätigung.

## 6.3 Multiplayer-Verbindungslebenszyklus

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Connecting: expliziter Beitritt
    Connecting --> Joining: Socket verbunden
    Connecting --> JoinError: Fehler / Timeout
    Joining --> Joined: erfolgreicher ACK mit gültigem Snapshot
    Joining --> JoinError: Fehler / Timeout
    Joining --> NotFound: Spiel existiert nicht
    JoinError --> Connecting: manueller Versuch
    Joined --> Idle: bestätigtes Verlassen
    Joined --> Idle: erkannter Disconnect
    JoinError --> Idle: zurück
    NotFound --> Idle: zurück
```

Socket-Konfiguration: autoConnect=false, reconnection=false; keine Connection-State-Recovery zur Wiederaufnahme einer Teilnahme. Listener vor Connect registrieren, stabile Referenzen verwenden, nicht doppelt registrieren. Vor jedem Beitritt neue Verbindungsidentität, keine Wiederverwendung des alten Teilnahmezustands.

```mermaid
sequenceDiagram
    participant F as MultiplayerService
    participant G as Gateway
    participant S as Multiplayer-Service
    participant R as Native Room
    F->>G: connect
    G->>G: serverseitige UUID in socket.data
    F->>G: Join(matchId)
    G->>S: validierter Join mit Kontext
    S->>S: Existenz und Verbindung prüfen
    S->>R: Teilnahme / Room koordinieren
    S->>S: Zuschaueraufnahme atomar abschließen
    S-->>G: Zustand erfasst
    G-->>F: Join-ACK mit initialem empfängerbezogenem Snapshot
    F->>F: Join abschließen
```

Join-ACK mit initialem Snapshot muss zum aktuellen Versuch gehören. Nachfolgende reguläre Events werden erst nach diesem ACK geordnet zugestellt. Bei fehlgeschlagenem oder nicht bestätigtem Join Verbindung vollständig trennen, lokale Daten, Listener und ausstehende Aktionen bereinigen. Ein technisch fehlgeschlagener Join bietet manuelle Wiederholung mit neuer Verbindung; nicht existentes bzw. ungültiges Spiel bietet Rückkehr ohne automatische Weiterleitung. Pro Socket höchstens ein laufender Join (weiteren ablehnen); Join koordiniert Room, Match und socket.data vollständig oder rollt Teiländerungen zurück. Bei Disconnect Verbindung unmittelbar als beendet markieren, wartende Aktionen vor Mutation erneut auf gültigen Kontext prüfen und unter Spiel-ID-Sperre bereinigen. Bereits abgeschlossene Aktionen nicht rückwirkend stornieren. Disconnect während Join verhindert bzw. bereinigt einen verspäteten Commit. Join mehrfach auf derselben Verbindung erzeugt keine doppelte Teilnahme; anderes Spiel erfordert neue Verbindung.

## 6.4 Multiplayer-Spielzustände

```mermaid
stateDiagram-v2
    [*] --> WAITING
    WAITING --> PLAYING: zweiter Platz belegt / neue Begegnung
    PLAYING --> RESULT: beide gültigen Züge bestätigt
    RESULT --> PLAYING: 3 Sekunden / nächste Runde
    PLAYING --> WAITING: Platz wird frei / Begegnung löschen
    RESULT --> WAITING: Platz wird frei / Timer abbrechen
    WAITING --> WAITING: Teilnehmerwechsel ohne zweiten Spieler
```

Zuschauerwechsel beeinflussen Begegnung, Runde und Timer nicht. Seat ist nur für Zuschauer und freie Plätze zulässig. Release ist nur für den eigenen Platz zulässig; Spieler bleiben als Zuschauer im Spiel. Bei konkurrierender Platzwahl gewinnt genau eine Aktion. Seat, Release und Play prüfen den aktuellen Zustand unter derselben Sperre wie die Mutation, ohne Ressourcenversion. Zwei gültige Spielzüge derselben Runde werden unabhängig angenommen. Zuschauerwechsel beeinflussen die Annahme nicht. Bei Platzfreigabe und Play entscheidet die Reihenfolge; endet die Begegnung zuerst, ist der Zug unzulässig. Bei zustandsbedingter Ablehnung bleibt eine noch zulässige lokale Gestenauswahl erhalten; weitere Mutationen erfordern manuelle Zustandsabfrage. Beim Freiwerden eines Platzes werden Begegnung, Gesten und Historie unmittelbar verworfen; nie nachträglich eine unvollständige Runde offenlegen. Die verbleibende Spielerpartei erhält eine nicht blockierende Benachrichtigung, ebenso beim erneuten Besetzen des zweiten Platzes.

```mermaid
sequenceDiagram
    participant A as Spieler 1
    participant G as Gateway
    participant S as Multiplayer-Service / Domain
    participant B as Spieler 2
    participant V as Zuschauer
    A->>G: Play(move, encounterId, roundNumber)
    G->>S: Play mit Socket-Akteur
    S->>S: Phase / Rolle / Begegnung / Runde / Einmaligkeit prüfen
    S-->>G: Zustandsänderung
    G-->>A: Snapshot mit eigener Geste
    G-->>B: Snapshot ohne fremde Geste
    G-->>V: Snapshot nur Bestätigungsstatus
    G-->>A: ACK
    B->>G: Play(move, encounterId, roundNumber)
    G->>S: Aktuellen Zustand prüfen, gültigen zweiten Zug verarbeiten
    S->>S: Ergebnis einmal berechnen, Historie ergänzen, Timer starten
    S-->>G: RESULT
    G-->>A: erlaubter RESULT-Snapshot
    G-->>B: erlaubter RESULT-Snapshot
    G-->>V: erlaubter RESULT-Snapshot
    G-->>B: ACK
    Note over S: 3 Sekunden, Begegnungs-ID und Rundennummer prüfen
    S->>S: neue Runde ohne Gesten
    S-->>G: PLAYING
    G-->>A: neuer Snapshot
    G-->>B: neuer Snapshot
    G-->>V: neuer Snapshot
```

Der Multiplayer-Service besitzt maximal einen Ergebnis-Timer je Spiel. Callback prüft Begegnungs-ID, Rundennummer und RESULT unter derselben Nebenläufigkeitsregel wie Commands. Beim Ende der Begegnung oder Entfernen des Matches abbrechen. Keine clientseitige Ergebniszeitsteuerung, keine Zeitstempel im Snapshot; spät beitretende Zuschauer erhalten RESULT bis zum nächsten Serverübergang. Keine Inaktivitätsfrist. Lokale Auswahl bei neuer Runde, Begegnung oder Rollenwechsel zurücksetzen.

## 6.5 Eventstream und unsichere Command-Rückmeldung

```mermaid
sequenceDiagram
    participant F as Frontend
    participant G as Gateway
    participant S as Multiplayer-Service
    F->>G: Command
    G->>S: validieren / verarbeiten
    S-->>G: geordnete Zustandsänderung
    G-->>F: minrps.match.updated (empfängerbezogen)
    Note over F,G: ACK fehlt / 10 s Timeout
    F->>F: mutierende Aktionen sperren
    F->>F: Hinweis und manuelle Aktualisierung anbieten
    Note over F: Nutzer löst Sync ausdrücklich aus
    F->>G: Sync
    G->>S: Zustand lesen
    S-->>G: konsistenter Zustand
    G-->>F: Sync-ACK mit zulässigem Snapshot
    F->>F: aktuellen Zustand übernehmen
    Note over F: ursprüngliche Aktion nur manuell und falls noch zulässig
```

Der Service stellt ein read-only RxJS Observable für alle erfolgreichen Zustandsänderungen bereit (Join, Seat, Release, Play, Timer, Disconnect). Gateway abonniert einmal, projiziert für jeden Empfänger und sendet in Mutationsreihenfolge. Zustände müssen zum Zeitpunkt der Mutation unveränderlich erfasst oder synchron projiziert werden; kein verspätetes Senden alter Snapshots durch asynchrone Projektion. Sync liefert den aktuellen Snapshot direkt im Erfolgs-ACK in derselben Ordnung, nur an den Anfragenden. Join-ACK enthält initialen Snapshot; kein zusätzliches Connected-Event. Keine globale Eventbus-Infrastruktur. Snapshots enthalten keine Ressourcenversion.

Während eines mutierenden Commands ist die lokale Verarbeitung gesperrt. Seat/Release/Play veröffentlichen den aus der Mutation resultierenden Snapshot vor ihrem Erfolgs-ACK an den betroffenen Client; die geordnete Ausgabe erfolgt innerhalb derselben Konsistenzgrenze. Der Client übernimmt alle gültigen Snapshots in Empfangsreihenfolge; nur der ACK der aktuell ausstehenden Aktion beendet PENDING, niemals ein beliebiges Event. Ein Erfolg-ACK allein erfindet keinen fachlichen Zustand. Join-/Sync-ACK enthalten ihren Snapshot direkt. Nur ein erfolgreicher aktueller Sync-ACK mit gültigem Snapshot hebt SYNC_REQUIRED auf. Eindeutige Ablehnung ohne Zustandsänderung gibt nur bei anderen Commands als Play die weiterhin erlaubte Aktion wieder frei. Jede serverseitige Play-Ablehnung erfordert manuelle Sync-Anfrage vor weiteren Mutationen; Auswahl bleibt nur in derselben noch laufenden und unbestätigten Runde erhalten. Timeout oder unbekannter Ausgang zeigt einen Hinweis und sperrt mutierende Aktionen bis zur erfolgreichen, ausdrücklich vom Nutzer ausgelösten lesenden Sync-Anfrage. Keine automatische Klärungsanfrage. Reguläre Snapshots bleiben sichtbar, heben die Sperre jedoch nicht auf. Bei Ablehnung aufgrund eines inzwischen veränderten Zustands gilt dieselbe manuelle Klärung; der unzulässige Command wird ohne Mutation abgelehnt. Scheitert der Sync, bleibt die Teilnahme bestehen und eine erneute manuelle Anfrage möglich. Verlassen bleibt möglich. Verspätete ACKs, ungültige Snapshots und Antworten aus alten Verbindungen oder Aktionskontexten dürfen aktuelle Aktionen nicht entsperren oder überschreiben. Keine automatischen Mutations-Retries, keine gepufferten Commands nach Disconnect.

## 6.6 Disconnect und Navigation

```mermaid
sequenceDiagram
    participant F as Frontend
    participant G as Gateway
    participant S as Multiplayer-Service
    participant O as Andere Teilnehmer
    F->>G: Disconnect oder erkannter Transportverlust
    G->>S: Bereinigen anhand socket.data
    S->>S: Teilnehmer entfernen, ggf. Begegnung/Timer beenden
    S->>S: Leeren Match-Eintrag entfernen
    S-->>G: Zustandsänderung
    G-->>O: neuer erlaubter Snapshot
    Note over F: Bei unfreiwilligem Verlust: Übersicht mit Hinweis
```

Bei erkanntem Disconnect sofort bereinigen; wiederholte Bereinigung ist unschädlich. Native Room-Mitgliedschaft endet mit Disconnect. Bei technischem Join-Fehler gilt die Join-Fehleransicht statt automatischer Übersichtsnavigation. Bewusstes Verlassen nutzt den bestehenden leaveGameGuard (inkl. direktem Spiel-ID-Wechsel, auch bei wiederverwendeter Route) und beforeunload soweit unterstützt. Abbruch lässt Teilnahme unverändert. Unfreiwilliger Verlust umgeht die Abfrage und beendet auch eine offene Bestätigung. Browser-Abfragen sind browserabhängig; Multiplayer läuft während eines Dialogs weiter. Reguläres Verlassen: Singleplayer zur minRPS-Startseite, Multiplayer zur Übersicht. Bestätigte Browser-Aktionen werden nicht umgelenkt. Listener und Timer beim Lifecycle-Ende aufräumen.

## 6.7 Singleplayer

```mermaid
sequenceDiagram
    participant U as Spieler
    participant F as SingleplayerService
    participant A as REST API
    participant D as Ergebnisregel
    U->>F: Geste auswählen und bestätigen
    F->>F: Auswahl sperren, Versuch identifizieren
    F->>A: POST /minrps/play
    A->>A: unabhängige gleichverteilte Zufallsgeste
    A->>D: beide Gesten auswerten
    D-->>A: neutrales Ergebnis
    A-->>F: beide Gesten und Ergebnis
    F->>F: Kontext prüfen, Historie einmal ergänzen
    F-->>U: Ergebnis 3 Sekunden
    F->>F: neue Runde ohne Vorauswahl
```

```mermaid
stateDiagram-v2
    [*] --> Selecting
    Selecting --> Pending: Bestätigung
    Pending --> Unavailable: serverseitig abgelehnt / Geste erhalten
    Pending --> Result: gültige Antwort
    Pending --> Unavailable: unbekannter Ausgang / Runde verwerfen
    Selecting --> Unavailable: erkannter Verbindungsfehler
    Result --> Selecting: 3 Sekunden und verfügbar
    Result --> Unavailable: Ergebnisphase beendet und nicht verfügbar
    Unavailable --> Unavailable: manuelle Health-Prüfung fehlgeschlagen
    Unavailable --> Selecting: Health-Prüfung erfolgreich
```

Backend speichert keine Singleplayer-Begegnung. Frontend identifiziert Begegnung, Runde und jeden Request-Versuch lokal, bricht nicht mehr benötigte Requests nach Möglichkeit ab und ignoriert alte Antworten und Timer. Historie wird beim gültigen Ergebnis sofort ergänzt und auf zehn begrenzt. Bei jeder serverseitigen Ablehnung bleibt die gültige Auswahl für dieselbe Runde erhalten und weitere Bestätigung ist bis zur erfolgreichen ausdrücklich ausgelösten GET /health-Prüfung gesperrt. Bei unbekanntem Ergebnis wird die Runde mit Hinweis verworfen; keine automatische Wiederholung und keine nachträgliche Wertung. Bei Verbindungsfehler verbleibt die Ansicht mit bisheriger Historie; Bestätigen ist gesperrt bis erfolgreicher manueller GET /health. Keine automatische Verfügbarkeitsabfrage. Bereits erhaltene Ergebnisse bleiben gültig und die Ergebnisphase endet regulär. Nach einer verworfenen Runde startet ohne Vorauswahl eine neue Runde; bei eindeutig nicht angenommenem Zug bleibt nach erfolgreicher manueller Prüfung die weiterhin gültige Auswahl erhalten. Erneutes Öffnen oder Reload erzeugt neue Begegnung und leere Historie.

Gemeinsamer Plattform-Auth-Command aktualisiert den serverseitig validierten Kontext in derselben Verbindung. Plattformzugriff vor Aufbau, Join, jedem Command und geschützter Ausgabe prüfen. Bei entfallenem Zugriff keine weiteren geschützten Zustände, Teilnahme unter Spiel-ID-Sperre bereinigen und Verbindung beenden. Änderungen von Anmeldestatus, Plattformrolle oder Profil allein lösen keinen Disconnect und keinen Reset aus, solange der Zugriff weiterhin zulässig und die Spielansicht geöffnet ist. Entfällt die Zugriffsberechtigung, Teilnahme beenden; reguläre Abmeldung und Navigation folgen den Plattformregeln.
