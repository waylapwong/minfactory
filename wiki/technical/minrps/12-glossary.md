# 12. Glossar

Produktspezifische technische Begriffe ergänzen das [minFactory-Glossar](../minfactory/12-glossary.md). Fachliche Begriffe stehen in der [minRPS-SRS](../../business/minrps/05-appendices.md).

| Begriff                    | Bedeutung                                                                                                                      |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Begegnung / encounterId    | Laufende Folge von Runden, solange beide Plätze belegt sind; UUID je Neubeginn                                                 |
| Ergebnisregel              | Reine serverseitige Funktion zur Auswertung zweier gültiger Gesten                                                             |
| Match                      | Flüchtiger Laufzeitzustand zu einem Spiel mit Teilnehmern, Plätzen und optionaler Begegnung                                    |
| minRobo                    | Serverseitige zufällige Spielpartei im Singleplayer                                                                            |
| Projektion                 | Umwandlung des internen Zustands in einen sichtbarkeitskonformen Snapshot                                                      |
| Room                       | Native Socket.IO-Transportgruppe für ein Spiel; keine fachliche Rollenquelle                                                   |
| Runde / roundNumber        | Innerhalb einer Begegnung fortlaufend identifizierter Spielzugzyklus                                                           |
| Snapshot                   | Vollständiger, empfängerbezogener zulässiger Zustand eines Matches                                                             |
| socket.data                | Serververwalteter Verbindungskontext mit Teilnehmer-ID und optionaler Spiel-ID                                                 |
| Spiel / GameMetadata       | Persistente öffentliche Multiplayer-Spielidentität mit Name und Erstellungszeitpunkt                                           |
| Spielerplatz               | Einer von genau zwei nummerierten Plätzen; keine eigenständige Nutzeridentität                                                 |
| Sync                       | Lesende, bei erforderlicher Fehlerklärung ausdrücklich ausgelöste Anfrage; Snapshot direkt im Erfolgs-ACK                      |
| Teilnehmer / playerId      | Servergenerierte UUID für eine einzelne Socket-Verbindung, unabhängig von Account; jeder Browser-Tab besitzt eigene Verbindung |
| WAITING / PLAYING / RESULT | Explizite Multiplayer-Phasen: Warten, laufende Runde, Ergebnisanzeige                                                          |
| Zuschauer                  | Teilnehmer ohne Spielerplatz                                                                                                   |
