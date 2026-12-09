# 1. Einführung und Ziele

## Inhaltsverzeichnis

- [1.1 Anforderungen](#11-anforderungen)
- [1.2 Qualitätsziele](#12-qualitätsziele)
- [1.3 Stakeholder](#13-stakeholder)
- [1.4 Dokumentationsstatus](#14-dokumentationsstatus)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/01-introduction-and-goals.md).

## 1.1 Anforderungen

minPoker ist ein öffentliches Multiplayer-Single-Table-Turnier. Der vollständige fachliche Umfang, die bewusst ausgeschlossenen Funktionen und die konkreten Regeln stehen in der [SRS](../../business/minpoker/03-specific-requirements.md). Diese Dokumentation leitet daraus eine technische Zielarchitektur ab, ohne fachliche Regeln zu ersetzen.

| SRS      | Architekturrelevanter Treiber                                                              |
| -------- | ------------------------------------------------------------------------------------------ |
| MP-01/02 | Gast- und Accountidentität, exklusive Teilnahme, feste Sitzplätze, öffentlicher Zugriff    |
| MP-03–07 | Deterministische serverseitige Turnier-/Handregeln, Chip- und Kartenintegrität             |
| MP-08/09 | Autoritative Timer, Pause, Disconnect, Ausscheiden und Abbruch                             |
| MP-10/11 | Sichere öffentliche/private Projektionen, responsive Darstellung und persistentes Ergebnis |
| MP-12    | Dauerhafte Zustände, atomare Commands, Wiederherstellung und Vertraulichkeit               |

## 1.2 Qualitätsziele

Priorität: Korrektheit und Informationsschutz vor Komfort, Wiederherstellbarkeit vor flüchtigem Durchsatz, einfache Wartbarkeit vor spekulativer Skalierung. Die überprüfbaren Szenarien stehen in [Kapitel 10](10-quality-requirements.md).

## 1.3 Stakeholder

| Stakeholder       | Erwartung                                                                     |
| ----------------- | ----------------------------------------------------------------------------- |
| Spieler und Gäste | Faire, konsistente Partie und sichere Wiederverbindung                        |
| Zuschauer         | Aktueller öffentlicher Zustand ohne private Informationen                     |
| Ersteller         | Verlässliche Verwaltung unabhängig von eigener Teilnahme                      |
| Entwickler        | Nachvollziehbare Zuständigkeiten und testbare Regeln                          |
| Betreiber         | Sicherer Betrieb, Migrationen und Wiederherstellung ohne stille Datenverluste |

## 1.4 Dokumentationsstatus

Ist-Aussagen beziehen sich auf den in der [Übersicht](README.md) verlinkten Commit. Alle als Soll bezeichneten Abschnitte sind Entwurfsentscheidungen für das Review; bestehender Code wird im Rahmen dieses Tickets nicht verändert.
