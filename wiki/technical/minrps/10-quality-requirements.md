# 10. Qualitätsanforderungen

## Inhaltsverzeichnis

- [10.1 Produktspezifische Prüffälle](#101-produktspezifische-prüffälle)

Es gelten die [Qualitätsanforderungen der minFactory-arc42](../minfactory/10-quality-requirements.md). minRPS definiert keine eigenständigen technischen Qualitätsziele, Prioritäten oder zusätzlichen quantitativen Qualitätsgrenzen.

Die produktspezifischen fachlichen Anforderungen stehen in der [SRS](../../business/minrps/03-specific-requirements.md); die technischen Zeit-, Zustands- und Schnittstellenverträge in [Kapitel 2](02-architecture-constraints.md), [Kapitel 3](03-system-scope-and-context.md) und [Kapitel 6](06-runtime-view.md). Die Teststrategie steht in [Kapitel 8](08-crosscutting-concepts.md).

## 10.1 Produktspezifische Prüffälle

| ID            | Ausgangssituation und Ereignis                                                                                         | Erwartetes Systemverhalten                               | Prüfkriterium / Nachweis                                     | Fachbezug / Qualitätsziel |
| ------------- | ---------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------ | ------------------------- |
| MINRPS-QS-001 | Neun Gestenkombinationen und kontrollierter Zufall                                                                     | Gemäß den referenzierten Fach- und Architekturverträgen. | Domain-/Service-Unit-Tests                                   | —                         |
| MINRPS-QS-002 | Phase, Rolle, REST-Versionskonflikte, unabhängige und konkurrierende Socket-Aktionen ohne Ressourcenversion, doppelte Commands, veraltete Timer                                 | Gemäß den referenzierten Fach- und Architekturverträgen. | Domain-/Service-Unit-Tests mit kontrollierter Zeit und Mocks | —                         |
| MINRPS-QS-003 | Projektion aus jeder Rolle einschließlich unvollständiger Runde                                                        | Gemäß den referenzierten Fach- und Architekturverträgen. | Projektions- und Gateway-Unit-Tests                          | —                         |
| MINRPS-QS-004 | ACK, ausschließlich manuell ausgelöster Klärungs-Sync, Timeout, alte Antworten, Lifecycle                              | Gemäß den referenzierten Fach- und Architekturverträgen. | Service-/Repository-/Gateway-Unit-Tests                      | —                         |
| MINRPS-QS-005 | Suche, Filter, Sortierung, Cache und Sperren                                                                           | Gemäß den referenzierten Fach- und Architekturverträgen. | Frontend-Service-Unit-Tests                                  | —                         |
| MINRPS-QS-006 | Join/Lösch-Race, atomare Namenseindeutigkeit neuer Spiele bei unveränderten Bestandsnamen und Migration, Socket-Verträge über reale Clients, Browsernavigation, Neustart | Gemäß den referenzierten Fach- und Architekturverträgen. | Manuelle bausteinübergreifende Prüfung                       | —                         |

Ergänzende Prüfungen zu MINRPS-QS-002 und MINRPS-QS-006: jede serverseitige Play-Ablehnung sperrt weitere Mutationen bis zur erfolgreichen manuellen Klärung (Singleplayer-Verfügbarkeit, Multiplayer-Sync); zustandsbedingte Löschablehnung einschließlich 404 sperrt Erstellung und Löschung bis erfolgreicher manueller Listenaktualisierung. Rollen-/Sitzungswechsel bei weiterhin zulässigem Zugriff erhalten Teilnahme; entzogener Zugriff beendet sie. Bestandsnamenskollisionen bleiben unverändert, Namensfreigabe erst nach Entfernung des letzten gleichwertigen Namens.
