# 1. Einführung und Ziele

## Inhaltsverzeichnis

- [1.1 Zweck und Geltungsbereich](#11-zweck-und-geltungsbereich)
- [1.2 Architekturtreibende Anforderungen](#12-architekturtreibende-anforderungen)
- [1.3 Architekturziele](#13-architekturziele)
- [1.4 Qualitätsprioritäten](#14-qualitätsprioritäten)
- [1.5 Stakeholder](#15-stakeholder)

## 1.1 Zweck und Geltungsbereich

minFactory ist eine gemeinsame Webplattform für eigenständige minApps (minTools und minGames).

Diese arc42 ist die übergreifende technische Architekturdokumentation der minFactory-Plattform. Sie definiert die verbindlichen gemeinsamen Architekturgrundlagen, Konventionen und Verträge für alle minApps. Die jeweilige minApp-arc42 dokumentiert ausschließlich domänenspezifische Architektur, zusätzliche technische Anforderungen und begründete, abgestimmte Ausnahmen. Gemeinsame Vorgaben werden referenziert statt wiederholt. Ausnahmen von verbindlichen Plattformverträgen müssen zusätzlich auf Plattformebene abgestimmt und dokumentiert werden.

Die [Plattform-SRS](../../business/minfactory/README.md) bestimmt die gemeinsamen fachlichen Anforderungen; die jeweilige minApp-SRS definiert die produktspezifischen Anforderungen. [minDesign](../../design/README.md) bestimmt die verabschiedeten UI-Vorgaben.

## 1.2 Architekturtreibende Anforderungen

| Fachlicher Treiber                                                                                                                                                           | Architekturantwort                                                                           |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Eigenständige minApps und gemeinsamer Katalog (MINFACTORY-REQ-001, MINFACTORY-REQ-004, MINFACTORY-REQ-017 bis MINFACTORY-REQ-019, MINFACTORY-REQ-063 bis MINFACTORY-REQ-070) | Feature-Isolation, gemeinsame Registrierung und Routing                                      |
| Browserzugang ohne Installation, keine Drittanbieter-API (MINFACTORY-REQ-003, MINFACTORY-REQ-005)                                                                            | Responsive SPA und interne Backend-Verträge                                                  |
| Plattformrollen, ressourcenbezogener Zugriff und Freigabelinks (MINFACTORY-REQ-008 bis MINFACTORY-REQ-016)                                                                   | Zentrale Authentication und Authorization, minApp-spezifische Identitäten und Berechtigungen |
| Accountlebenszyklus (SRS Kapitel 3.4 bis 3.8)                                                                                                                                | Getrennte Firebase- und interne Accountidentität; koordinierte systemübergreifende Löschung  |
| Konfliktanfällige gemeinsame Ressourcen (MINFACTORY-REQ-076 bis MINFACTORY-REQ-081)                                                                                          | Serverseitige Autorität, atomare Mutationen, Versionsprüfung und manuelle Zustandsklärung    |
| Echtzeitbedarf einzelner minGames (jeweilige minApp-SRS)                                                                                                                     | Socket.IO, autoritative Zustände und empfängerbezogene Snapshots                             |
| Bedienbarkeit, Zuverlässigkeit und Erweiterbarkeit (MINFACTORY-REQ-082 bis MINFACTORY-REQ-091)                                                                               | Gemeinsames minDesign, bedarfsgerechte Initialisierung und prüfbare Architekturgrenzen       |

Die vollständigen Anforderungen stehen in der [Plattform-SRS](../../business/minfactory/03-specific-requirements.md) und den jeweiligen minApp-SRS. Die Übersicht begründet Architekturentscheidungen, ohne neue fachliche Anforderungen einzuführen.

## 1.3 Architekturziele

Einfachheit, Wartbarkeit und Erweiterbarkeit werden ausgewogen verfolgt. MinApps bleiben logisch eigenständige Features auf gemeinsamer Infrastruktur. Gemeinsame Standards sind verbindlich; begründete Ausnahmen werden abgestimmt und dokumentiert. Entwicklungs- und Betriebskosten werden bei erfüllten Anforderungen minimiert. Etablierte Technologien haben Vorrang; neue Technologien benötigen konkreten Mehrwert. Skalierbarkeit ist kein eigenständiges Architekturziel.

## 1.4 Qualitätsprioritäten

| Rang | Ziel            |
| ---- | --------------- |
| 1    | Wartbarkeit     |
| 2    | Erweiterbarkeit |
| 3    | Zuverlässigkeit |
| 4    | Performance     |

Die Priorisierung gilt bei Zielkonflikten, ohne verbindliche fachliche oder Sicherheitsanforderungen aufzuheben. Prüfszenarien stehen in [Kapitel 10 – Qualitätsanforderungen](10-quality-requirements.md).

## 1.5 Stakeholder

| Stakeholder                              | Interesse                                                                                               |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Endanwender                              | Einfache, zuverlässige und sichere Nutzung der minApps                                                  |
| Entwickler (zugleich Plattformbetreiber) | Verständliche Architektur, geringe Entwicklungs- und Betriebskosten, sichere Releases und Fehleranalyse |
