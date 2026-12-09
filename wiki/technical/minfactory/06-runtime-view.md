# 6. Laufzeitsicht

## Inhaltsverzeichnis

- [6.1 Start und Navigation](#61-start-und-navigation)
- [6.2 Reguläre Mutation](#62-reguläre-mutation)
- [6.3 Echtzeitkommunikation](#63-echtzeitkommunikation)
- [6.4 Abmeldung und Prozesslebenszyklus](#64-abmeldung-und-prozesslebenszyklus)

## 6.1 Start und Navigation

Beim Plattformstart nur unmittelbar benötigte Dienste und Authentication initialisieren. Öffentliche Funktionen bleiben nutzbar; auth-abhängige Funktionen warten auf eindeutigen Anmeldestatus. MinApps und Seitendaten beim tatsächlichen Betreten initialisieren. Jede betretene Seite lädt sämtliche benötigten serverseitigen Seitendaten neu; keine Wiederverwendung vorheriger Seitendaten. Laufende Echtzeitsynchronisation bleibt unberührt. Unabhängige Leseoperationen parallel, abhängige sequenziell. Beim Verlassen nicht benötigten Zustand freigeben; bewusst erhaltene lokale Daten gemäß minApp-SRS.

```mermaid
sequenceDiagram
    actor U as Nutzer
    participant P as Plattform / Router
    participant A as Authentication
    participant S as Page Service
    participant R as Repository
    U->>P: Seite aufrufen
    P->>A: Auth-Status initialisieren
    alt Auth erforderlich
        A-->>P: Eindeutiger Status
        P->>P: Zugriff prüfen
    end
    P->>S: Seite betreten
    S->>R: Benötigte Seitendaten neu laden
    R-->>S: Daten oder Fehler
    S-->>P: ViewModel / Fehlerzustand
```

## 6.2 Reguläre Mutation

Konkurrierende Aktionen gegenseitig sperren; unabhängige Aktionen dürfen parallel laufen. Keine optimistischen serverseitigen Änderungen. Bestätigte Serverantwort übernehmen; zusätzliche Leseoperation nur bei fachlichem Bedarf. Fachliche und technische Fehler gemäß [Kapitel 8 – Querschnittliche Konzepte](08-crosscutting-concepts.md) behandeln.

```mermaid
sequenceDiagram
    actor U as Nutzer
    participant P as Page
    participant F as Frontend Service
    participant R as Frontend Repository
    participant C as Controller
    participant S as Backend Service
    participant D as Domain Model
    participant B as Backend Repository
    U->>P: Aktion
    P->>F: Anwendungsfall
    F->>F: Konkurrierende Aktionen sperren
    F->>R: Request
    R->>C: REST
    C->>C: Version, Zugriff und DTO prüfen
    C->>S: Ausführen
    S->>B: Daten laden
    B-->>S: Domain-Daten
    S->>D: Invarianten und Mutation
    S->>B: Atomar speichern (bei Bedarf)
    B-->>S: Bestätigung
    S-->>C: Ergebnis
    C-->>R: Response
    R-->>F: Bestätigtes Ergebnis
    F-->>P: Aktualisierter Zustand
```

## 6.3 Echtzeitkommunikation

Socket.IO nur bei fachlichem Bedarf verbinden und bei Ende trennen. Automatische Wiederverbindung deaktivieren; Nutzer verbinden ausdrücklich neu. Vollständige empfängerbezogene Snapshots bevorzugen; Deltas benötigen nachgewiesenen Mehrwert. Veraltete Versionen oder Sequenzen verwerfen. REST und Socket.IO verwenden dieselben fachlichen Services, Domain Models und Konsistenzgrenzen.

```mermaid
sequenceDiagram
    actor U as Nutzer
    participant S as Frontend Service
    participant G as Gateway
    participant A as Backend Service
    U->>S: Echtzeitfunktion betreten
    S->>G: Verbindung und Zugriff prüfen
    G-->>S: Zulässiger Snapshot
    S->>G: Command mit erwarteter Version (bei Bedarf)
    G->>A: Autorisiert ausführen
    A-->>G: Ergebnis
    G-->>S: ACK
    G-->>S: Zustandsupdate separat
    Note over S,G: Bei Abbruch keine automatische Wiederverbindung
    U->>S: Ausdrücklich neu verbinden
    S->>G: Neue Verbindung / aktueller Zustand
```

## 6.4 Abmeldung und Prozesslebenszyklus

Bei Logout accountbezogene und private Zustände freigeben, betroffene Verbindungen trennen und verspätete Ergebnisse nicht übernehmen. Unabhängige öffentliche Daten dürfen erhalten bleiben. Serverseitige fachliche Timer sind für gemeinsame oder persistente Zustände autoritativ; Client-Timer dienen Darstellung oder rein lokalen Funktionen. Native NestJS-Hintergrundmechanismen bevorzugen; dauerhafte Job-Verwaltung nur bei erforderlicher Zuverlässigkeit. Backend nimmt erst nach Initialisierung erforderlicher Infrastruktur Anfragen an und gibt Ressourcen beim Shutdown kontrolliert frei. MinApp-spezifische Abläufe stehen in deren arc42.
