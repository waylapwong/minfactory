# 4. Verifikation

## 4.1 Fachliche Prüfszenarien

Die folgenden Szenarien dienen der Verifikation des Soll-Zustands aus [Kapitel 3](03-specific-requirements.md). Sie stellen keine ausgeführten Tests dar.

| Bereich | Prüfszenario und erwartetes Ergebnis |
| --- | --- |
| Zugang | Beide Modi als Gast öffnen; keine Anmeldung erforderlich. |
| Spielregeln | Alle neun Gestenkombinationen prüfen; drei Unentschieden und je drei Siege der beiden Parteien. |
| Spielzug | Ohne Vorauswahl keine Bestätigung; Wechsel möglich, erneute Auswahl derselben Geste unverändert; nach Bestätigung gesperrt; Mehrfachbestätigung ohne Mehrfachwertung. |
| Rundenübergang | Ergebnis und Historie sofort sichtbar; drei Sekunden keine neue Eingabe; anschließend keine vorausgewählte Geste. |
| Singleplayer | Sofort spielbereit; minRobo unabhängig gleichverteilt; Neuladen startet neue Begegnung. |
| Singleplayer-Fehler | Eindeutig fehlgeschlagenen Zug erneut bestätigen; bei ungeklärtem Ergebnis Runde verwerfen, vorhandene Historie behalten; verspätete Antwort ignorieren. |
| Namen | Unter-/Obergrenze nach Trim prüfen; reine Leerzeichen und doppelte Namen unabhängig von Groß-/Kleinschreibung ablehnen; Sonderzeichen und Emojis akzeptieren; gleichzeitige Erstellung desselben Namens nur einmal erfolgreich. |
| Erstellung | Erfolg führt als Zuschauer ins neue Spiel; Fehler lässt Eingabe bestehen; Beitrittsfehler nach Erstellung löscht das Spiel nicht. |
| Lebensdauer | Leere Spiele bleiben ohne zeitliche Grenze bestehen; Neustart erhält Name, Link und Erstellungszeitpunkt, setzt Teilnahmen zurück. |
| Löschung | Nur vollständig leere Spiele zeigen Löschaktion; Abbrechen unverändert; Bestätigung prüft tatsächliche Belegung; gleichzeitiger Beitritt/Löschung erzeugt keine verwaiste Teilnahme. |
| Löschkonflikte | Spiel inzwischen belegt: Hinweis und betroffenen Eintrag aktualisieren; bereits gelöscht: Hinweis und Eintrag entfernen; andere Einträge bleiben unverändert. |
| Spiellink | Link teilen; direkter Einstieg als Zuschauer; gelöschter Link bleibt nach Wiedervergabe des Namens ungültig. |
| Übersicht | Alle vier Informationsarten sichtbar; Sortierung 1/2, 0/2, 2/2 und innerhalb neueste zuerst; keine Hintergrundaktualisierung. |
| Suche/Filter | Teilstrings ohne Beachtung der Groß-/Kleinschreibung; jeden Filter und Kombination mit Suche prüfen; Einstellungen bei Rückkehr/manuellem Laden erhalten, beim Bereichswechsel/Neuladen zurücksetzen. |
| Übersichtszustände | Keine Spiele versus keine Treffer unterscheiden; Ladefehler nicht als leer darstellen; bei Aktualisierungsfehler letzte Daten erhalten. |
| Teilnahme | Ersteller und Linkempfänger als Zuschauer; beliebigen freien Platz ohne Namen wählen; konkurrierende Wahl nur einmal erfolgreich; unabhängige Tabs; Zuschauer ohne Spielberechtigung. |
| Wartezustand | Bei weniger als zwei Spielern keine Gestenauswahl oder Bestätigung; zweiter Spieler löst Rundenbeginn und Hinweis aus. |
| Geheimhaltung | Nach erster Bestätigung nur Status an Gegner/Zuschauer; auch bei neuem Zuschauer oder anderen Zustandsereignissen keine Geste offenlegen. Eigene Auswahl bleibt sichtbar. |
| Echtzeit | Belegung, Zuschaueranzahl, Status, Ergebnis, Historie und Übergänge ohne manuelle Aktualisierung; später Zuschauer erhält verbleibende Ergebnisdauer. |
| Rollenwechsel | Platzfreigabe nach Bestätigung führt zum Zuschauer; Abbrechen gibt Platz nicht frei; Platzwechsel nur über Zuschauerrolle. |
| Begegnungsende | Platzfreigabe während Auswahl, nach erster Bestätigung und während Ergebnisanzeige prüfen; Gesten und Historie zurücksetzen; keine Wertung abgebrochener Runde; alte Aktionen/Timer beeinflussen neue Begegnung nicht. |
| Verbindungsabbruch | Spielerplatz unmittelbar nach Erkennung freigeben, Teilnehmer entfernen, Rückkehr mit Hinweis; erneuter Beitritt als Zuschauer, keine Reservierung. |
| Inaktivität | Kein Zeitlimit, keine automatische Entfernung und keine Entfernung anderer Teilnehmer durch Nutzer. |
| Ergebnisdarstellung | Spieler sehen sich links, ihre feste Nummer und eigene Ergebnisperspektive; Zuschauer sehen Spieler 1 links und Gewinnernummer. |
| Historie | Sofortige Aufnahme, maximal zehn Ergebnisse, neuestes rechts; keine zusätzlichen Rundendetails/Statistiken; Rücksetzung nur bei definierten Ereignissen. |
| Navigation | Bestätigen/Abbrechen für alle Rollen und Modi, einschließlich unterstützter Browser-Aktionen; regulär zum übergeordneten Bereich; Multiplayer läuft während Abfrage weiter. |
| Beitrittsfehler | Nicht existentes Spiel: Fehleransicht mit Rückkehr; technischer Beitrittsfehler: zusätzlich Wiederholungsmöglichkeit; bestehende Teilnahme verloren: automatische Rückkehr. |
| Verarbeitung | Mehrfachausführung von Erstellung, Löschung und Spielzug verhindern; Verarbeitung anzeigen; zulässigen erneuten Versuch ermöglichen. |

