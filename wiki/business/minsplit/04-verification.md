# 4. Verifikation

## Inhaltsverzeichnis

- [4.1 Fachliche Prüffälle](#41-fachliche-prüffälle)
- [4.2 Berechnungsbeispiele](#42-berechnungsbeispiele)
- [4.3 Zahlungsplan und Abschluss](#43-zahlungsplan-und-abschluss)

## 4.1 Fachliche Prüffälle

Die folgenden Prüffälle beschreiben die Verifikation des Soll-Zustands aus [Kapitel 3](03-specific-requirements.md). Sie sind keine Aussage über bereits ausgeführte oder bestandene Tests.

| ID | Anforderungen                     | Prüfung und erwartetes Ergebnis                                                                                                                                                      |
| --- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| MINSPLIT-V-001 | MINSPLIT-REQ-001–MINSPLIT-REQ-003 | Gruppe als User/Admin erstellen; Guest ohne Verwaltungsrechte; mindestens zwei aktive Teilnehmer, geheimer Link und Erneuerung, lokale Personenauswahl und Versionskonflikte prüfen. |
| MINSPLIT-V-002 | MINSPLIT-REQ-004–MINSPLIT-REQ-005 | Namen nach Trim, 20-Zeichen-Grenze, Groß-/Kleinschreibung, historische Namensreservierung und zulässige Teilnehmeraktionen je Phase prüfen.                                          |
| MINSPLIT-V-003 | MINSPLIT-REQ-006–MINSPLIT-REQ-007 | Entfernen einer zahlenden Person mit Ersatz und bei Fehlschlag prüfen; Summen, Chronik und Mindestteilnehmerzahl bleiben konsistent.                                                 |
| MINSPLIT-V-004 | MINSPLIT-REQ-008–MINSPLIT-REQ-010 | Berechtigungen und irreversible Phasenwechsel einschließlich offener Zahlungen und Warnhinweisen prüfen.                                                                             |
| MINSPLIT-V-005 | MINSPLIT-REQ-011                  | Löschung in jeder Phase nur nach Sicherheitsbestätigung und Namenseingabe; alle Daten und Links dauerhaft ungültig.                                                                  |
| MINSPLIT-V-006 | MINSPLIT-REQ-012–MINSPLIT-REQ-014 | Ausgabe mit Titel, gültigem Zahler und positivem Eurobetrag erfassen; Einzelstorno, Neuanlage, Chronik und vorläufige Verteilung prüfen.                                             |
| MINSPLIT-V-007 | MINSPLIT-REQ-015–MINSPLIT-REQ-016 | Gleichmäßige Cent-Verteilung und Restbetrag gemäß Formeln prüfen; verbindliche Berechnung genau einmal.                                                                              |
| MINSPLIT-V-008 | MINSPLIT-REQ-017–MINSPLIT-REQ-019 | Nicht verrechenbare Cent aus jüngsten gültigen Ausgaben zuordnen, mehrere Zahler und vorläufige Salden prüfen.                                                                       |
| MINSPLIT-V-009 | MINSPLIT-REQ-020–MINSPLIT-REQ-021 | Festen Zahlungsplan aus Ausgangssalden deterministisch in Beitrittsreihenfolge berechnen; keine Null- oder Teilzahlungen; gleiche Eingaben liefern gleichen Plan.                    |
| MINSPLIT-V-010 | MINSPLIT-REQ-022–MINSPLIT-REQ-023 | Offene Zahlung vollständig bestätigen und stornieren; Doppelbuchung und widersprüchliche Änderungen ablehnen; Plan unverändert.                                                      |
| MINSPLIT-V-011 | MINSPLIT-REQ-024–MINSPLIT-REQ-027 | Salden, Balken, Status und Fortschritt nach Bestätigung/Storno; keine Zahlungen erforderlich ohne 0/0-Rechnung darstellen.                                                           |
| MINSPLIT-V-012 | MINSPLIT-REQ-028–MINSPLIT-REQ-029 | Tatsächliche und verrechenbare Gesamtausgaben trennen; ignorierte Beträge mit Zahlern anzeigen; Abrechnungssalden können null erreichen.                                             |
| MINSPLIT-V-013 | MINSPLIT-REQ-030                  | Endgültig schließen mit und ohne offene Zahlungen; anschließend ausschließlich lesbare Abrechnung.                                                                                   |
| MINSPLIT-V-014 | MINSPLIT-REQ-031–MINSPLIT-REQ-033 | Eröffnung, Gruppierung, Freigabe und Auswahl der handelnden Person prüfen.                                                                                                           |
| MINSPLIT-V-015 | MINSPLIT-REQ-034–MINSPLIT-REQ-038 | Übersicht, Chronik, Teilnehmer und Einstellungen während AKTIV mit den erlaubten Aktionen prüfen.                                                                                    |
| MINSPLIT-V-016 | MINSPLIT-REQ-039–MINSPLIT-REQ-044 | Übersicht, Zahlungsbestätigung/Storno, Umbenennung und endgültigen Abschluss während IN ABRECHNUNG prüfen.                                                                           |
| MINSPLIT-V-017 | MINSPLIT-REQ-045                  | Geschlossene Gruppe lesen; nur berechtigte Linkverwaltung/Löschung; Accountlöschung in allen Phasen und accountunabhängige Beiträge prüfen.                                          |
| MINSPLIT-V-018 | MINSPLIT-REQ-046                  | Jede erfolgreiche fachliche Aktion und den richtigen Handelnden protokollieren; Namensänderungen historisch nachvollziehbar darstellen.                                              |
| MINSPLIT-V-019 | MINSPLIT-REQ-047–MINSPLIT-REQ-048 | Alle Fehler- und Sonderfälle gemäß Tabelle prüfen, insbesondere konkurrierende Aktionen, ungültige Links, Eingabefehler, Netzwerkfehler und manuelle Aktualisierung.                 |

## 4.2 Berechnungsbeispiele

Anforderungen: MINSPLIT-REQ-012–MINSPLIT-REQ-014, MINSPLIT-REQ-015–MINSPLIT-REQ-016, MINSPLIT-REQ-017–MINSPLIT-REQ-019, MINSPLIT-REQ-006–MINSPLIT-REQ-007.

| Fall                 | Gültige Ausgaben                          | Aktive Personen | Verrechenbar | Rest   | Konsequenz                                                            |
| -------------------- | ----------------------------------------- | --------------- | ------------ | ------ | --------------------------------------------------------------------- |
| Voll teilbar         | Anna 6,00 €                               | 3               | 6,00 €       | 0,00 € | Jede Person trägt 2,00 €                                              |
| Mehrere Zahler       | Anna 0,04 €; Ben danach 0,03 €            | 5               | 0,05 €       | 0,02 € | Anna 0,04 € und Ben 0,01 € berücksichtigt; Ben trägt 0,02 € selbst    |
| Kleinstbetrag        | Anna 0,03 €                               | 5               | 0,00 €       | 0,03 € | Kein Zahlungsplan, Anna trägt die 3 Cent selbst                       |
| Storno               | Anna 10,00 € storniert; Ben 6,00 € gültig | 3               | 6,00 €       | 0,00 € | Nur Bens 6,00 € zählen; Ursprungs- und Stornoereignis bleiben         |
| Teilnehmerentfernung | Ben 9,00 €; Ben entfernt, Anna übernimmt  | 2 verbleiben    | 9,00 €       | 0,00 € | Ben-Ausgabe storniert, Anna-Ausgabe neu angelegt; beide tragen 4,50 € |
| Leere Gruppe         | Keine                                     | 2               | 0,00 €       | 0,00 € | Übergang zulässig, keine Ausgleichszahlungen                          |

Beispiel bei fünf Personen und insgesamt 0,06 €: `V=0,05 €`, `r=0,01 €`, pro Person `q=0,01 €`. Die Ausgabe am Ende der Chronologie trägt das eine ignorierte Cent; minSplit erstellt trotzdem Zahlungen für den verrechenbaren Anteil.

## 4.3 Zahlungsplan und Abschluss

Anforderungen: MINSPLIT-REQ-020–MINSPLIT-REQ-021, MINSPLIT-REQ-022–MINSPLIT-REQ-023, MINSPLIT-REQ-024–MINSPLIT-REQ-027, MINSPLIT-REQ-028–MINSPLIT-REQ-029, MINSPLIT-REQ-030.

- Anna zahlt 15,00 €, Ben und Clemens je 0,00 € (3 Aktive): Jeder trägt 5,00 €; Ben → Anna 5,00 €, Clemens → Anna 5,00 €. Fortschritt 0/2 → 1/2 → 2/2; Salden aller drei danach null.
- Ben → Anna 5,00 € wurde bestätigt, dann von Clemens storniert: Die Zahlung ist erneut offen; der Fortschritt sinkt um eins, die Salden der beiden Betroffenen springen zurück; **beide Aktionen** bleiben in der Chronik.
- Gruppe mit 5 Teilnehmern, 0,03 € gültiger Ausgabe: `V=0`, `r=0,03 €`; keine Zahlung, Anzeige des ignorierten Betrags und seiner zahlenden Person; Statuswechsel und Schließen weiterhin möglich.
- Vorzeitig geschlossen bei 1/2 erledigten Zahlungen: Die offene Zahlung bleibt sichtbar und unerledigt; weitere Bestätigung oder Stornierung ist untersagt.
