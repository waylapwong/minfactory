# 5. Anhänge

## Inhaltsverzeichnis

- [5.1 Begriffe](#51-begriffe)
- [5.2 Handrangfolge](#52-handrangfolge)
- [5.3 Bewusste Vereinfachungen](#53-bewusste-vereinfachungen)
- [5.4 Historische Anforderungsgruppen](#54-historische-anforderungsgruppen)

## 5.1 Begriffe

| Begriff             | Bedeutung                                                                               |
| ------------------- | --------------------------------------------------------------------------------------- |
| Partie              | Ein öffentlicher Tisch mit genau einem Turnier und dauerhaftem Partielink bis Löschung  |
| Turnier             | Single-Table-Sit-and-Go mit festem Startstack und steigenden Blinds                     |
| Hand                | Einzelner Pokerdurchlauf vom Austeilen bis zum regulären Ergebnis oder zur Annullierung |
| Stack               | Nicht eingesetzte, einem Spieler zugeordnete Chips                                      |
| SB / BB             | Small Blind / Big Blind                                                                 |
| Dealer / Button     | Position, von der die Blind- und Zugreihenfolge abgeleitet wird                         |
| Heads-up            | Spiel mit zwei verbleibenden Spielern                                                   |
| All-in              | Einsatz des gesamten verfügbaren Stacks                                                 |
| Sit-out             | Vorübergehende Abwesenheit ohne Aufgabe des Sitzplatzes                                 |
| Main Pot / Side Pot | Hauptpot bzw. zusätzlicher Pot mit eigener Gewinnberechtigung                           |
| Showdown            | Vergleich der noch gewinnberechtigten Hände                                             |
| Summary             | Dauerhaft lesbares Turnierergebnis bis zur Löschung der Partie                          |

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

## 5.4 Historische Anforderungsgruppen

Die früheren Gruppenkennungen bleiben über folgende Zuordnung nachvollziehbar. Verbindlich sind die Einzelanforderungen in [Kapitel 3](03-specific-requirements.md).

| Bisherige Kennung | Anforderungs-IDs                  |
| ----------------- | --------------------------------- |
| MP-01             | MINPOKER-REQ-001–MINPOKER-REQ-008 |
| MP-02             | MINPOKER-REQ-009–MINPOKER-REQ-016 |
| MP-03             | MINPOKER-REQ-017–MINPOKER-REQ-023 |
| MP-04             | MINPOKER-REQ-024–MINPOKER-REQ-030 |
| MP-05             | MINPOKER-REQ-031–MINPOKER-REQ-037 |
| MP-06             | MINPOKER-REQ-038–MINPOKER-REQ-044 |
| MP-07             | MINPOKER-REQ-045–MINPOKER-REQ-050 |
| MP-08             | MINPOKER-REQ-051–MINPOKER-REQ-057 |
| MP-09             | MINPOKER-REQ-058–MINPOKER-REQ-063 |
| MP-10             | MINPOKER-REQ-064–MINPOKER-REQ-071 |
| MP-11             | MINPOKER-REQ-072–MINPOKER-REQ-076 |
| MP-12             | MINPOKER-REQ-077–MINPOKER-REQ-083 |
