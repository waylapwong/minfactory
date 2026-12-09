# 4. Lösungsstrategie

## Inhaltsverzeichnis

- [4.1 Architektur, Zustandslogik und Konsistenz](#41-architektur-zustandslogik-und-konsistenz)
  - [4.1.1 Einordnung](#411-einordnung)
  - [4.1.2 Gruppenphasen](#412-gruppenphasen)
  - [4.1.3 Globale Version und atomare Transaktionen](#413-globale-version-und-atomare-transaktionen)
  - [4.1.4 Rechnerische Domäne](#414-rechnerische-domäne)
  - [4.1.5 Chronik](#415-chronik)
  - [4.1.6 Nebenläufigkeit und Betrieb](#416-nebenläufigkeit-und-betrieb)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/04-solution-strategy.md).

## 4.1 Architektur, Zustandslogik und Konsistenz

> Technisches Soll-Konzept v1.0.0. [Übersicht](README.md). [Fachlicher Lebenszyklus](../../business/minsplit/03-specific-requirements.md)

### 4.1.1 Einordnung

Es gelten außerdem die [Bausteinsicht](../minfactory/05-building-block-view.md) und [Randbedingungen](../minfactory/02-architecture-constraints.md) der Plattform. minSplit ist ein eigenständiges Feature mit der Gruppe als fachlicher Konsistenzgrenze. Erstelleraktionen sind geschützt; öffentliche Linkzugriffe besitzen einen separaten Controller ohne Login-Guard. Cent-Berechnung und Gruppenregeln liegen im Backend.

### 4.1.2 Gruppenphasen

Die Phasenübergänge und ihre Voraussetzungen stehen in der Laufzeitsicht: [Berechtigungen und Phasenübergänge](06-runtime-view.md#66-berechtigungen-und-phasenübergänge).

### 4.1.3 Globale Version und atomare Transaktionen

Der gemeinsame Transaktionsablauf steht in den querschnittlichen Konzepten: [Transaktionen und Konsistenz](08-crosscutting-concepts.md#83-transaktionen-und-konsistenz).

### 4.1.4 Rechnerische Domäne

Beträge ausschließlich als positive Ganzzahl in Cent und mit sicherem Integerbereich; keine Gleitkommarechnung, bei Überlauf Eingabe/Operation zurückweisen. In ACTIVE ergibt sich die vorläufige Ausgabe-/Saldendarstellung aus gültigen Ausgaben und aktiven Teilnehmern; endgültige Teilbarkeit/Reste sind erst in SETTLING bindend.

Final bei `ACTIVE → SETTLING`:

- `T = Σ amountCents` aller nicht stornierten Ausgaben; `n = #aktive Teilnehmer >= 2`.
- `r = T % n`, `V = T-r`, `q = V/n`.
- Vom zuletzt gebuchten gültigen Aufwand absteigend nach gruppenweit eindeutiger `bookingSequence` exakt `r` Cent abziehen; stornierte Buchungen überspringen. Der betroffene Zahler trägt diese Cent privat; Namen/Beträge für Hinweis erhalten.
- Für jede aktive Person `P_i = Σ(amountCents - ignoredCents)` ihrer gültigen Ausgaben, `S_i = P_i-q`, `ΣS_i=0`.
- Gläubiger (`S>0`) und Schuldner (`S<0`) separat nach unveränderlicher Join-Sequence sortieren. Wiederholt `min(offene Schuld, offene Forderung)` zwischen erstem Schuldner und Gläubiger als vorgeschlagene positive Zahlungen anlegen; ausgeglichene Personen aus der jeweiligen Verarbeitung entfernen. Keine Null-Zahlungen. Reihenfolge innerhalb der Listen erzeugt selbst bei gleich hohen Beträgen denselben Plan; kein Anspruch auf mathematisch minimale Zahl der Überweisungen.
- `S_i^{current}=S_i^{initial}+ΣconfirmedOutgoing_i-ΣconfirmedIncoming_i`. Stornierte Zahlungsbestätigungen ändern nur `confirmed` zurück, nicht die Vorschläge. Nach vollständigem Plan `S_i^{current}=0`.

### 4.1.5 Chronik

Die technische Ereignisführung steht in den querschnittlichen Konzepten: [Chronik](08-crosscutting-concepts.md#84-chronik).

### 4.1.6 Nebenläufigkeit und Betrieb

Keine WebSockets, kein Neuberechnung im Hintergrund. Eigene Aktionen aktualisieren Client-Zustand aus Serverantwort oder Refresh; fremde erst bei Neuladen. Fehler und Netzwerkunterbrechungen dürfen weder als Erfolg gelten noch automatisch doppelt schreiben. Vor manuellem Reload mit ungespeicherten Formulardaten Bestätigung verlangen.

Die architekturrelevanten Gruppenabläufe sind in der [Laufzeitsicht](06-runtime-view.md) visualisiert.
