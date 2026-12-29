# 4. Lösungsstrategie

## Inhaltsverzeichnis

- [4.1 Architekturgrundlage](#41-architekturgrundlage)
- [4.2 Zielstrategie](#42-zielstrategie)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/04-solution-strategy.md).

## 4.1 Architekturgrundlage

Die Erweiterung erfolgt entlang der bestehenden Modell- und Repository-Grenzen, nicht durch eine zweite Architektur.

## 4.2 Zielstrategie

1. Ein autoritativer Zustand pro Partie: Das Backend entscheidet Regeln und Zustandsübergänge. Ein Turnier-Aggregat kapselt die Hand als Bestandteil seiner Konsistenzgrenze. Der Client besitzt ausschließlich Ansichts- und Eingabezustand.
2. Persistenz an Handgrenzen: Der Turnierstand wird vor der ersten Hand und nach jeder vollständig abgeschlossenen Hand atomar gespeichert. Nur die laufende Hand mit Karten, Einsätzen und zugehörigen Laufzeitzuständen bleibt flüchtig. Dauerhafte Verwaltungsdaten und terminale Ergebnisse werden bei ihrer Änderung gespeichert.
3. Serialisierung: Mutationen werden pro Partie geordnet und atomar innerhalb ihrer Konsistenzgrenze verarbeitet. Dauerhafte Änderungen nutzen eine Datenbanktransaktion; laufende Handaktionen verändern ausschließlich den flüchtigen Zustand. Die exklusive Teilnahme wird über eine eindeutige Identitätszuordnung abgesichert. Keine Netzwerkemission vor erfolgreicher Mutation.
4. Snapshot statt Event Sourcing: Für sechs Plätze sind vollständige empfängerbezogene öffentliche/private Projektionen ohne Socket-Ressourcenversion einfach und robust. Ein verlorenes Event kann durch ausdrücklich ausgelöste lesende Synchronisierung geklärt werden. Keine dauerhaft abrufbare Handhistorie und kein Replay aller Aktionen erforderlich.
5. Serverzeit: Timer werden als fachliche Restdauer plus autoritative laufende Deadline und eindeutige Timer-Generation repräsentiert. Scheduler löst interne Commands aus, entscheidet jedoch keine Regeln. Pause und Neustart invalidieren alte Timer. Nach Neustart wird nur der persistente Turnierstand geladen, keine laufende Hand rekonstruiert.
6. Identität und Transport trennen: Account-/Gastprincipal bleibt von Socket-ID und öffentlicher Teilnehmer-ID unabhängig. Der neueste Socket derselben Identität erhält exklusiv die aktuelle Verbindungsgeneration. Gastnachweise gelten nur innerhalb der Browsersitzung; die fachliche Sitzreservierung ist davon unabhängig.
7. Regeln wiederverwenden: Chipbeträge, Karten, Wettlogik und Pots im Domain-Modell; Auswertung als deterministische fachliche Funktion. Neue Klassen erst bei klar getrennten Verantwortlichkeiten. Keine neue Pokerbibliothek ohne verifizierten Mehrwert.
8. Frontend: Bestehende Services, Signals, Mapper und Feature-Routen fortführen. Zulässige Aktionen serverseitig projizieren; lokale Eingabe und Anzeige können daraus abgeleitet werden. Keine optimistische Veränderung von Stack, Pot oder Karten.

Die Entscheidungen samt Alternativen stehen in [Kapitel 9](09-architecture-decisions.md); die offenen Risiken in [Kapitel 11](11-risks-and-technical-debt.md).
