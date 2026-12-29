# 6. Laufzeitsicht

## Inhaltsverzeichnis

- [6.1 Erstellen, Beitreten und Sitzwahl](#61-erstellen-beitreten-und-sitzwahl)
- [6.2 Turnier- und Handzustände](#62-turnier--und-handzustände)
- [6.3 Spieleraktion, Timeout und Handabschluss](#63-spieleraktion-timeout-und-handabschluss)
- [6.4 Ausscheiden, Pause, Fortsetzen und Abbruch](#64-ausscheiden-pause-fortsetzen-und-abbruch)
- [6.5 Disconnect, Verbindungswechsel und Recovery](#65-disconnect-verbindungswechsel-und-recovery)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/06-runtime-view.md).

Alle Abläufe sind Soll-Konzeption. Die konkreten fachlichen Regeln und Zeiten stehen in der [SRS](../../business/minpoker/03-specific-requirements.md).

## 6.1 Erstellen, Beitreten und Sitzwahl

REST Create autorisiert User/Admin, validiert den Turniernamen nach MINFACTORY-REQ-092 und speichert eine wartende Partie mit UUID und Eigentümer. Die öffentliche Liste ist ohne Login verfügbar; eigene Liste ist geschützt. Der Link bleibt bis zur Löschung stabil.

```mermaid
sequenceDiagram
  participant C as Client
  participant G as Gateway
  participant S as TournamentService
  participant R as Repository
  C->>G: Connect mit Identitätsnachweis
  G->>S: Principal verifizieren / Session binden
  C->>G: Join(gameId, commandId, name)
  G->>S: validierter Join
  S->>R: Transaktion: Partie, Name und exklusive Teilnahme prüfen und reservieren
  R-->>S: Commit
  S-->>G: öffentliche und berechtigte private Projektion
  G-->>C: Snapshot und Ergebnis
  C->>G: Seat(commandId, seat)
  G->>S: Sitzwahl
  S->>R: Sperren, validieren, speichern
  R-->>S: Commit oder Konflikt
  G-->>C: Ergebnis / aktueller Snapshot
```

Join prüft Existenz, Sperre, laufende Teilnahme, terminalen Zustand und gemeinsamen Zeichenvorrat sowie Eindeutigkeit des Teilnehmernamens vor Room-Zutritt. Die Name-/Teilnahme-Zuordnung wird gemeinsam gespeichert. Der Name gilt ab Beitritt für Zuschauer und Spieler und wird durch Seat nicht verändert. Bei konkurrierendem Namensanspruch oder fehlgeschlagenem Join bleibt der gültige Zustand unverändert; eine terminale Summary benötigt keine Live-Teilnahme. Zwei konkurrierende Sitzansprüche: erster gültiger Commit gewinnt, der andere erhält einen Fehler und bleibt Zuschauer.

Vor Teilnahme als Account muss eine der Browsersitzung zugeordnete laufende Gastteilnahme ausdrücklich beendet werden. Bei Leave oder Entfernung einer wartenden Teilnahme werden Name, Sitz und Teilnahme in derselben Transaktion freigegeben; gesperrte Teilnehmer erhalten keine weiteren Room-Updates. Bei Accountlöschung in einer fremden wartenden Partie gilt derselbe Freigabeablauf mit Entzug alter Berechtigungen.

## 6.2 Turnier- und Handzustände

```mermaid
stateDiagram-v2
  [*] --> Waiting
  Waiting --> Active: Start
  Active --> Paused: Pause / alle Sit-out / Neustart
  Paused --> Active: Resume
  Active --> Finished: Gewinner
  Paused --> Finished: Ausscheiden führt zum Ende
  Active --> Aborted: Abbruch
  Paused --> Aborted: Abbruch
  Finished --> [*]: Delete
  Aborted --> [*]: Delete
  Waiting --> [*]: Delete
```

Active umfasst Dealer-Ziehung, laufende Hand und Ergebnisphase; Paused erhält die unterbrochene Phase. Es gibt keinen Zwischenzustand für Abbruch. Die erste Hand startet erst nach Dealer-Ziehung; aktive Zeit und erster Blind-Timer beginnen gemeinsam. Start prüft mindestens zwei verbundene sitzende Teilnehmer, initialisiert die Stacks, speichert den Turnierstand vor der ersten Hand und erzeugt den flüchtigen Deckzustand serverseitig.

```mermaid
stateDiagram-v2
  [*] --> Preflop
  Preflop --> Flop: Wettrunde abgeschlossen
  Flop --> Turn: Wettrunde abgeschlossen
  Turn --> River: Wettrunde abgeschlossen
  River --> Settlement: Showdown
  Preflop --> Settlement: nur ein Berechtigter
  Flop --> Settlement: nur ein Berechtigter
  Turn --> Settlement: nur ein Berechtigter
  Preflop --> Runout: kein weiteres Setzen
  Flop --> Runout: kein weiteres Setzen
  Turn --> Runout: kein weiteres Setzen
  Runout --> Settlement: Board vollständig
  Settlement --> Result: atomare Potverteilung
  Result --> [*]: nächste Hand oder Turnierende
```

Bei einer sofortigen Annullierung kann jede noch offene Hand direkt verlassen werden; eine bereits abgeschlossene Ergebnisphase wird nicht rückwirkend annulliert. Runout legt berechtigte Karten offen und gibt verbleibende Board-Stufen zeitgesteuert aus. Die Handphase ist unabhängig vom Turnierstatus.

## 6.3 Spieleraktion, Timeout und Handabschluss

```mermaid
sequenceDiagram
  participant C as Client
  participant A as Application Service
  participant D as Domain
  participant DB as Repository
  C->>A: Action(commandId, handId, turnId, totalBet)
  A->>A: Partie serialisieren und aktuellen Zustand prüfen
  A->>D: Identität, Zug, Betrag, Regelprüfung
  D-->>A: Neuer Zustand oder Regelverletzung
  alt Gültige Aktion ohne Handabschluss
    A->>A: Flüchtigen Handzustand atomar aktualisieren
    A-->>C: ACK und sichere Projektionen
  else Vollständiger Handabschluss
    A->>DB: Turnierstand und Handzähler atomar speichern
    DB-->>A: Commit
    A-->>C: ACK und bestätigtes Ergebnis
  else Regelverletzung
    A-->>C: Fehler ohne Mutation
  end
```

Timer-Aktionen durchlaufen denselben Mutationspfad mit eigener deterministischer Command-ID und erwarteter Timer-/Turn-Generation. Bei Konkurrenz gewinnt die zuerst akzeptierte gültige Aktion; alte Timer sind wirkungslos. Eine fehlgeschlagene Mutation ändert keinen fachlichen Zustand. Der Client sperrt nach unklarem Ausgang konkurrierende Aktionen bis zur ausdrücklich ausgelösten lesenden Zustandsklärung. Keine automatische oder blinde Wiederholung.

Bei Rundenabschluss legt die Domain die nächste Kartenstufe fest. Sind mehrere Spieler gewinnberechtigt und keine weiteren Einsätze möglich, erfolgt Runout; bleibt nur einer, erfolgt sofortiger Gewinn ohne zusätzliche Karten. Ungecallte Beträge werden zurückgegeben, Pots aus Beitragshöhen gebildet, pro Pot berechtigte Hände bewertet und Restchips nach SRS verteilt. Potverteilung, Platzierungen und Handzähler bilden einen Commit. Die Ergebnisphase hält fünf Sekunden; freiwillige Aufdeckung ist nur in dieser Phase zulässig und verändert die Dauer nicht. Danach nächste Hand oder Veröffentlichung der terminalen Summary. Steht das Turnierende fest, wird keine automatische Sit-out-Pause ausgelöst. Blind-Level-Wechsel erfolgt ausschließlich vor Beginn der nächsten Hand.

## 6.4 Ausscheiden, Pause, Fortsetzen und Abbruch

- Freiwillige Aufgabe (bestätigt) oder Entfernen wird als Command ausgeführt. Die Root erhält gebundene Einsätze, entfernt Reststack und Sitz, setzt Platzierung und Sperre bei Entfernung. All-in-Ausscheiden wird vorgemerkt und erst nach Abrechnung vollzogen.
- Pause friert alle fachlichen Restzeiten und Phase ein. Sit-out-Deaktivierung sowie Ausscheiden/Entfernen bleiben zulässig. Ist dadurch das Turnierende erreicht, wird die offene Hand regulär abgewickelt; es beginnt keine neue Hand. Sonst bleiben Timer eingefroren.
- Resume prüft Ersteller und mindestens einen aktiven verbleibenden Spieler, erzeugt neue Timer-Generationen mit Restzeiten. Automatische Pause verwendet denselben Übergang.
- Sofortiger Turnierabbruch annulliert eine offene Hand, erstattet gebundene Einsätze einschließlich der aus dem Turnier zu entfernenden Rückerstattung an bereits ausgeschiedene Spieler, invalidiert Timer und speichert Summary ohne Gewinner. Bereits feststehende Plätze bleiben. Keine Kartenoffenlegung und keine zusätzliche Handzählung.
- Reguläres Ende speichert Summary mit Gewinner. Null verbleibende Spieler führen zum Abbruch nach SRS. Löschen ist nur wartend oder terminal zulässig; DB-Löschung und Teilnahmefreigabe sind atomar, anschließend werden Räume und Timer bereinigt.

## 6.5 Disconnect, Verbindungswechsel und Recovery

```mermaid
sequenceDiagram
  participant C as Client
  participant A as Application Service
  participant DB as Repository
  Note over A,DB: Neustart: keine alten Socket-Sessions gültig
  A->>DB: Letzten dauerhaft bestätigten Turnierstand laden
  A->>DB: Unterbrochenes Turnier pausiert speichern
  Note over A: Laufende Hand verwerfen, keine Rekonstruktion
  C->>A: Manuelle Wiederverbindung mit Principal und Partie-ID
  A->>DB: Teilnahme, Sperre und aktuellen Zustand prüfen
  A-->>C: Vollständiger berechtigter Snapshot
  C->>A: Ersteller Resume
  A-->>C: Neuer Handzustand mit neuer Hand-ID
```

Disconnect ist keine Aufgabe. Die aktive Session wird nur bei passender Generation als getrennt markiert; ein verspäteter Disconnect eines ersetzten Sockets hat keine Auswirkung. Der Zug-Timeout greift wie in MINPOKER-REQ-051–MINPOKER-REQ-057. Manuelle Wiederverbindung mit demselben Principal ersetzt die alte Verbindung und erhält den gültigen Sit-out. Bei Gästen ist nur der Nachweis innerhalb der aktuellen Browsersitzung verwendbar. Nach Verlust des Gastnachweises bleiben Teilnahme und Sitzreservierung bestehen; der Ersteller kann den Teilnehmer entfernen. Kein automatischer Sitzentzug oder Reconnect aufgrund Browser-Schließen, Reload oder Disconnect; eine neue Identität darf den alten Sitz nicht übernehmen. Nach einem Backend-Neustart bleibt der bestätigte Turnierstand erhalten, die offene Hand wird verworfen und das Turnier pausiert. Fortsetzen beginnt eine neue Hand. Bei nicht zuverlässig lesbarem persistentem Turnierstand erfolgt ein gekennzeichneter Abbruch mit ausschließlich verlässlichen Daten. Die Zeit der verworfenen Hand zählt nicht zur aktiven Turnierzeit. Details stehen in Kapitel 8 und 11.
