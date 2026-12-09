# 7. Verteilungssicht

## Inhaltsverzeichnis

- [7.1 minPoker-spezifischer Zielentwurf](#71-minpoker-spezifischer-zielentwurf)

Es gilt die [Verteilungssicht der Plattform](../minfactory/07-deployment-view.md). minPoker benötigt keine eigene Deployment-Einheit.

## 7.1 minPoker-spezifischer Zielentwurf

Es gilt der gemeinsame Single-Instance-Betrieb. Der bestätigte Turnierstand bleibt nach Neustart erhalten; die laufende Hand und ihre Timer werden gemäß MINFACTORY-ADR-016 verworfen. Vor Annahme spielverändernder Commands wird der letzte persistente Turnierstand geladen. Unterbrochene Turniere bleiben bis zum Fortsetzen pausiert.

Mehrere aktive Backend-Instanzen sind erst nach geklärter Socket.IO-Raumzustellung, exklusiver Session- und Timer-Verantwortung sowie gemeinsamem DB-Commit-Protokoll zulässig. Eine DB-Sperre allein ersetzt kein verteiltes Socket-Routing. Bei Deployment-Überlappung muss eine eindeutige Prozess-/Scheduler-Zuständigkeit gewährleistet oder minPoker bis zur Übergabe gesperrt werden. Siehe MINPOKER-ADR-005 und Risiken.

Die tatsächliche Produktionskonfiguration ist separat zu verifizieren. Die Persistenz an Handgrenzen ist keine Ausnahme von MINFACTORY-ADR-016, da ausschließlich dauerhaft gespeicherte Daten geladen werden.
