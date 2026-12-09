# minRPS – Technische Architekturdokumentation (arc42)

> Abgestimmte technische Zielarchitektur für minRPS v0.3.0. Fachliche Abstimmung: [Issue #329](https://github.com/waylapwong/minfactory/issues/329).

Die [minFactory-Plattform-arc42](../minfactory/README.md) ist die verbindliche übergreifende technische Grundlage. Diese minApp-arc42 ergänzt sie ausschließlich um domänenspezifische Architektur und begründete, abgestimmte Ausnahmen. Gemeinsame Architekturgrundlagen, Konventionen und Verträge werden referenziert statt wiederholt. Abweichungen von verbindlichen Plattformverträgen müssen ausdrücklich begründet und abgestimmt sein; Auswirkungen auf gemeinsame Verträge werden auf Plattformebene dokumentiert. Alle zwölf Kapitel bleiben erhalten; ohne domänenspezifische Ergänzung genügt ein Verweis. Unterschiedliche Architektursichten dürfen gemeinsame Regeln referenzierend erläutern.

Grundlagen: [minRPS-SRS](../../business/minrps/README.md), [minDesign](../../design/README.md), [Repository-Konventionen](../../../AGENTS.md).

Risiken und offene Verifikation stehen in [Kapitel 11](11-risks-and-technical-debt.md).

## Kapitel

- [1. Einführung und Ziele](01-introduction-and-goals.md)
- [2. Randbedingungen](02-architecture-constraints.md)
- [3. Kontextabgrenzung](03-system-scope-and-context.md)
- [4. Lösungsstrategie](04-solution-strategy.md)
- [5. Bausteinsicht](05-building-block-view.md)
- [6. Laufzeitsicht](06-runtime-view.md)
- [7. Verteilungssicht](07-deployment-view.md)
- [8. Querschnittliche Konzepte](08-crosscutting-concepts.md)
- [9. Architekturentscheidungen](09-architecture-decisions.md)
- [10. Qualitätsanforderungen](10-quality-requirements.md)
- [11. Risiken und technische Schulden](11-risks-and-technical-debt.md)
- [12. Glossar](12-glossary.md)
