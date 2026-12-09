# 7. Verteilungssicht

## Inhaltsverzeichnis

- [7.1 minPoker-spezifischer Zielentwurf](#71-minpoker-spezifischer-zielentwurf)

Es gilt die [Verteilungssicht der Plattform](../minfactory/07-deployment-view.md). minPoker benötigt keine eigene Deployment-Einheit.

## 7.1 minPoker-spezifischer Zielentwurf

Für den initialen Zielbetrieb genügt ein aktiver minPoker-Backend-Prozess mit bestehender DB; kein zusätzliches Deployment. Neustarts dürfen die Partie nicht verlieren. Der Prozess hält nur ausführende Timer und Verbindungsdaten flüchtig. Beim Start erfolgt Recovery vor Annahme spielverändernder Commands, während lesbare terminale Ergebnisse weiterhin verfügbar sein können.

Mehrere aktive Backend-Instanzen sind erst nach geklärter Socket.IO-Raumzustellung, exklusiver Session- und Timer-Verantwortung sowie gemeinsamem DB-Commit-Protokoll zulässig. Eine DB-Sperre allein ersetzt kein verteiltes Socket-Routing. Bei Deployment-Überlappung muss eine eindeutige Prozess-/Scheduler-Zuständigkeit gewährleistet oder minPoker bis zur Übergabe gesperrt werden. Siehe MINPOKER-ADR-005 und Risiken.

Die tatsächliche Produktionskonfiguration ist separat zu verifizieren. Die vorgeschlagene Wiederherstellung laufender Partien ist noch nicht mit MINFACTORY-ADR-016 der Plattform abgeglichen.
