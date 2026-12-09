# 6. Laufzeitsicht

## Inhaltsverzeichnis

- [6.1 Gruppenphasen](#61-gruppenphasen)
- [6.2 Teilnehmerentfernung mit Ersatzbuchung](#62-teilnehmerentfernung-mit-ersatzbuchung)
- [6.3 Abrechnung beginnen und Zahlungsplan fixieren](#63-abrechnung-beginnen-und-zahlungsplan-fixieren)
- [6.4 Zahlung bestätigen oder stornieren](#64-zahlung-bestätigen-oder-stornieren)
- [6.5 Gruppe schließen](#65-gruppe-schließen)
- [6.6 Berechtigungen und Phasenübergänge](#66-berechtigungen-und-phasenübergänge)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/06-runtime-view.md). Die folgenden Abläufe visualisieren die bereits in [Kapitel 4](04-solution-strategy.md) und [Kapitel 5](05-building-block-view.md) beschriebenen Gruppenregeln. Die Bausteinbezeichnungen sind logisch, keine verbindlichen Klassennamen.

## 6.1 Gruppenphasen

```mermaid
stateDiagram-v2
    [*] --> ACTIVE
    ACTIVE --> SETTLING: Ersteller bestätigt Abrechnung
    SETTLING --> CLOSED: Ersteller bestätigt Abschluss
```

Der Übergang nach SETTLING fixiert den Zahlungsplan und die Rest-Cent-Anteile einmalig. Beim Schließen werden auch offene Zahlungen eingefroren. Linkrotation und Löschung bleiben separate administrative Aktionen.

## 6.2 Teilnehmerentfernung mit Ersatzbuchung

```mermaid
sequenceDiagram
    actor E as Ersteller
    participant A as Gruppen-Anwendungsfall
    participant P as Persistenz
    E->>A: Teilnehmer entfernen mit expectedVersion und ggf. Ersatz
    A->>P: Transaktion und Gruppenzeilensperre
    A->>A: Eigentümer, Version, Phase und Mindestzahl prüfen
    A->>A: Ersatzvalidität prüfen
    A->>P: Gültige Ausgaben des Entfernten geordnet laden
    loop Jede gültige Ausgabe
        A->>P: Original stornieren und Chronik erfassen
        A->>P: Ersatzbuchung mit neuer bookingSequence und Chronik
    end
    A->>P: Teilnehmer inaktiv setzen und Chronik erfassen
    A->>P: Gruppenversion einmal erhöhen
    alt Alle Schritte erfolgreich
        P-->>A: Commit
        A-->>E: Bestätigter Gruppenstand
    else Fehler
        P-->>A: Vollständiger Rollback
        A-->>E: Fehler ohne Teilübertragung
    end
```

Die ursprünglichen Buchungen bleiben historisch erhalten. Die Verteilung wird aus den nun aktiven Teilnehmern neu abgeleitet. Ist keine Ersatzbuchung erforderlich, entfällt die Schleife.

## 6.3 Abrechnung beginnen und Zahlungsplan fixieren

```mermaid
sequenceDiagram
    actor E as Ersteller
    participant A as Gruppen-Anwendungsfall
    participant D as Rechnerische Domäne
    participant P as Persistenz
    E->>A: Abrechnung nach Warnung bestätigen
    A->>P: Transaktion und Gruppenzeilensperre
    A->>A: Eigentümer, expectedVersion und ACTIVE prüfen
    A->>P: Aktive Teilnehmer und gültige Ausgaben laden
    A->>D: Abrechnungsgrundlage berechnen
    D->>D: Gesamtausgaben und Rest-Cent bestimmen
    D->>D: Rest-Cent nach bookingSequence zuordnen
    D->>D: Salden und Zahlungsplan nach Join-Sequence berechnen
    D-->>A: Fixierter Plan und Rest-Cent-Anteile
    A->>P: Plan, SETTLING, Chronik und neue Version atomar speichern
    P-->>A: Commit
    A-->>E: Bestätigter Abrechnungsstand
```

Die genaue Berechnung einschließlich nicht verrechenbarer Rest-Cent und deterministischer Paarung steht in [Kapitel 4](04-solution-strategy.md).

## 6.4 Zahlung bestätigen oder stornieren

```mermaid
sequenceDiagram
    actor U as Linkinhaber
    participant A as Gruppen-Anwendungsfall
    participant D as Gruppen-Domain
    participant P as Persistenz
    U->>A: Vorgeschlagene Zahlung bestätigen oder stornieren
    A->>P: Transaktion und Gruppenzeilensperre
    A->>A: Token, aktive Person und expectedVersion prüfen
    A->>D: Phase SETTLING und Zahlungsstatus prüfen
    alt Aktion gültig
        D-->>A: Neuer Zahlungsstatus
        A->>P: Status, Chronik und neue Version atomar speichern
        P-->>A: Commit
        A-->>U: Aktualisierte Salden und Fortschritt
    else Aktion ungültig
        A-->>U: Fachlicher Fehler ohne Änderung
    end
```

Der fixierte Zahlungsplan bleibt unverändert. Die aktuellen Salden ergeben sich aus dem initialen Saldo und den bestätigten Transfers. Die gemeinsame Fehler- und Versionsbehandlung gilt auch für diese Abläufe.

## 6.5 Gruppe schließen

Der Ersteller bestätigt nach Warnung den Übergang von SETTLING nach CLOSED, auch bei offenen Zahlungen. Die Mutation prüft die erwartete Version, friert den fachlichen Stand ein und schreibt Status, Chronik und Version atomar. Ein geschlossener Gruppenstand bleibt lesbar; administrative Linkrotation und Löschung bleiben gemäß den bestehenden Verträgen zulässig.

## 6.6 Berechtigungen und Phasenübergänge

| Von      | Nach     | Voraussetzungen und Wirkung                                                                                                                                                                                                   |
| -------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ACTIVE   | SETTLING | Nur Ersteller mit aktueller Gruppenversion; Warnung und Bestätigung im UI. Berechnet `T,r,V,q`, fixiert Ausgleichsplan und Rest-Cent-Anteile einmalig. Weitere Ausgaben-/Bestandsänderungen verboten, Umbenennen erlaubt. |
| SETTLING | CLOSED   | Nur Ersteller mit aktueller Version; Warnung, zusätzlich bei offenen Zahlungen. Plan und offener Zahlungsstatus werden eingefroren, auch wenn Zahlungen offen bleiben.                                                    |
| CLOSED   | –        | Keine fachlichen Mutationen oder Rückkehr; Linkrotation und Löschung sind separate administrative Verwaltungsaktionen.                                                                                                        |

In ACTIVE dürfen Linkinhaber Ausgaben erfassen/stornieren und Ersteller Teilnehmer pflegen; keine Abrechnungszahlungen. In SETTLING dürfen Linkinhaber genau vorgeschlagene Zahlungen bestätigen/stornieren, Ersteller zusätzlich umbenennen. Alle Zustände sind lesbar.
