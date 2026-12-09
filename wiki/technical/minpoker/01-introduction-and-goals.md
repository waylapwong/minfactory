# 1. Einführung und Ziele

## Inhaltsverzeichnis

- [1.1 Anforderungen](#11-anforderungen)
- [1.2 Qualitätsziele](#12-qualitätsziele)
- [1.3 Stakeholder](#13-stakeholder)
- [1.4 Dokumentationsstatus](#14-dokumentationsstatus)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/01-introduction-and-goals.md).

## 1.1 Anforderungen

minPoker ist ein öffentliches Multiplayer-Single-Table-Turnier. Der vollständige fachliche Umfang, die bewusst ausgeschlossenen Funktionen und die konkreten Regeln stehen in der [SRS](../../business/minpoker/03-specific-requirements.md). Diese Dokumentation leitet daraus eine technische Zielarchitektur ab, ohne fachliche Regeln zu ersetzen.

| SRS                               | Architekturrelevanter Treiber                                                                  |
| --------------------------------- | ---------------------------------------------------------------------------------------------- |
| MINPOKER-REQ-001–MINPOKER-REQ-016 | Gast- und Accountidentität, exklusive Teilnahme, feste Sitzplätze, öffentlicher Zugriff        |
| MINPOKER-REQ-017–MINPOKER-REQ-050 | Deterministische serverseitige Turnier-/Handregeln, Chip- und Kartenintegrität                 |
| MINPOKER-REQ-051–MINPOKER-REQ-063 | Autoritative Timer, Pause, Disconnect, Ausscheiden und Abbruch                                 |
| MINPOKER-REQ-064–MINPOKER-REQ-076 | Sichere öffentliche/private Projektionen, responsive Darstellung und persistentes Ergebnis     |
| MINPOKER-REQ-077–MINPOKER-REQ-083 | Dauerhafter Turnierstand an Handgrenzen, flüchtige Hände, atomare Commands und Vertraulichkeit |

## 1.2 Qualitätsziele

Es gelten die [plattformweiten Qualitätsprioritäten](../minfactory/01-introduction-and-goals.md). Poker-spezifische Chip- und Kartenintegrität sowie Geheimhaltung bleiben verbindliche Anforderungen. Die überprüfbaren Szenarien stehen in [Kapitel 10](10-quality-requirements.md).

## 1.3 Stakeholder

| Stakeholder       | Erwartung                                                                                                |
| ----------------- | -------------------------------------------------------------------------------------------------------- |
| Spieler und Gäste | Faire, konsistente Partie und sichere Wiederverbindung                                                   |
| Zuschauer         | Aktueller öffentlicher Zustand ohne private Informationen                                                |
| Ersteller         | Verlässliche Verwaltung unabhängig von eigener Teilnahme                                                 |
| Entwickler        | Nachvollziehbare Zuständigkeiten und testbare Regeln                                                     |
| Betreiber         | Sicherer Betrieb, Migrationen und Erhalt abgeschlossener Hände und transparenter Verlust laufender Hände |

## 1.4 Dokumentationsstatus

Die Zielarchitektur ist ein Entwurf für das Review.
