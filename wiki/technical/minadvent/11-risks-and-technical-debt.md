# 11. Risiken und technische Schulden

## Inhaltsverzeichnis

- [11.1 Offene Architekturentscheidungen](#111-offene-architekturentscheidungen)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/11-risks-and-technical-debt.md).

## 11.1 Offene Architekturentscheidungen

Die vertragliche HTTP-Semantik ist verbindlich. Die folgenden Festlegungen dürfen die beschriebenen Fachregeln nicht ändern.

| ID              | Offener Punkt         | Erforderliche Festlegung                                                                                                       |
| --------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| MINADVENT-O-001 | Technische Bezeichner | Konkrete Ersteller-Routen, DTO-Bezeichner, interne Fehlerklassen und Transaktionshelfer gemäß Plattformkonventionen festlegen. |
| MINADVENT-O-002 | Rate-Limits           | Konkrete Grenzwerte festlegen.                                                                                                 |
| MINADVENT-O-003 | Accountlöschung       | Konkrete Wiederaufnahme einer unterbrochenen Accountlöschung festlegen.                                                        |
