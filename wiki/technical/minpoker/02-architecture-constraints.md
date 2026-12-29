# 2. Randbedingungen

Es gelten die [plattformweiten technischen und organisatorischen Randbedingungen](../minfactory/02-architecture-constraints.md).

minPoker verwendet Socket.IO für das Live-Spiel. Keine Echtgeld- oder Zahlungsintegration; sämtliche Chipwerte sind ganzzahlig und nur einem Turnier zugeordnet. Bei der abgestimmten Umstellung auf das öffentliche Turnierkonzept werden die bisherigen Partien einschließlich abhängiger Daten vollständig gelöscht; alte Links und flüchtige Zustände müssen ungültig werden. Die einmalige Deployment-Migration wird in Issue #169 konkretisiert.

Die Entscheidungen in [Kapitel 9](09-architecture-decisions.md) sind Review-Entwürfe aus #312. Fehlende fachliche Präzisierungen bleiben in [Kapitel 11](11-risks-and-technical-debt.md) offen. Es werden weder zusätzliche Release-Zusagen noch verbindliche Kapazitäts-/Latenz-SLAs festgelegt.
