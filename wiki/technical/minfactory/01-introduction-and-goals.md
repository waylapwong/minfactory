# 1. Einführung und Ziele

## Inhaltsverzeichnis

- [1.1 Zweck und Geltungsbereich](#11-zweck-und-geltungsbereich)
- [1.2 Architekturziele](#12-architekturziele)
- [1.3 Qualitätsprioritäten](#13-qualitätsprioritäten)
- [1.4 Stakeholder](#14-stakeholder)

## 1.1 Zweck und Geltungsbereich

minFactory ist eine gemeinsame Webplattform für eigenständige minApps (minTools und minGames). Diese arc42 definiert die abgestimmte technische Zielarchitektur und verbindliche gemeinsame Verträge. Die [Plattform-SRS](../../business/minfactory/README.md) bestimmt die fachlichen Anforderungen; [minDesign](../../design/README.md) bestimmt die verabschiedeten UI-Vorgaben. MinApp-arc42-Dokumentationen ergänzen diese Grundlagen um eigene Entscheidungen und abgestimmte Ausnahmen. Der Produktivcode beschreibt den Ist-Zustand, nicht den verbindlichen Soll-Zustand.

## 1.2 Architekturziele

Einfachheit, Wartbarkeit und Erweiterbarkeit werden ausgewogen verfolgt. MinApps bleiben logisch eigenständige Features auf gemeinsamer Infrastruktur. Gemeinsame Standards sind verbindlich; begründete Ausnahmen werden abgestimmt und dokumentiert. Entwicklungs- und Betriebskosten werden bei erfüllten Anforderungen minimiert. Etablierte Technologien haben Vorrang; neue Technologien benötigen konkreten Mehrwert. Skalierbarkeit ist kein eigenständiges Architekturziel.

## 1.3 Qualitätsprioritäten

| Rang | Ziel |
| --- | --- |
| 1 | Wartbarkeit |
| 2 | Erweiterbarkeit |
| 3 | Zuverlässigkeit |
| 4 | Performance |

Die Priorisierung gilt bei Zielkonflikten, ohne verbindliche fachliche oder Sicherheitsanforderungen aufzuheben. Prüfszenarien stehen in [Kapitel 10 – Qualitätsanforderungen](10-quality-requirements.md).

## 1.4 Stakeholder

| Stakeholder | Interesse |
| --- | --- |
| Endanwender | Einfache, zuverlässige und sichere Nutzung der minApps |
| Entwickler (zugleich Plattformbetreiber) | Verständliche Architektur, geringe Entwicklungs- und Betriebskosten, sichere Releases und Fehleranalyse |