## 4.2 Soll-Ist-Abgleich

Stand: 08.12.2026, Branch `task/328` vor der SRS-Überarbeitung. Grundlage sind die frühere Ist-Dokumentation (Issue #174) und die statische Sichtung zentraler Frontend- und Backend-Dateien. Die folgende Übersicht benennt bestätigte Abweichungen und zusätzliche Prüfbedarfe. Sie ersetzt weder eine vollständige Codeprüfung noch ausgeführte Tests.

| Bereich | Feststellung im Ist-Zustand | Soll / verbleibender Bedarf |
| --- | --- | --- |
| Singleplayer-Dauer | Bisherige Ist-SRS nennt ca. zwei Sekunden. | Drei Sekunden einheitlich verifizieren/anpassen. |
| Spielnamen | Frontend-Formular, Erstellungs-DTO und Datenbankfeld begrenzen Namen auf 16 Zeichen. Keine Eindeutigkeitsprüfung im gesichteten Erstellungsservice oder Entity-Constraint erkennbar. | 2–64 Zeichen nach Trim, case-insensitive Eindeutigkeit auch bei konkurrierender Erstellung. |
| Erstellung | Overview-Komponente schließt den Erstellungsdialog, ohne selbst zum neuen Spiel zu navigieren. Bisherige SRS beschreibt Ergänzung der Liste. | Automatischer Einstieg als Zuschauer, Fehlerbehandlung und Eingabeerhalt prüfen/anpassen. |
| Übersicht | Overview-Komponente lädt beim Initialisieren; keine Such-/Filterzustände oder manuelle Aktualisierungsaktion in der gesichteten Komponente. | Sortierung, Suche, Filter, Aktualisierung, Leer- und Fehlerzustände sowie Erhalt der Einstellungen nachweisen. |
| Löschung | Game-Service löscht den Datensatz ohne Prüfung der aktuellen Teilnehmerbelegung. | Ausschließlich vollständig leere Spiele löschen, konkurrierende Beitritte sicher behandeln, Löschaktion und Konfliktfälle gemäß Soll. |
| Spielernamen / Platzfreigabe | Multiplayer-Komponente verlangt einen Namen; kein freiwilliger Wechsel zum Zuschauer in der gesichteten Komponente bzw. im Multiplayer-Service. | Keine Namenseingabe; Platzfreigabe mit Bestätigung und Rollenwechsel ermöglichen. |
| Rollen und Spielzüge | Domain prüft freie Zielplätze, aber nicht die ausschließliche Zuschauerrolle des Anfragenden. Play-Service prüft die übergebene Spielerkennung, setzt jedoch Spielzüge auch ohne Prüfung auf bereits bestätigten Zug oder vollständige Spielerbelegung. | Rollenberechtigung, eindeutige Platzbelegung, verbindliche Züge und vollständige Spielbereitschaft absichern. |
| Geheimhaltung | Domain-Mapper enthält beide Gesten im vollständigen Zustand. Gateway sendet diesen bei Beitritt und weiteren Zustandsereignissen unmaskiert; Maskierung ist auf den Play-Pfad begrenzt. | Vor Auflösung darf kein anderer Teilnehmer über irgendeinen Zustandsweg eine verborgene Geste erhalten. |
| Rundenwechsel | Gateway plant Rücksetzung nach drei Sekunden anhand der Spiel-ID; kein Schutz gegen alte Rücksetzungen nach Begegnungswechsel im gesichteten Ablauf. | Veraltete Aktionen und Übergänge dürfen keine neue Runde/Begegnung verändern; Mehrfachwertung verhindern. |
| Ungültige Spiele | Multiplayer-Komponente navigiert bei fehlendem Spiel zur Übersicht; Join-Service kann einen laufenden Match-Zustand über findOrCreate anlegen. | Separate Fehleransichten, gültiges Spiel als Voraussetzung der Teilnahme, eindeutige Behandlung von Beitrittsfehlern. |
| Browser-Navigation | Gesichtigte Spielkomponenten implementieren eine interne Navigationsbestätigung. | Browserseitige Bestätigung soweit unterstützt und reguläre Rückkehrziele gesondert nachweisen. |
| Verbindungen / Fehler | Gesichtigter Backend-Ablauf entfernt Teilnehmer beim Disconnect; die vollständigen Nutzerabläufe bei Fehlern sind nicht nachgewiesen. | Rückkehr zur Übersicht ohne automatische Wiederverbindung, Singleplayer-Historienerhalt und Verwerfen ungeklärter Runden, Wiederholungs- und Konfliktregeln prüfen. |
| Darstellung / Historie | Domain begrenzt Historie auf zehn Ergebnisse und leert sie beim Entfernen eines Spielers. | Reihenfolge, Perspektiven, feste Platzbezeichnungen, Gestenrücksetzung, Benachrichtigungen und alle Anzeigezustände im Frontend nachweisen. |

### Nachvollziehbare Quellen

- [Spielübersicht](../../../client/src/app/features/minrps/pages/minrps-overview/minrps-overview.component.ts)
- [Singleplayer](../../../client/src/app/features/minrps/pages/minrps-singleplayer/minrps-singleplayer.component.ts)
- [Multiplayer](../../../client/src/app/features/minrps/pages/minrps-multiplayer/minrps-multiplayer.component.ts)
- [Erstellungsvalidierung](../../../server/src/features/minrps/models/dtos/minrps-create-game.dto.ts)
- [Spiel-Entity](../../../server/src/features/minrps/models/entities/minrps-game.entity.ts)
- [Spielverwaltung](../../../server/src/features/minrps/services/minrps-game.service.ts)
- [Multiplayer-Service](../../../server/src/features/minrps/services/minrps-multiplayer.service.ts)
- [Spiel-Domain](../../../server/src/features/minrps/models/domains/minrps-game.ts)
- [Domain-Mapper](../../../server/src/features/minrps/mapper/minrps-domain.mapper.ts)
- [Gateway](../../../server/src/features/minrps/gateways/minrps.gateway.ts)

Die Soll-Anforderungen bleiben unabhängig vom aktuellen Implementierungsgrad verbindlich. Die Behebung der Abweichungen und vollständige Verifikation sind Folgearbeiten, keine Änderungen der Anwendungslogik im Dokumentationsticket #328. Die gesichteten arc42-Kapitel zur Einführung, Laufzeitsicht und technischen Schulden enthalten derzeit keine produktspezifischen Architekturinformationen; die technische Konkretisierung bleibt offen.
