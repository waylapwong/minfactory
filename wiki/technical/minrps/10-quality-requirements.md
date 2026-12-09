# 10. Qualitätsanforderungen

## Inhaltsverzeichnis

- [10.1 Produktspezifische Prüffälle](#101-produktspezifische-prüffälle)

Es gelten die [Qualitätsanforderungen der minFactory-arc42](../minfactory/10-quality-requirements.md). minRPS definiert keine eigenständigen technischen Qualitätsziele, Prioritäten oder zusätzlichen quantitativen Qualitätsgrenzen.

Die produktspezifischen fachlichen Anforderungen stehen in der [SRS](../../business/minrps/03-specific-requirements.md); die technischen Zeit-, Zustands- und Schnittstellenverträge in [Kapitel 2](02-architecture-constraints.md), [Kapitel 3](03-system-scope-and-context.md) und [Kapitel 6](06-runtime-view.md). Die Teststrategie steht in [Kapitel 8](08-crosscutting-concepts.md).

## 10.1 Produktspezifische Prüffälle

| Prüffokus                                                                                                              | Nachweis                                                     |
| ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Neun Gestenkombinationen und kontrollierter Zufall                                                                     | Domain-/Service-Unit-Tests                                   |
| Phase, Rolle, Versionskonflikte, konkurrierende und doppelte Commands, veraltete Timer                                                    | Domain-/Service-Unit-Tests mit kontrollierter Zeit und Mocks |
| Projektion aus jeder Rolle einschließlich unvollständiger Runde                                                        | Projektions- und Gateway-Unit-Tests                          |
| ACK, ausschließlich manuell ausgelöster Klärungs-Sync, Timeout, alte Antworten, Lifecycle                                                                          | Service-/Repository-/Gateway-Unit-Tests                      |
| Suche, Filter, Sortierung, Cache und Sperren                                                                           | Frontend-Service-Unit-Tests                                  |
| Join/Lösch-Race, echte DB-Eindeutigkeit und Migration, Socket-Verträge über reale Clients, Browsernavigation, Neustart | Manuelle bausteinübergreifende Prüfung                       |
