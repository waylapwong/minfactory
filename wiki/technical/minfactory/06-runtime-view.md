# 6. Laufzeitsicht

## Inhaltsverzeichnis

- [6.1 Start und Navigation](#61-start-und-navigation)
- [6.2 Reguläre Mutation](#62-reguläre-mutation)
- [6.3 Echtzeitkommunikation](#63-echtzeitkommunikation)
- [6.4 Abmeldung und Prozesslebenszyklus](#64-abmeldung-und-prozesslebenszyklus)
- [6.5 Anmeldung und Zugriffsschutz](#65-anmeldung-und-zugriffsschutz)
- [6.6 Registrierung](#66-registrierung)
- [6.7 Accountlöschung](#67-accountlöschung)
- [6.8 Abmeldung](#68-abmeldung)
- [6.9 Ressourcenversion und Konflikt](#69-ressourcenversion-und-konflikt)
- [6.10 Unbekannter Aktionsausgang](#610-unbekannter-aktionsausgang)
- [6.11 Inkompatible Deployment-Versionen](#611-inkompatible-deployment-versionen)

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

Socket.IO nur bei fachlichem Bedarf verbinden und bei Ende trennen. Automatische Wiederverbindung deaktivieren; Nutzer verbinden ausdrücklich neu. Vollständige empfängerbezogene Snapshots bevorzugen; Deltas benötigen nachgewiesenen Mehrwert. Keine Ressourcenversionen in Socket.IO; Zustände geordnet zustellen und verspätete Antworten anhand ihres Aktions- und Verbindungskontexts verwerfen. REST und Socket.IO verwenden dieselben fachlichen Services, Domain Models und Konsistenzgrenzen.

```mermaid
sequenceDiagram
    actor U as Nutzer
    participant S as Frontend Service
    participant G as Gateway
    participant A as Backend Service
    U->>S: Echtzeitfunktion betreten
    S->>G: Verbindung und Zugriff prüfen
    G-->>S: Zulässiger Snapshot
    S->>G: Command ohne Ressourcenversion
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

## 6.5 Anmeldung und Zugriffsschutz

Der Ablauf zeigt eine Anmeldung mit nachfolgendem geschütztem Zugriff. Bei bereits bestehender Anmeldung entfällt die erneute Eingabe der Zugangsdaten. Die effektive Rolle berücksichtigt die E-Mail-Bestätigung; Ressourcenberechtigungen werden im Anwendungsfall geprüft. Details: [Authentication und Authorization](08-crosscutting-concepts.md#81-authentication-und-accountidentität).

```mermaid
sequenceDiagram
    actor U as Nutzer
    participant F as Frontend / Authentication
    participant A as Firebase
    participant G as Backend-Guards
    participant S as Application Service
    U->>F: Anmelden
    F->>A: Zugangsdaten prüfen
    A-->>F: ID-Token oder Fehler
    alt Anmeldung erfolgreich
        F->>G: Geschützter Request mit Token
        G->>A: Identitätsnachweis prüfen
        G->>G: Account und wirksame Rolle auflösen
        alt Plattformzugriff erlaubt
            G->>S: Anwendungsfall mit Identität
            S->>S: Ressourcenberechtigung prüfen
            S-->>F: Autorisiertes Ergebnis oder Zugriffsfehler
        else Zugriff nicht erlaubt
            G-->>F: Zugriffsfehler
        end
    else Anmeldung fehlgeschlagen
        F-->>U: Verständlicher Fehler
    end
```

## 6.6 Registrierung

Die Anlage in Firebase und MariaDB ist anhand der Firebase UID wiederaufnehmbar und idempotent. Bestätigung und vollständiger Erfolg richten sich nach der SRS; technische Regeln stehen in [Kapitel 8.1](08-crosscutting-concepts.md#81-authentication-und-accountidentität).

```mermaid
sequenceDiagram
    actor U as Nutzer
    participant F as Frontend
    participant A as Firebase
    participant B as Backend
    participant D as MariaDB
    U->>F: Registrieren
    F->>A: Identität anlegen
    A-->>F: ID-Token
    F->>B: Account anlegen (Bearer)
    B->>A: Token prüfen
    B->>D: Account anhand UID idempotent anlegen
    D-->>B: Account
    B-->>F: Bestätigtes Ergebnis
    F->>A: Bestätigung gemäß SRS
```

## 6.7 Accountlöschung

Die systemübergreifende Löschung muss auch bei Teilausfällen zuverlässig abgeschlossen werden. Das Diagramm zeigt Verantwortlichkeiten; die Reihenfolge abhängiger Schritte richtet sich nach den fachlichen Anforderungen. Details: [Kapitel 8.3](08-crosscutting-concepts.md#83-accountlöschung-und-datenlebenszyklus).

```mermaid
sequenceDiagram
    actor U as Nutzer
    participant P as Plattformservice
    participant D as Persistenter Löschzustand
    participant M as minApp-Services
    participant F as Firebase
    U->>P: Löschung bestätigen und authentisieren
    P->>D: Account sperren und Löschvorgang erfassen
    P->>M: Ressourcen löschen / Beiträge anonymisieren
    P->>F: Identität und Sitzungen unwirksam machen
    alt Alle Schritte erfolgreich
        P->>D: Fachlich abschließen
        P-->>U: Vollständiger Erfolg
    else Teilausfall
        P->>D: Ausstehende Schritte festhalten
        P-->>U: Unvollständige Löschung
        Note over P,D: Wiederaufnahme zuverlässig ermöglichen
    end
```

## 6.8 Abmeldung

Die Abmeldung beendet die Sitzung im aktuellen Browserprofil. Private Daten und accountbezogene Verbindungen werden bereinigt; verspätete Ergebnisse dürfen nicht übernommen werden.

```mermaid
sequenceDiagram
    actor U as Nutzer
    participant F as Frontend / Authentication
    participant A as Firebase
    participant S as Betroffene Feature-Services
    participant R as Socket-Repositories
    participant P as Router
    U->>F: Abmelden
    F->>A: Sitzung beenden
    A-->>F: Abgemeldeter Auth-Status
    F->>S: Accountbezogenen Zustand bereinigen
    S->>S: Verspätete private Ergebnisse ausschließen
    S->>R: Betroffene Verbindungen trennen
    F->>P: Startseite öffnen
    P-->>U: Öffentliche Ansicht
```

## 6.9 Ressourcenversion und Konflikt

Bei versionierten REST-Ressourcen können zwei Clients denselben Ausgangsstand besitzen. Versionierung ist nur erforderlich, wenn einfachere atomare Zustandsprüfungen nicht ausreichen. Die erste erfolgreich gespeicherte gültige Änderung gewinnt; eine fachlich konkurrierende spätere Mutation auf veralteter Grundlage wird ohne Nebenwirkung abgelehnt. Unabhängige Änderungen dürfen sich nicht blockieren. Details: [Kapitel 8.7](08-crosscutting-concepts.md#87-persistenz-transaktionen-und-versionen).

```mermaid
sequenceDiagram
    participant A as Client A
    participant B as Client B
    participant S as Backend Service
    participant R as Repository / MariaDB
    A->>S: Mutation expectedVersion=1
    S->>R: Atomare Prüfung und Mutation
    R-->>S: Erfolg, Version=2
    S-->>A: Bestätigtes Ergebnis
    B->>S: Mutation expectedVersion=1
    S->>R: Atomare Versionsprüfung
    R-->>S: Konflikt, keine Änderung
    S-->>B: Konfliktfehler
    Note over B: Hinweis anzeigen und Eingaben soweit sinnvoll erhalten
    B->>S: Aktuellen Stand ausdrücklich laden
    S->>R: Aktuellen Zustand lesen
    R-->>S: Version=2
    S-->>B: Aktueller Zustand
    Note over B: Keine automatische Zusammenführung
```

## 6.10 Unbekannter Aktionsausgang

Ein Timeout belegt weder Erfolg noch Ablehnung einer Mutation. Die betroffene Aktion darf nicht automatisch wiederholt werden. Details: [Kapitel 8.6](08-crosscutting-concepts.md#86-validierung-und-fehlervertrag).

```mermaid
flowchart TD
    A[Mutation ausgelöst] --> B{Ergebnis bekannt?}
    B -->|Ja, Erfolg| C[Bestätigten Zustand übernehmen]
    B -->|Ja, Ablehnung| D[Fehler anzeigen]
    B -->|Nein| E[Ausgang unbekannt, konkurrierende Aktionen sperren]
    E --> F[Nutzer löst Zustandsklärung aus]
    F --> G{Klärung erfolgreich?}
    G -->|Ja| H[Aktuellen Zustand übernehmen]
    G -->|Nein| E
```

## 6.11 Inkompatible Deployment-Versionen

Bei unterschiedlichen Commit-SHAs bleiben betroffene Serveraktionen gesperrt; Backend-Prüfungen verhindern inkompatible Mutationen vor ihrer Ausführung. Ein Neuladen ist eine ausdrückliche Nutzeraktion und kann einen fehlgeschlagenen Teilrelease nicht beheben. Details: [Kapitel 8.13](08-crosscutting-concepts.md#813-technische-kompatibilität-und-fachliche-versionen).

```mermaid
flowchart TD
    A[Plattformstart / relevanter Serverzugriff] --> B{Commit SHA identisch?}
    B -->|Ja| C[Regulärer Betrieb]
    B -->|Nein| D[Betroffene Serveraktionen sperren]
    D --> E[Hinweis und manuelles Neuladen]
    E --> F{Nach Neuladen kompatibel?}
    F -->|Ja| C
    F -->|Nein| G[Vorübergehend nicht verfügbar; Fix Forward]
```
