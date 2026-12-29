# 7. Verteilungssicht

## Inhaltsverzeichnis

- [7.1 minPoker-spezifischer Zielentwurf](#71-minpoker-spezifischer-zielentwurf)

Es gilt die [Verteilungssicht der Plattform](../minfactory/07-deployment-view.md). minPoker benötigt keine eigene Deployment-Einheit.

## 7.1 minPoker-spezifischer Zielentwurf

Es gilt der gemeinsame Single-Instance-Betrieb. Der bestätigte Turnierstand bleibt nach Neustart erhalten; die laufende Hand und ihre Timer werden gemäß MINFACTORY-ADR-016 verworfen. Vor Annahme spielverändernder Commands wird der letzte persistente Turnierstand geladen. Unterbrochene Turniere bleiben bis zum Fortsetzen pausiert.

Genau eine Instanz steuert Spiele und Scheduler. Bei Deployment-Überlappung wird die Spielsteuerung vor Übergabe gestoppt oder minPoker vorübergehend gesperrt. Verteiltes Routing und Ownership werden erst bei nachgewiesenem Bedarf entworfen. Siehe MINPOKER-ADR-005 und Kapitel 11.

Die Persistenz an Handgrenzen ist keine Ausnahme von MINFACTORY-ADR-016, da ausschließlich dauerhaft gespeicherte Daten geladen werden.
