# 5. Anhänge

## Inhaltsverzeichnis

- [5.1 Begriffe](#51-begriffe)
- [5.2 Bewusst akzeptierte fachliche Einschränkungen](#52-bewusst-akzeptierte-fachliche-einschränkungen)
- [5.3 Entscheidungsgrundlage](#53-entscheidungsgrundlage)

## 5.1 Begriffe

| Begriff           | Bedeutung                                                                                                                   |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Nutzer            | Person, die minRPS verwendet.                                                                                               |
| Multiplayer-Spiel | Öffentlich zugängliches, benanntes Spiel mit eigener dauerhafter Identität und zwei Spielerplätzen.                         |
| Teilnehmer        | Eigenständige Teilnahme an einem Multiplayer-Spiel, insbesondere pro Browser-Tab.                                           |
| Spieler           | Teilnehmer, der einen der beiden Spielerplätze belegt; im Singleplayer die menschliche oder computergesteuerte Spielpartei. |
| Zuschauer         | Teilnehmer ohne Spielerplatz.                                                                                               |
| Begegnung         | Zeitraum, in dem dieselben zwei Teilnehmer die beiden Spielerplätze belegen; im Singleplayer die aktuelle Spielansicht.     |
| Runde             | Ein Durchlauf von Gestenauswahl bis Ergebnisermittlung oder Abbruch.                                                        |
| Vollständig leer  | Kein Spielerplatz belegt und kein Zuschauer anwesend.                                                                       |

## 5.2 Bewusst akzeptierte fachliche Einschränkungen

- Nicht aktive, aber verbundene Teilnehmer können Plätze dauerhaft blockieren. Andere Nutzer können sie nicht entfernen, jedoch andere Spiele wählen oder erstellen.
- Unbenutzte Multiplayer-Spiele bleiben bis zur manuellen Löschung bestehen; die Spielübersicht kann entsprechend wachsen.
- Anonyme Teilnahme über mehrere Browser-Tabs erlaubt auch das Spielen gegen sich selbst.
- Die öffentliche Spielübersicht kann bis zur nächsten Aktualisierung veraltete Belegungsinformationen zeigen. Aktuelle Zustände haben bei Aktionen Vorrang.
- Ein Verbindungsabbruch beendet die Multiplayer-Teilnahme und bei Spielern die bisherige Begegnung. Es gibt keine Platzreservierung oder Wiederherstellung.
- Alle Multiplayer-Spiele sind öffentlich; eine private Begegnung ist nicht erzwingbar.
- Browserseitige Sicherheitsabfragen sind von der Unterstützung des Browsers abhängig.
- Fachlich unbegrenzte Spiel- und Zuschaueranzahlen bedeuten keine Zusage unbegrenzter technischer Kapazitäten.

## 5.3 Entscheidungsgrundlage

Die fachliche Ausarbeitung in Issue #328 umfasst die Entscheidungen F01 bis F84. Die zuletzt abgestimmte Fassung gilt. Insbesondere wurde die ursprünglich vorgesehene automatische Löschung (F15) widerrufen; die davon abhängige Löschfrist bei Serverneustart (F75) entfällt. Es gilt ausschließlich die manuelle Löschung vollständig leerer Spiele. Die Kapitel dieser SRS gruppieren die Entscheidungen thematisch statt nach der Reihenfolge der Abstimmung.

Für technische Konkretisierung und übergreifende Vorgaben siehe [Kapitel 2](02-references.md), für fachliche Prüfszenarien [Kapitel 4](04-verification.md).
