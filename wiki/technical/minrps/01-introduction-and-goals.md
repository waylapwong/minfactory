# 1. Einführung und Ziele

## Inhaltsverzeichnis

- [1.1 Aufgabenstellung](#11-aufgabenstellung)
- [1.2 Qualitätsziele](#12-qualitätsziele)
- [1.3 Stakeholder](#13-stakeholder)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/01-introduction-and-goals.md).

## 1.1 Aufgabenstellung

minRPS ist die öffentliche minGame-Anwendung für Schere, Stein, Papier im Singleplayer gegen minRobo und im Multiplayer. Die verbindlichen fachlichen Anforderungen stehen in der [SRS](../../business/minrps/README.md), insbesondere in den [spezifischen Anforderungen](../../business/minrps/03-specific-requirements.md).

Diese arc42-Dokumentation beschreibt die abgestimmte **Zielarchitektur** für minRPS v0.3.0. Sie ist keine Behauptung über bereits implementierte Funktionen. Der statisch geprüfte Referenzstand und die Abweichungen stehen in [Kapitel 11](11-risks-and-technical-debt.md). Konkrete Implementierungsdetails bleiben im Quellcode.

## 1.2 Qualitätsziele

Es gelten die [plattformweiten Qualitätsanforderungen](../minfactory/10-quality-requirements.md). Produktspezifische technische Verträge, insbesondere die Rundensteuerung und Fehlerbehandlung, sind in den folgenden Kapiteln beschrieben.

## 1.3 Stakeholder

| Stakeholder           | Interesse                                                                                        |
| --------------------- | ------------------------------------------------------------------------------------------------ |
| Spieler und Zuschauer | Regelkonformer Spielablauf gemäß SRS                                                             |
| Developer             | Nachvollziehbare Verantwortlichkeiten, Schnittstellen und Architekturentscheidungen              |
| Betreiber             | Betrieb innerhalb der gemeinsamen minFactory-Infrastruktur und der Randbedingungen aus Kapitel 2 |

Übergreifende Architektur: [minFactory](../minfactory/README.md).
