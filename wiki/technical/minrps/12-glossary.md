# 12. Glossar

Ergänzung zum [minFactory-Glossar](../minfactory/12-glossary.md) und zur [fachlichen SRS](../../business/minrps/README.md).

| Begriff                    | Bedeutung                                                                                          |
| -------------------------- | -------------------------------------------------------------------------------------------------- |
| Spiel / GameMetadata       | Persistente öffentliche Multiplayer-Spielidentität mit Name und Erstellungszeitpunkt               |
| Match                      | Flüchtiger Laufzeitzustand zu einem Spiel mit Teilnehmern, Plätzen und optionaler Begegnung        |
| Teilnehmer / playerId      | Servergenerierte UUID für eine einzelne Socket-Verbindung, unabhängig von Account oder Browser-Tab |
| Spielerplatz               | Einer von genau zwei nummerierten Plätzen; keine eigenständige Nutzeridentität                     |
| Zuschauer                  | Teilnehmer ohne Spielerplatz                                                                       |
| Begegnung / encounterId    | Laufende Folge von Runden, solange beide Plätze belegt sind; UUID je Neubeginn                     |
| Runde / roundNumber        | Innerhalb einer Begegnung fortlaufend identifizierter Spielzugzyklus                               |
| WAITING / PLAYING / RESULT | Explizite Multiplayer-Phasen: Warten, laufende Runde, Ergebnisanzeige                              |
| Ergebnisregel              | Reine serverseitige Funktion zur Auswertung zweier gültiger Gesten                                 |
| minRobo                    | Serverseitige zufällige Spielpartei im Singleplayer                                                |
| Snapshot                   | Vollständiger, empfängerbezogener zulässiger Zustand eines Matches                                 |
| Projektion                 | Umwandlung des internen Zustands in einen sichtbarkeitskonformen Snapshot                          |
| Command                    | Clientseitige Anforderung an das Backend, nicht selbst eine Zustandsänderung                       |
| Event                      | Serverseitig übermittelte Zustandsinformation                                                      |
| ACK                        | Native Socket.IO-Rückmeldung über die Annahme bzw. Ablehnung eines Commands                        |
| Sync                       | Lesende, bei unklarem Ausgang oder Konflikt ausdrücklich ausgelöste Anfrage nach dem aktuellen zulässigen Snapshot                                             |
| Room                       | Native Socket.IO-Transportgruppe für ein Spiel; keine fachliche Rollenquelle                       |
| socket.data                | Serververwalteter Verbindungskontext mit Teilnehmer-ID und optionaler Spiel-ID                     |
| Health-Endpunkt            | Öffentliche zustandslose HTTP-Erreichbarkeitsprüfung ohne DB-Zugriff                               |
| Unknown outcome            | Nicht eindeutig feststellbarer Ausgang einer Aktion; kein Beleg für Erfolg oder Ablehnung          |
| Single Instance            | Genau eine aktive Backend-Instanz für flüchtige minRPS-Zustände und Sperren                        |
