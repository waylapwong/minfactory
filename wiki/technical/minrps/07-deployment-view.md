# 7. Verteilungssicht

Es gilt die [Verteilungssicht der Plattform](../minfactory/07-deployment-view.md). minRPS benötigt keine eigene Deployment-Einheit.

Innerhalb der gemeinsamen Backend-Instanz hält minRPS flüchtige Matches, Socket-Kontexte, Rooms, lokale Sperren und Runden-Timer. Nur die Spielmetadaten liegen dauerhaft in MariaDB. Mehrere gleichzeitig aktive Backend-Prozesse würden die lokalen Zustände voneinander trennen; keine Redis-/Adapter- oder Load-Balancing-Lösung für verteilte Matches vorgesehen.

Neustart bzw. Deployment beendet laufende Verbindungen und Begegnungen; die persistenten Spielmetadaten bleiben erhalten. Nach erfolgreicher Bereitstellung können Nutzer manuell neu beitreten. Keine Wiederherstellung von Plätzen oder Historie.

Keine zusätzlichen festen minRPS-Kapazitätslimits, keine Pagination, keine Delta-Updates, keine eigenen Monitoring-Systeme. Horizontale Skalierung oder technische Optimierungen erst bei nachgewiesenem Bedarf; gemeinsame Plattform-Schutz- und Monitoringmechanismen nutzen. Lifecycle-basierte Bereinigung gemäß Kapitel 6; keine periodischen Cleanup-Jobs. Betriebsrisiken siehe Kapitel 11.
