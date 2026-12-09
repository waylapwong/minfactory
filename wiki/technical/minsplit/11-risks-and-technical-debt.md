# 11. Risiken und technische Schulden

## Inhaltsverzeichnis

- [11.1 Offene Architekturentscheidungen](#111-offene-architekturentscheidungen)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/11-risks-and-technical-debt.md).

## 11.1 Offene Architekturentscheidungen

Die folgenden Festlegungen dürfen die in der SRS definierten Fachregeln nicht ändern.

| ID             | Offener Punkt                  | Erforderliche Festlegung                                                                                                                                 |
| -------------- | ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| MINSPLIT-O-001 | Schnittstellen und Integration | Konkrete Controller-, Routen- und DTO-Bezeichner, Auth-/Datenbank-Relationen, User-FK und Transaktionsintegration gemäß Plattformkonventionen festlegen. |
| MINSPLIT-O-002 | Feldlängen                     | Maximale Längen von Gruppenname, Beschreibung und Ausgabentitel fachlich abstimmen und konsistent validieren.                                            |
| MINSPLIT-O-003 | Rest-Cent-Snapshot             | Physische Ablage als Spalten/JSON oder separate Tabelle festlegen.                                                                                       |
| MINSPLIT-O-004 | Datenbankdetails               | Konkrete MariaDB-Kollation und Einbindung der Migrationen gemäß Plattformvertrag festlegen.                                                              |
