# 7. Verteilungssicht

## Ist (Repository-Konfiguration)

- [CD-Workflow](../../../.github/workflows/cd.yml): Angular-Build wird über FTP ausgeliefert; NestJS-Backend wird auf Heroku deployt. Release-Prozess führt TypeORM-Migrationen aus.
- [Data Source](../../../server/src/data-source.ts): DB-Konfiguration über Umgebungsvariablen, MariaDB-Typ, Migrationen, synchronize=false.
- [Server-Start](../../../server/src/main.ts): HTTP/Swagger, CORS, globale REST-Validierung und Shutdown-Hooks.
- Firebase Authentication für registrierte Identität. Socket.IO läuft im Backend-Feature, Browser verbindet über API_BASE_PATH/minpoker.
- Match/Deck/Room/Player-ID-Maps existieren nur im jeweiligen Backend-Prozess. Anzahl tatsächlich laufender Instanzen, DB-Backup-Rhythmus und Produktionskonfiguration wurden nicht geprüft.

## Soll

```mermaid
flowchart LR
  Browser[Browser] -->|HTTPS| Static[Frontend Hosting]
  Browser <-->|HTTPS / WSS| Backend[NestJS Web-Prozess]
  Backend --> Firebase[Firebase Auth]
  Backend --> DB[(Relationale Datenbank)]
  Release[Release Migration] --> DB
```

Für den initialen Zielbetrieb genügt ein aktiver minPoker-Backend-Prozess mit bestehender DB; kein zusätzliches Deployment. Neustarts dürfen die Partie nicht verlieren. Der Prozess hält nur ausführende Timer und Verbindungsdaten flüchtig. Beim Start erfolgt Recovery vor Annahme spielverändernder Commands, während lesbare terminale Ergebnisse weiterhin verfügbar sein können.

Mehrere aktive Backend-Instanzen sind erst nach geklärter Socket.IO-Raumzustellung, exklusiver Session- und Timer-Verantwortung sowie gemeinsamem DB-Commit-Protokoll zulässig. Eine DB-Sperre allein ersetzt kein verteiltes Socket-Routing. Bei Deployment-Überlappung muss eine eindeutige Prozess-/Scheduler-Zuständigkeit gewährleistet oder minPoker bis zur Übergabe gesperrt werden. Siehe ADR-05 und Risiken.

Gemeinsame Hosting-, TLS-, Secrets-, Backup- und Observability-Vorgaben gehören in die [Plattformdokumentation](../minfactory/README.md); produktionsspezifische Werte werden hier nicht erfunden.
