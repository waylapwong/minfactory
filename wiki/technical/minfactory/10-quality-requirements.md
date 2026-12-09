# 10. Qualitätsanforderungen

## Inhaltsverzeichnis

- [10.1 Qualitätsziele und Prüfstrategie](#101-qualitätsziele-und-prüfstrategie)
- [10.2 Qualitätsszenarien](#102-qualitätsszenarien)
- [10.3 Qualitätssicherung vor Veröffentlichung](#103-qualitätssicherung-vor-veröffentlichung)

## 10.1 Qualitätsziele und Prüfstrategie

Die [Plattform-SRS](../../business/minfactory/03-specific-requirements.md) (MINFACTORY-REQ-074 bis MINFACTORY-REQ-091) und die Prioritäten aus [Kapitel 1](01-introduction-and-goals.md) bestimmen die Qualitätsziele. Wartbarkeit hat Vorrang vor Erweiterbarkeit, Zuverlässigkeit und Performance in dieser Reihenfolge, ohne verbindliche fachliche oder Sicherheitsanforderungen aufzuheben. Keine zusätzlichen quantitativen Performance-, Coverage- oder Verfügbarkeitsvorgaben. Performance qualitativ bewerten und bei belegten Engpässen oder konkretem Bedarf messen und optimieren; keine vorsorglichen Caches oder Infrastruktur. MinApps dürfen bei fachlichem Bedarf zusätzliche oder strengere Anforderungen definieren, ohne gemeinsame Vorgaben aufzuheben.

## 10.2 Qualitätsszenarien

Die folgenden Szenarien ergänzen die fachliche [Verifikation](../../business/minfactory/04-verification.md). Jede Zeile benennt Ausgangssituation/Ereignis, erwartetes Verhalten und prüfbares Erfolgskriterium. Anforderungsreferenzen verwenden die vollständigen Kennungen der Plattform-SRS.

| ID / Qualität / SRS | Ausgangssituation und Ereignis | Erwartetes Systemverhalten | Prüfkriterium |
| --- | --- | --- | --- |
| MINFACTORY-QS-001 Wartbarkeit / MINFACTORY-REQ-090, MINFACTORY-REQ-091 | Bestehende fachliche Regel wird geändert. | Änderung bleibt innerhalb der verantwortlichen Domain-/Application-Bausteine. | Review bestätigt Schichtengrenzen; isolierte Tests prüfen geänderte Regel und Randfälle. |
| MINFACTORY-QS-002 Erweiterbarkeit / MINFACTORY-REQ-090 | Neue minApp wird integriert. | Definierte Routing-, Modul- und Katalogintegrationspunkte werden genutzt. | Keine Änderung der fachlichen Implementierungen anderer minApps. |
| MINFACTORY-QS-003 Integrität / MINFACTORY-REQ-079, MINFACTORY-REQ-080, MINFACTORY-REQ-089 | Zwei Clients mutieren dieselbe konfliktanfällige Ressourcenversion. | Erste gültige Änderung gewinnt; veraltete Mutation wird abgelehnt. | Genau eine erfolgreiche fachliche Mutation; kein Nebeneffekt der abgelehnten Aktion, Version und Fehlercode korrekt. |
| MINFACTORY-QS-004 Zuverlässigkeit / MINFACTORY-REQ-075, MINFACTORY-REQ-076, MINFACTORY-REQ-078 | Mutation überschreitet Timeout, Commit-Ausgang unbekannt. | Unbekannten Ausgang anzeigen, konkurrierende Aktionen sperren, manuelle Klärung ermöglichen. | Kein automatischer Retry oder unbestätigter Erfolg; Sperre bis geeigneter erfolgreicher Klärung. |
| MINFACTORY-QS-005 Release-Kompatibilität / MINFACTORY-REQ-074, MINFACTORY-REQ-089 | Frontend und Backend stammen aus unterschiedlichen Commits. | Inkompatible Serveraktionen werden verhindert, Hinweis und Neuladen angeboten. | Test eines veralteten Clients zeigt keine inkompatible Mutation; erneute Prüfung nach Neuladen. |
| MINFACTORY-QS-006 Zugriffsschutz / MINFACTORY-REQ-074, MINFACTORY-REQ-089 | Client ohne erforderliche Berechtigung ruft geschützte Ressource direkt auf. | Backend verweigert Aktion und Ausgabe geschützter Daten. | REST-/Socket-Prüfung ergibt passenden Fehler; keine Zustandsänderung oder private Projektion. |
| MINFACTORY-QS-007 Neustart / MINFACTORY-REQ-089 | Backend-Prozess wird beendet und neu gestartet. | Persistente fachliche Daten bleiben erhalten; flüchtige Zustände werden verworfen. | Persistente Ressourcen bleiben gemäß SRS abrufbar, keine Rekonstruktion flüchtiger Zustände. |
| MINFACTORY-QS-008 Fehlerisolation / MINFACTORY-REQ-077, MINFACTORY-REQ-081 | Erforderliche oder optionale Seitendaten können nicht geladen werden. | Betroffene Seite zeigt Fehlerzustand; unabhängige Navigation bleibt verfügbar. | Verständlicher Hinweis und Wiederherstellung/Navigationsmöglichkeit; andere minApps bleiben nutzbar, soweit Infrastruktur verfügbar. |
| MINFACTORY-QS-009 Bedienbarkeit / MINFACTORY-REQ-082, MINFACTORY-REQ-083 | Nutzer öffnet relevante Ansicht auf Smartphone, Tablet oder Desktop. | Responsive, konsistente Darstellung nach minDesign. | Relevante Funktionen in Hoch- und Querformat mit begründeten minApp-Ausnahmen bedienbar. |
| MINFACTORY-QS-010 Wiederherstellbarkeit / MINFACTORY-REQ-062, MINFACTORY-REQ-089 | Sicherung persistenter Daten muss wiederhergestellt werden. | Daten werden konsistent wiederhergestellt; wirksame Accountlöschungen bleiben wirksam. | Restore-Prüfung bestätigt Integrität und fehlende Wiederbelebung gelöschter Accounts/Ressourcen. |
| MINFACTORY-QS-011 Browser / MINFACTORY-REQ-084 | Architekturrelevante Änderung betrifft Browserfunktionen. | Standardkonforme Technologien und unterstützte aktuelle Browser. | Betroffene Funktionen gezielt in Chrome, Edge, Firefox und Safari einschließlich relevanter mobiler Varianten prüfen. |
| MINFACTORY-QS-012 Barrierefreiheit / MINFACTORY-REQ-085 | Nutzer bedient reguläre Funktion mit Tastatur oder assistiver Technologie. | Semantische Elemente, Fokusführung, wahrnehmbare Zustände und reduzierte Bewegung nach Systemeinstellung. | Relevante Interaktionen manuell gegen minDesign und WCAG-2.2-AA-Qualitätsziel prüfen; Informationen nicht nur über Farbe. |
| MINFACTORY-QS-013 Performance / MINFACTORY-REQ-086, MINFACTORY-REQ-087 | Typische Nutzung auf durchschnittlichem Mobilgerät oder größerem Datenbestand innerhalb minApp-Limits. | Flüssige Bedienung; nur unmittelbar betroffene Funktionen während längerer Aktionen eingeschränkt. | Relevante Abläufe unter repräsentativen Bedingungen prüfen, beobachtete Engpässe messen und bedarfsgerecht optimieren. |
| MINFACTORY-QS-014 Betrieb / MINFACTORY-REQ-088 | Backend wird unerwartet nicht erreichbar. | Better Stack erkennt relevante Störung und informiert Betreiber; Wiederherstellung über regulären Betriebsprozess. | Healthcheck und Alarmierung gezielt prüfen; keine SLA ableiten. |
| MINFACTORY-QS-015 Accountlöschung / MINFACTORY-REQ-054 bis MINFACTORY-REQ-062 | Ein beteiligtes System fällt während Löschung aus. | Account bleibt gesperrt, tatsächlicher Fortschritt erhalten, Löschung zuverlässig fortsetzbar. | Teilausfall erzeugt keinen falschen Erfolg; vollständiger Abschluss und Ungültigkeit von Zugriffen nach Wiederaufnahme. |
| MINFACTORY-QS-016 Vertraulichkeit / MINFACTORY-REQ-074 | Technischer Fehler betrifft geheime Freigabe oder privaten Spielzustand. | Sichere Fehlerausgabe und redigierte Telemetrie, keine Geheimnisse an unberechtigte Empfänger. | Unit-Tests, Review und gezielte Prüfung bestätigen, dass Tokens und private Payloads nicht ausgegeben/protokolliert werden. |

## 10.3 Qualitätssicherung vor Veröffentlichung

Erfolgreiche CI-Prüfungen (Linting, Unit-Tests und Build), erfüllte relevante Akzeptanzkriterien und gezielte manuelle Prüfung betroffener Qualitätsszenarien sind Grundlage der Veröffentlichung. Keine zusätzliche Freigabebürokratie. Architekturkonformität, klare Verantwortlichkeiten und Abhängigkeiten über Code-Reviews, vorhandene statische Prüfungen und risikogerechte Unit-Tests prüfen. Browser-, Accessibility-, Integrations-, Restore- und Betriebsverhalten gezielt manuell prüfen, soweit betroffen. Weitere automatisierte Testarten benötigen eine gesonderte Architekturentscheidung. Details zur Teststrategie: [Kapitel 8](08-crosscutting-concepts.md).
