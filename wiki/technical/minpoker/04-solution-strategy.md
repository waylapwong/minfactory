# 4. Lösungsstrategie

## Inhaltsverzeichnis

- [4.1 Ist und Ziel](#41-ist-und-ziel)
- [4.2 Zielstrategie](#42-zielstrategie)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/04-solution-strategy.md).

## 4.1 Ist und Ziel

Der Ist-Zustand nutzt bereits MinPokerGame als fachliches Modell und getrennte Repositories für Metadaten, Match und Deck. Die Erweiterung erfolgt entlang dieser Grenzen, nicht durch eine zweite Architektur.

## 4.2 Zielstrategie

1. **Ein autoritativer Zustand pro Partie:** Das Backend entscheidet Regeln und Zustandsübergänge. Ein Turnier-Aggregat kapselt die Hand als Bestandteil seiner Konsistenzgrenze. Der Client besitzt ausschließlich Ansichts- und Eingabezustand.
2. **Dauerhafte atomare Mutationen:** Metadaten, vollständiger aktueller Spielzustand und Summary sind innerhalb einer gemeinsamen Datenbank konsistent. Die bestehende TypeORM-Anbindung wird erweitert; flüchtige Maps dürfen nur Cache/Verbindungsindex sein.
3. **Serialisierung:** Mutationen werden pro Partie in einer kurzen Datenbanktransaktion unter Sperre des Aggregate-Datensatzes verarbeitet. Die exklusive Teilnahme über mehrere Partien wird zusätzlich durch eine eindeutige Identitätszuordnung abgesichert. Keine Netzwerkemission innerhalb der Transaktion.
4. **Snapshot statt Event Sourcing:** Für sechs Plätze sind versionierte vollständige öffentliche/private Projektionen einfach und robust. Ein verlorenes Event kann durch erneute Synchronisierung behoben werden. Keine dauerhaft abrufbare Handhistorie und kein Replay aller Aktionen erforderlich.
5. **Serverzeit:** Timer werden als fachliche Restdauer plus autoritative laufende Deadline und eindeutige Timer-Generation repräsentiert. Scheduler löst interne Commands aus, entscheidet jedoch keine Regeln. Pause und Wiederherstellung invalidieren alte Timer.
6. **Identität und Transport trennen:** Account-/Gastprincipal bleibt von Socket-ID und öffentlicher Teilnehmer-ID unabhängig. Der neueste Socket erhält exklusiv die aktuelle Verbindungsgeneration.
7. **Regeln wiederverwenden:** Chipbeträge, Karten, Wettlogik und Pots im Domain-Modell; Auswertung als deterministische fachliche Funktion. Neue Klassen erst bei klar getrennten Verantwortlichkeiten. Keine neue Pokerbibliothek ohne verifizierten Mehrwert.
8. **Frontend:** Bestehende Services, Signals, Mapper und Feature-Routen fortführen. Zulässige Aktionen serverseitig projizieren; lokale Eingabe und Anzeige können daraus abgeleitet werden. Keine optimistische Veränderung von Stack, Pot oder Karten.

Die Entscheidungen samt Alternativen stehen in [Kapitel 9](09-architecture-decisions.md); die offenen Risiken in [Kapitel 11](11-risks-and-technical-debt.md).
