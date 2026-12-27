# Result History

## Inhaltsverzeichnis

- [3.1 Einsatzbereich](#31-einsatzbereich)
- [3.2 Darstellung](#32-darstellung)
- [3.3 Barrierefreiheit](#33-barrierefreiheit)

## 3.1 Einsatzbereich

Dieses Muster beschreibt die visuelle Darstellung abgeschlossener minRPS-Rundenergebnisse für Zuschauer. Fachliche Regeln zu Anzahl, Reihenfolge und Ergebnisperspektive stehen in [MINRPS-REQ-083 bis MINRPS-REQ-086](../../business/minrps/03-specific-requirements.md#37-ergebnishistorie).

## 3.2 Darstellung

Die Zuschaueransicht kennzeichnet den Gewinner direkt in jedem Historieneintrag:

| Rundenergebnis | Zeichen | Hintergrund  |
| -------------- | ------- | ------------ |
| Sieg Spieler 1 | `1`     | `blue-300`   |
| Sieg Spieler 2 | `2`     | `red-300`    |
| Unentschieden  | `-`     | `yellow-300` |

## 3.3 Barrierefreiheit

Das Zeichen benennt das Ergebnis sichtbar; die Hintergrundfarbe unterstützt die Unterscheidung und vermittelt die Information nicht allein. Jeder Eintrag erhält zusätzlich eine zugängliche Beschriftung mit Gewinner oder Unentschieden.
