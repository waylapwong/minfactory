# 10. Qualitätsanforderungen

## Inhaltsverzeichnis

- [10.1 Qualitätsszenarien](#101-qualitätsszenarien)

Es gelten die [übergreifenden Vorgaben der minFactory-arc42](../minfactory/10-quality-requirements.md).

## 10.1 Qualitätsszenarien

Die fachlichen [56 Prüffälle](../../business/minpoker/04-verification.md) sind die Basis. Die folgenden technischen Szenarien ergänzen sie.

| ID | Ausgangssituation und Ereignis | Erwartetes Systemverhalten | Prüfkriterium / Nachweis | Fachbezug / Qualitätsziel |
| --- | --- | --- | --- | --- |
| MINPOKER-QS-001 | Ungültiger Raise oder Aktion außerhalb Zug | Keine Mutation, keine neue Version, verständlicher Fehler | Erwartetes Verhalten als Prüfkriterium. | MINPOKER-V-016–MINPOKER-V-019, MINPOKER-V-043 |
| MINPOKER-QS-002 | Zufällige gültige Handfolgen mit All-ins/Side Pots | Summe der Chips gemäß Invariante, keine doppelte Karte, korrekte Gewinner pro Pot | Erwartetes Verhalten als Prüfkriterium. | MINPOKER-V-014, MINPOKER-V-021–MINPOKER-V-024, MINPOKER-V-047 |
| MINPOKER-QS-003 | Zwei parallele Sitzansprüche oder Teilnahmen in zwei Partien | Genau ein gültiger Commit je Sitz bzw. Principal | Erwartetes Verhalten als Prüfkriterium. | MINPOKER-V-002, MINPOKER-V-005 |
| MINPOKER-QS-004 | Wiederholter Command und Timeout gleichzeitig | Höchstens eine fachliche Wirkung; alter Turn-/Timer-Identifier wirkungslos | Erwartetes Verhalten als Prüfkriterium. | MINPOKER-V-031, MINPOKER-V-043 |
| MINPOKER-QS-005 | Zuschauer, Ersteller, anderer Spieler oder alter Socket fragt private Daten ab | Null unberechtigte Karten/Credentials in Payloads, Logs und Fehlermeldungen | Erwartetes Verhalten als Prüfkriterium. | MINPOKER-V-004, MINPOKER-V-042 |
| MINPOKER-QS-006 | Verbindungswechsel und verspäteter Disconnect | Neue Session bleibt gültig; alter Socket kann nicht handeln oder private Karten empfangen | Erwartetes Verhalten als Prüfkriterium. | MINPOKER-V-004, MINPOKER-V-032 |
| MINPOKER-QS-007 | DB-Fehler vor Commit; verlorenes Event nach Commit | Kein bestätigter Teilzustand; nach Sync exakt letzter gültiger Commit | Erwartetes Verhalten als Prüfkriterium. | MINPOKER-V-043, MINPOKER-V-046 |
| MINPOKER-QS-008 | Neustart mit offener Hand, Side Pot und Timer | Letzter bestätigter Turnierstand erhalten; offene Hand verworfen, keine Chips aus der verlorenen Hand übertragen; pausiert, neue Hand beim Fortsetzen | Erwartetes Verhalten als Prüfkriterium. | MINPOKER-V-034, MINPOKER-V-044 |
| MINPOKER-QS-009 | Nicht rehydrierbarer Zustand | Fehlerabbruch ohne erfundenen Sieger; unbekannte Daten gekennzeichnet | Erwartetes Verhalten als Prüfkriterium. | MINPOKER-V-045, MINPOKER-V-055 |
| MINPOKER-QS-010 | Pause mit 17 Sekunden, spätere Fortsetzung | Verbleibende 17 Sekunden im logischen Zeitmodell; alte Callbacks ignoriert | Erwartetes Verhalten als Prüfkriterium. | MINPOKER-V-034 |
| MINPOKER-QS-011 | Abbruch bei offenen Einsätzen und ausgeschiedenem Spieler | Keine weitere Karte/Potverteilung; Erstattung und Entnahme korrekt; Handzähler unverändert | Erwartetes Verhalten als Prüfkriterium. | MINPOKER-V-036, MINPOKER-V-049 |
| MINPOKER-QS-012 | Terminale Summary / Löschung | Ergebnis schreibgeschützt, nicht in öffentlicher Liste; nach Delete keine Wiederbelebung durch Timer/Cache | Erwartetes Verhalten als Prüfkriterium. | MINPOKER-V-008, MINPOKER-V-037, MINPOKER-V-041 |
| MINPOKER-QS-013 | Kleine und große Viewports, Tastatur, Disconnect | Sechs Plätze nachvollziehbar, erlaubte Aktionen erreichbar, keine Aktionen im unsynchronisierten Zustand | Erwartetes Verhalten als Prüfkriterium. | MINPOKER-V-038–MINPOKER-V-039, MINPOKER-V-046, MINPOKER-V-054 |
| MINPOKER-QS-014 | Änderung einer fachlichen Regel | Autoritative Entscheidung an genau einer fachlichen Stelle, keine duplizierte Wettrechnung im Client | Erwartetes Verhalten als Prüfkriterium. | MINPOKER-REQ-017–MINPOKER-REQ-071 |
| MINPOKER-QS-015 | Viele Zuschauer bei sechs Spielern | Keine fachliche Beeinflussung; Übertragung und Speicher messen, keine willkürliche fachliche Zuschauerobergrenze | Erwartetes Verhalten als Prüfkriterium. | MINPOKER-REQ-009–MINPOKER-REQ-016 |

Quantitative Last-/Latenzziele sind noch nicht festgelegt. Messungen müssen vor Festlegung sinnvoller Grenzwerte erfolgen.

Die Teststrategie steht in [Kapitel 8](08-crosscutting-concepts.md#87-teststrategie).
