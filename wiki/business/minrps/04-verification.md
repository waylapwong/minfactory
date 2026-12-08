# 4. Verifikation

## Inhaltsverzeichnis

- [4.1 Fachliche Prüffälle](#41-fachliche-prüffälle)

## 4.1 Fachliche Prüffälle

Die folgenden Szenarien dienen der Verifikation des Soll-Zustands aus [Kapitel 3](03-specific-requirements.md). Sie stellen keine ausgeführten Tests dar.

| Anforderungen | Bereich | Prüfszenario und erwartetes Ergebnis |
| --- | --- | --- |
| MINRPS-REQ-001–MINRPS-REQ-007 | Zugang | Beide Modi als Gast öffnen; keine Anmeldung erforderlich. |
| MINRPS-REQ-008–MINRPS-REQ-009 | Spielregeln | Alle neun Gestenkombinationen prüfen; drei Unentschieden und je drei Siege der beiden Parteien. |
| MINRPS-REQ-010–MINRPS-REQ-016 | Spielzug | Ohne Vorauswahl keine Bestätigung; Wechsel möglich, erneute Auswahl derselben Geste unverändert; nach Bestätigung gesperrt; Mehrfachbestätigung ohne Mehrfachwertung. |
| MINRPS-REQ-010–MINRPS-REQ-016, MINRPS-REQ-083–MINRPS-REQ-089 | Rundenübergang | Ergebnis und Historie sofort sichtbar; drei Sekunden keine neue Eingabe; anschließend keine vorausgewählte Geste. |
| MINRPS-REQ-019–MINRPS-REQ-025 | Singleplayer | Sofort spielbereit; minRobo unabhängig gleichverteilt; Neuladen startet neue Begegnung. |
| MINRPS-REQ-019–MINRPS-REQ-025, MINRPS-REQ-017–MINRPS-REQ-018 | Singleplayer-Fehler | Eindeutig fehlgeschlagenen Zug erneut bestätigen; bei ungeklärtem Ergebnis Runde verwerfen, vorhandene Historie behalten; verspätete Antwort ignorieren. |
| MINRPS-REQ-030–MINRPS-REQ-035 | Namen | Unter-/Obergrenze nach Trim prüfen; reine Leerzeichen und doppelte Namen unabhängig von Groß-/Kleinschreibung ablehnen; Sonderzeichen und Emojis akzeptieren; gleichzeitige Erstellung desselben Namens nur einmal erfolgreich. |
| MINRPS-REQ-030–MINRPS-REQ-035 | Erstellung | Erfolg führt als Zuschauer ins neue Spiel; Fehler lässt Eingabe bestehen; Beitrittsfehler nach Erstellung löscht das Spiel nicht. |
| MINRPS-REQ-026–MINRPS-REQ-029, MINRPS-REQ-069–MINRPS-REQ-075 | Lebensdauer | Leere Spiele bleiben ohne zeitliche Grenze bestehen; Neustart erhält Name, Link und Erstellungszeitpunkt, setzt Teilnahmen zurück. |
| MINRPS-REQ-037–MINRPS-REQ-045 | Löschung | Nur vollständig leere Spiele zeigen Löschaktion; Abbrechen unverändert; Bestätigung prüft tatsächliche Belegung; gleichzeitiger Beitritt/Löschung erzeugt keine verwaiste Teilnahme. |
| MINRPS-REQ-037–MINRPS-REQ-045 | Löschkonflikte | Spiel inzwischen belegt: Hinweis und betroffenen Eintrag aktualisieren; bereits gelöscht: Hinweis und Eintrag entfernen; andere Einträge bleiben unverändert. |
| MINRPS-REQ-036 | Spiellink | Link teilen; direkter Einstieg als Zuschauer; gelöschter Link bleibt nach Wiedervergabe des Namens ungültig. |
| MINRPS-REQ-046–MINRPS-REQ-047, MINRPS-REQ-052–MINRPS-REQ-056 | Übersicht | Alle vier Informationsarten sichtbar; Sortierung 1/2, 0/2, 2/2 und innerhalb neueste zuerst; keine Hintergrundaktualisierung. |
| MINRPS-REQ-048–MINRPS-REQ-051 | Suche/Filter | Teilstrings ohne Beachtung der Groß-/Kleinschreibung; jeden Filter und Kombination mit Suche prüfen; Einstellungen bei Rückkehr/manuellem Laden erhalten, beim Bereichswechsel/Neuladen zurücksetzen. |
| MINRPS-REQ-052–MINRPS-REQ-056 | Übersichtszustände | Keine Spiele versus keine Treffer unterscheiden; Ladefehler nicht als leer darstellen; bei Aktualisierungsfehler seitenweiten Fehlerzustand anzeigen; Suche und Filter erhalten. |
| MINRPS-REQ-057–MINRPS-REQ-064 | Teilnahme | Ersteller und Linkempfänger als Zuschauer; beliebigen freien Platz ohne Namen wählen; konkurrierende Wahl nur einmal erfolgreich; unabhängige Tabs; Zuschauer ohne Spielberechtigung. |
| MINRPS-REQ-065–MINRPS-REQ-068 | Wartezustand | Bei weniger als zwei Spielern keine Gestenauswahl oder Bestätigung; zweiter Spieler löst Rundenbeginn und Hinweis aus. |
| MINRPS-REQ-065–MINRPS-REQ-068 | Geheimhaltung | Nach erster Bestätigung nur Status an Gegner/Zuschauer; auch bei neuem Zuschauer oder anderen Zustandsereignissen keine Geste offenlegen. Eigene Auswahl bleibt sichtbar. |
| MINRPS-REQ-076–MINRPS-REQ-079 | Echtzeit | Belegung, Zuschaueranzahl, Status, Ergebnis, Historie und Übergänge ohne manuelle Aktualisierung; später Zuschauer erhält verbleibende Ergebnisdauer. |
| MINRPS-REQ-057–MINRPS-REQ-064 | Rollenwechsel | Platzfreigabe nach Bestätigung führt zum Zuschauer; Abbrechen gibt Platz nicht frei; Platzwechsel nur über Zuschauerrolle. |
| MINRPS-REQ-069–MINRPS-REQ-075, MINRPS-REQ-083–MINRPS-REQ-089 | Begegnungsende | Platzfreigabe während Auswahl, nach erster Bestätigung und während Ergebnisanzeige prüfen; Gesten und Historie zurücksetzen; keine Wertung abgebrochener Runde; alte Aktionen/Timer beeinflussen neue Begegnung nicht. |
| MINRPS-REQ-069–MINRPS-REQ-075 | Verbindungsabbruch | Spielerplatz unmittelbar nach Erkennung freigeben, Teilnehmer entfernen, Rückkehr mit Hinweis; erneuter Beitritt als Zuschauer, keine Reservierung. |
| MINRPS-REQ-010–MINRPS-REQ-016, MINRPS-REQ-057–MINRPS-REQ-064 | Inaktivität | Kein Zeitlimit, keine automatische Entfernung und keine Entfernung anderer Teilnehmer durch Nutzer. |
| MINRPS-REQ-019–MINRPS-REQ-025, MINRPS-REQ-076–MINRPS-REQ-079, MINRPS-REQ-083–MINRPS-REQ-089 | Ergebnisdarstellung | Spieler sehen sich links, ihre feste Nummer und eigene Ergebnisperspektive; Zuschauer sehen Spieler 1 links und Gewinnernummer. |
| MINRPS-REQ-083–MINRPS-REQ-089 | Historie | Sofortige Aufnahme, maximal zehn Ergebnisse, neuestes rechts; keine zusätzlichen Rundendetails/Statistiken; Rücksetzung nur bei definierten Ereignissen. |
| MINRPS-REQ-001–MINRPS-REQ-007 | Navigation | Bestätigen/Abbrechen für alle Rollen und Modi, einschließlich unterstützter Browser-Aktionen; regulär zum übergeordneten Bereich; Multiplayer läuft während Abfrage weiter. |
| MINRPS-REQ-080–MINRPS-REQ-082 | Beitrittsfehler | Nicht existentes Spiel: Fehleransicht mit Rückkehr; technischer Beitrittsfehler: zusätzlich Wiederholungsmöglichkeit; bestehende Teilnahme verloren: automatische Rückkehr. |
| MINRPS-REQ-010–MINRPS-REQ-016, MINRPS-REQ-017–MINRPS-REQ-018, MINRPS-REQ-037–MINRPS-REQ-045 | Verarbeitung | Mehrfachausführung von Erstellung, Löschung und Spielzug verhindern; Verarbeitung anzeigen; zulässigen erneuten Versuch ermöglichen. |
| MINRPS-REQ-090 | Übergreifende Anforderungen | Fachlich erforderliche Rückmeldungen, Sicherheitsabfragen, Lade- und Leerzustände gemäß Plattform-SRS und minDesign prüfen; technische Kapazitätsgrenzen getrennt betrachten. |

Die Prüfung des Implementierungsstands gegen diese Soll-Anforderungen erfolgt separat.
