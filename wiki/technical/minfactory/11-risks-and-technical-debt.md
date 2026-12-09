# 11. Risiken und technische Schulden

## Inhaltsverzeichnis

- [11.1 Umgang mit Risiken und technischen Schulden](#111-umgang-mit-risiken-und-technischen-schulden)
- [11.2 Architekturrisiken](#112-architekturrisiken)
- [11.3 Technische Schulden](#113-technische-schulden)

## 11.1 Umgang mit Risiken und technischen Schulden

Dauerhaft relevante Risiken und bewusst akzeptierte technische Schulden mit stabilen IDs MINFACTORY-R-001 bzw. MINFACTORY-TD-001 dokumentieren. Ursachen, Auswirkungen, qualitative Eintrittswahrscheinlichkeit (niedrig, mittel, hoch), Auswirkungen und Gegenmaßnahmen sowie Restrisiko beschreiben. Die Bewertungen sind qualitative Architektur-Einschätzungen, keine gemessenen Produktionswerte; nicht verifizierbare Eintrittswahrscheinlichkeiten bleiben ausdrücklich unbewertet. Risiken nur bewusst abgestimmt akzeptieren, sofern verbindliche Anforderungen eingehalten werden.

Technische Schulden sind bewusst gewählte oder beibehaltene technisch nachteilige Lösungen, deren spätere Verbesserung konkreten Nutzen verspricht. Gegenmaßnahmen nach Sicherheit, Datenintegrität, Fachlichkeit und Qualitätszielen priorisieren; Planung über Issues und Milestones. Bei Architekturänderungen, neuen Erkenntnissen oder Störungen aktualisieren. Beseitigte Risiken und Schulden entfernen, IDs nicht wiederverwenden; Git bewahrt die Historie.

Temporäre Soll-Ist-Abweichungen separat behandeln: geplante Maßnahmen Issues zuordnen, ungeplante Abweichungen zur Abstimmung vorlegen. Keine Umsetzungslisten in der arc42. MinApp-spezifische Risiken in deren arc42 dokumentieren, plattformweite Abhängigkeiten verlinken. Nicht verifizierte Betriebsparameter und offene Datenschutzanforderungen separat prüfen und abstimmen.

## 11.2 Architekturrisiken

| ID | Risiko | Ursache | Auswirkung | Wahrscheinlichkeit | Schwere | Gegenmaßnahmen | Restrisiko |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MINFACTORY-R-001 | Ausfall der einzigen Backend-Instanz | Single Instance | Serverfunktionen vorübergehend nicht verfügbar | mittel | hoch | Healthcheck, Alarmierung und Wiederherstellung des Betriebs | Keine Hochverfügbarkeit; Unterbrechungen zulässig. |
| MINFACTORY-R-002 | Gemeinsame Infrastruktur | Gemeinsamer Prozess und Datenbank | Mehrere minApps können gleichzeitig betroffen sein | mittel | hoch | Feature-Isolation, sichere Fehlerzustände und Überwachung | Gemeinsame Infrastruktur bleibt Ausfallpunkt. |
| MINFACTORY-R-003 | Inkompatibles Teildeployment | Parallele unabhängige Releases | Unterschiedliche Commit-SHAs; betroffene Aktionen gesperrt | mittel | mittel | Gleicher geprüfter CI-Commit, zentrale client- und serverseitige Kompatibilitätsprüfung | Nichtverfügbarkeit bis passendes Deployment. |
| MINFACTORY-R-004 | Verlängerte Unterbrechung durch Fix Forward | Keine regulären Rollbacks | Korrigierendes Release kann Zeit benötigen | mittel | hoch | CI, kontrollierte Migrationen, Monitoring und zeitnahe Korrektur | Betrieb bis Korrektur beeinträchtigt. |
| MINFACTORY-R-005 | Verlust flüchtiger Zustände | Kein Recovery bei Prozessneustart | Laufende flüchtige Aktivitäten gehen verloren | mittel | mittel | Fachliche Anforderungen entsprechend gestalten, persistente Daten erhalten | Bewusst akzeptierter Verlust flüchtiger Zustände. |
| MINFACTORY-R-006 | Offenlegung geheimer Freigabetokens | Klartextspeicherung in Datenbank | Unberechtigter Datenbank-/Backup-Zugriff kann gültige Links offenlegen | nicht verifiziert | hoch | Beschränkter Zugriff, geschützte Backups, TLS, kein Token in Logs, Referrer oder Cache | Offenlegung bei erfolgreichem Zugriff auf unverschlüsselte Inhalte bleibt möglich; bewusst akzeptiert. |
| MINFACTORY-R-007 | Firebase-Abhängigkeit | Externer Authentication-Anbieter | Accountfunktionen und geschützte Aktionen beeinträchtigt | nicht verifiziert | hoch | Sichere Fehlerbehandlung und Betriebsüberwachung | Anbieterausfälle nicht durch minFactory kontrollierbar. |
| MINFACTORY-R-008 | Hosting-Abhängigkeit | Externe Hosting- und Datenbankdienste | Frontend oder Backend/Datenbank nicht erreichbar | nicht verifiziert | hoch | Überwachung, kontrollierter Betrieb, Backups | Keine zusätzliche Anbieterredundanz. |
| MINFACTORY-R-009 | Teilausfall bei Accountlöschung | Systemübergreifende Löschung ohne gemeinsame ACID-Transaktion | Unvollständige Löschung oder verbliebene Zuordnung | mittel | hoch | Account sperren, Fortschritt dauerhaft erfassen, Wiederaufnahme und fachlichen Abschluss absichern | Abschluss hängt von Erreichbarkeit beteiligter Systeme ab. |
| MINFACTORY-R-010 | Nicht erkannte Integrationsfehler | Unit-Tests als automatisierter Standard | Systemübergreifende Fehler können unentdeckt bleiben | mittel | hoch | Gezielte manuelle bausteinübergreifende Prüfungen und Reviews | Keine vollständige automatisierte Integrationsabdeckung. |
| MINFACTORY-R-011 | Kapazitätsgrenzen | Gemeinsame Infrastruktur ohne eigenständiges Skalierungsziel | Langsame Funktionen oder Überlastung | nicht verifiziert | mittel | Bedarfsgerechte Messungen, Limits und Optimierung | Kapazitätsgrenzen bleiben abhängig von Nutzung und Infrastruktur. |
| MINFACTORY-R-012 | Einzelner Entwickler und Betreiber | Konzentrierte Entwicklungs-/Betriebsverantwortung | Verzögerte Störungsbehebung oder Wissensverlust | mittel | hoch | Nachvollziehbare Dokumentation, automatisierte CI/CD und gezielte Alarmierung | Keine organisatorische Redundanz. |
| MINFACTORY-R-013 | Wiederbelebung gelöschter Accountdaten | Wiederherstellung älterer Backups | Bereits wirksame Löschungen könnten rückgängig werden | mittel | hoch | Restore-Prozess berücksichtigt Löschungen; Aufbewahrungsregeln fachlich abstimmen und Wiederherstellbarkeit prüfen | Wiederherstellung benötigt abgestimmte Lösch-/Backup-Regeln. |

Die Behandlung stützt sich auf [Kapitel 7](07-deployment-view.md), [Kapitel 8](08-crosscutting-concepts.md), [ADRs](09-architecture-decisions.md) und [Qualitätsszenarien](10-quality-requirements.md). Konkrete Produktionsparameter werden nicht vorausgesetzt.

## 11.3 Technische Schulden

Die folgende bewusst akzeptierte Einschränkung besitzt einen konkreten möglichen späteren Verbesserungsnutzen. Sie stellt keinen bereits geplanten Umsetzungsauftrag dar.

| ID | Technische Schuld | Auswirkung | Mögliche Verbesserung | Behandlung |
| --- | --- | --- | --- | --- |
| MINFACTORY-TD-001 | Freigabetokens dürfen gemäß MINFACTORY-ADR-017 im Klartext gespeichert werden. | Offenlegung gültiger Tokens bei Datenbank-/Backup-Abfluss (MINFACTORY-R-006). | Geschützte wiederherstellbare Verschlüsselung oder fachlich geeignete Hash-Speicherung nach erneuter Abstimmung. | Bewusst akzeptiert; Zugriffsschutz, Backup-Schutz und sichere Telemetrie gemäß Kapitel 8. |

Single-Instance-Betrieb, Fix Forward und Unit-Tests als Standard sind bewusste Architekturentscheidungen mit Restrisiken, nicht automatisch technische Schulden. Weitere Schulden nur bei bestätigtem konkretem Verbesserungsnutzen aufnehmen.
