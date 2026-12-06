# 5. Anhänge

## 5.1 Begriffe

| Begriff | Bedeutung |
| --- | --- |
| Partie | Ein öffentlicher Tisch mit genau einem Turnier und dauerhaftem Partielink bis Löschung |
| Turnier | Single-Table-Sit-and-Go mit festem Startstack und steigenden Blinds |
| Hand | Einzelner Pokerdurchlauf vom Austeilen bis zum regulären Ergebnis oder zur Annullierung |
| Stack | Nicht eingesetzte, einem Spieler zugeordnete Chips |
| SB / BB | Small Blind / Big Blind |
| Dealer / Button | Position, von der die Blind- und Zugreihenfolge abgeleitet wird |
| Heads-up | Spiel mit zwei verbleibenden Spielern |
| All-in | Einsatz des gesamten verfügbaren Stacks |
| Sit-out | Vorübergehende Abwesenheit ohne Aufgabe des Sitzplatzes |
| Main Pot / Side Pot | Hauptpot bzw. zusätzlicher Pot mit eigener Gewinnberechtigung |
| Showdown | Vergleich der noch gewinnberechtigten Hände |
| Summary | Dauerhaft lesbares Turnierergebnis bis zur Löschung der Partie |

## 5.2 Handrangfolge

Von höchster zu niedrigster Wertigkeit:

1. Straight Flush (Royal Flush ist der höchste Straight Flush).
2. Four of a Kind.
3. Full House.
4. Flush.
5. Straight (Ass kann in A-2-3-4-5 als niedrigste Karte zählen).
6. Three of a Kind.
7. Two Pair.
8. One Pair.
9. High Card.

Bei gleicher Kategorie entscheiden die relevanten Kartenränge und gegebenenfalls Kicker entsprechend den regulären Hold’em-Regeln. Sind die besten fünf Karten gleichwertig, liegt ein Gleichstand vor; Kartenfarben brechen keinen Gleichstand.

## 5.3 Bewusste Vereinfachungen

- Ein Turnier pro Tisch, keine individuellen Parameter.
- Keine Burn Cards.
- Gleichzeitiges Ausscheiden durch dieselbe Potverteilung führt zu geteilter Platzierung statt Stack-Tiebreak.
- Sofortiger Turnierabbruch annulliert eine laufende Hand.
- Keine öffentlich abrufbare Handhistorie, kein Chat, keine Animationen und keine Soundeffekte.

## 5.4 Noch zu bestätigende fachliche Details

Die folgenden Punkte betreffen Schnittstellen zwischen bereits abgestimmten Regeln. Sie sind ausdrücklich keine neuen verbindlichen Produktentscheidungen und blockieren nicht die Dokumentation der übrigen Anforderungen.

| Thema | Zu klären |
| --- | --- |
| Freiwilliges Zeigen ohne Showdown | Exakter Zeitraum, in dem der Gewinner beide Karten freiwillig zeigen kann (z. B. während der fünfsekündigen Ergebnisanzeige). |
| Abbruch nach Ausscheiden innerhalb derselben Hand | Wie die Rückerstattung eines Einsatzes an einen bereits freiwillig ausgeschiedenen oder entfernten Spieler mit der Entfernung seines Reststacks zu vereinbaren ist; feststehende Platzierungen bleiben erhalten. |
| Ende durch freiwilliges Ausscheiden | Wie eine noch offene Hand behandelt wird, wenn während der Hand nur noch ein Turnierteilnehmer oder kein Teilnehmer verbleibt; insbesondere Gewinnberechtigung bei offenen Pots und ausstehenden All-in-Ausscheidungen. |
| Pausierter Zustand | Ob und wann freiwillige Aufgabe oder Entfernung eines Spielers während der Pause sofort zu einer Endentscheidung führen; die eingefrorenen spielrelevanten Abläufe müssen gewahrt bleiben. |
| Beitritt vor Start | Behandlung einer Sperrfreigabe vor Start hinsichtlich erneuter Sitzplatzwahl und Reservierung bereits genutzter Namen eines nicht ins Turnier gestarteten Teilnehmers. |
| Pot-Schnellauswahl | Präzise Berechnungsbasis der Pot- und Halbpot-Schaltflächen bei offenem Call und bereits gesetzten Beträgen; Umrechnung und Rundung direkter BB-Eingaben. |
| Fehlerbedingter Abbruch | Umfang der Summary, falls einzelne Daten nicht zuverlässig wiederherstellbar sind; keine erfundenen Angaben. |
| Blind-Timer | Exakter Startzeitpunkt des ersten Blind-Levels relativ zur Dealer-Ziehung; aktive Turnierzeit beginnt verbindlich mit der ersten Hand. |

Die Klärung erfolgt fachlich vor der Umsetzung der jeweils betroffenen Regel; technische Architekturentscheidungen sind nicht Gegenstand dieser SRS.
