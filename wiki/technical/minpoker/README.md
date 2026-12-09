# minPoker – Technische Architekturdokumentation (arc42)

> Technische Zielarchitektur als Entwurf für Review in [Issue #312](https://github.com/waylapwong/minfactory/issues/312), unabhängig vom aktuellen Implementierungsstand. Der Entwurf beschreibt nicht den Lieferumfang von v0.2.0.

Die [minFactory-Plattform-arc42](../minfactory/README.md) ist die verbindliche übergreifende technische Grundlage. Diese minApp-arc42 ergänzt sie ausschließlich um domänenspezifische Architektur und begründete, abgestimmte Ausnahmen. Gemeinsame Architekturgrundlagen, Konventionen und Verträge werden referenziert statt wiederholt. Ausnahmen von verbindlichen Plattformverträgen müssen zusätzlich auf Plattformebene abgestimmt und dokumentiert werden.

Grundlagen: [minPoker-SRS](../../business/minpoker/README.md), [minDesign](../../design/README.md), [Repository-Konventionen](../../../AGENTS.md).

Referenzstand der Ist-Analyse: [1343a24](https://github.com/waylapwong/minfactory/commit/1343a249aea1b125eda7c1f844904cf1df62aaa5). Die Zielarchitektur ist noch nicht implementiert; offene Punkte stehen in [Kapitel 11](11-risks-and-technical-debt.md), historische Befunde im [Soll-Ist-Abgleich](historical-soll-ist-analysis.md).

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
