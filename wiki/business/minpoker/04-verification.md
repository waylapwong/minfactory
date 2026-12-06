# 4. Verifikation

Die folgenden fachlichen Prüffälle definieren erwartetes Verhalten des Zielprodukts. Sie sind keine Aussage über bereits ausgeführte Tests. Anforderungen: [Kapitel 3](03-specific-requirements.md).

| ID | Bezug | Szenario | Erwartung |
| --- | --- | --- | --- |
| V-01 | MP-01 | Gast öffnet Übersicht und tritt bei; versucht Erstellung | Übersicht und Beitritt erlaubt; Erstellung nur mit Account |
| V-02 | MP-01 | Ersteller spielt in A und verwaltet B | Verwaltung erlaubt, zusätzliche Teilnahme nicht |
| V-03 | MP-01 | Namen mit 1, 64, 0 und 65 Zeichen; Alice/alice | 1/64 gültig, 0/65 ungültig; Dublette abgelehnt |
| V-04 | MP-01 | Gleicher Avatar, zweite Verbindung, verlorene Gastidentität | Avatar erlaubt; neueste Verbindung maßgeblich; keine Sitzübernahme ohne Identität |
| V-05 | MP-02 | Zwei Zuschauer wählen gleichzeitig denselben Sitz | Genau ein erfolgreicher Sitzanspruch; anderer bleibt Zuschauer |
| V-06 | MP-02 | Sitzwechsel, Disconnect und ausdrückliches Verlassen vor Start | Kein Sitzwechsel; Disconnect reserviert Sitz; Verlassen gibt ihn frei |
| V-07 | MP-02 | Nur ein verbundener sitzender Spieler; danach zwei | Start zunächst abgelehnt, anschließend erlaubt; kein Ready erforderlich |
| V-08 | MP-02 | Beitritt nach Start; abgeschlossene Partie per Link | Nur Zuschauer; Summary schreibgeschützt |
| V-09 | MP-03 | Start mit sechs Spielern | Sechs Stacks à 1.000 Chips; keine zusätzlichen Chips |
| V-10 | MP-03 | Level läuft während einer Hand ab | Timer null, unveränderte Blinds; nächste Hand genau nächstes Level mit 10 Minuten |
| V-11 | MP-03 | Letztes Level abgelaufen | Blinds 1000/2000 bleiben; Hinweis statt Countdown |
| V-12 | MP-04 | Erste Dealer-Ziehung mit Gleichstand | Nur höchstgleichrangige Spieler ziehen erneut; Ergebnis öffentlich |
| V-13 | MP-04 | Leere Sitze; Übergang zu Heads-up | Leere Sitze übersprungen; reguläre BB-Übergangsregel und Heads-up-Zugreihenfolge |
| V-14 | MP-04 | Stack geringer als Blind | Gesamter Reststack gesetzt, Spieler All-in |
| V-15 | MP-04/06 | Hand mit Showdown; weitere Hand möglich | Keine doppelten Karten oder Burn Cards; Ergebnis fünf Sekunden, danach nächste Hand |
| V-16 | MP-05 | Check bei offenem Einsatz, Fold bei möglichem Check | Check abgelehnt, Fold zulässig |
| V-17 | MP-05 | BB 100; Bet 100; Raise auf 300 | Nächster vollständiger Raise mindestens auf 500; angezeigter Betrag ist Gesamteinsatz |
| V-18 | MP-05 | Bet 100, Call 100, All-in auf 150 | Bereits handelnde Spieler ohne weiteren vollständigen Raise dürfen nicht erneut raisen |
| V-19 | MP-05 | Bet 100, Call 100, All-in 150, weiterer All-in 200 | Kumulierte Erhöhung von 100 eröffnet dem ursprünglichen Spieler das Raise-Recht erneut |
| V-20 | MP-06 | Alle bis auf einen folden preflop | Letzter gewinnt; keine zusätzlichen Community Cards; fremde verdeckte Karten bleiben privat |
| V-21 | MP-06 | Alle verbleibenden Spieler preflop All-in | Berechtigte Hände offen; Flop, Turn, River zeitversetzt; keine weiteren Aktionen |
| V-22 | MP-06 | A 100, B 200, C 300 gesetzt | 100 an C zurück; Main Pot 300 und Side Pot 200; A nicht side-pot-berechtigt |
| V-23 | MP-06 | Zwei gleichrangige Gewinner teilen 101 Chips | 50 je Gewinner; Restchip an ersten berechtigten Gewinner links vom Dealer |
| V-24 | MP-06 | Bestes Blatt liegt vollständig auf dem Board | Gleichrangige berechtigte Hände teilen den Pot; Farben entscheiden nicht |
| V-25 | MP-07 | Spieler foldet durch bestätigtes Ausscheiden bei 50 Einsatz und 450 Stack | 50 bleiben im Pot; 450 verlassen Turnier; Platzierung erfasst; kein aktiver Wiedereinstieg |
| V-26 | MP-07 | All-in-Spieler möchte ausscheiden | Gewinnberechtigung bis Handabschluss erhalten; danach Ausscheiden |
| V-27 | MP-07 | Zwei Spieler gleichzeitig ohne Chips, vier Spieler insgesamt vor Ausscheiden | Beide Platz 3, Platz 4 übersprungen; verbleibende Spieler spielen weiter |
| V-28 | MP-07 | Spieler wird entfernt, erneuter Beitritt, Freigabe | Sperre verhindert Beitritt; nach Freigabe nur Zuschauer im gestarteten Turnier |
| V-29 | MP-07/09 | Regulärer Abschluss mit einem Spieler bzw. kein verbleibender Spieler | Gewinner bei regulärem Ende; Abbruch ohne Gewinner bei null |
| V-30 | MP-08 | Sit-out bei möglichem Check; Deaktivierung nach Fold | Sofort Fold statt Check; keine Reaktivierung gefoldeter Hand |
| V-31 | MP-08 | 60 Sekunden ohne Aktion bei offenem bzw. keinem Einsatz | Fold bzw. Check, jeweils anschließender Sit-out |
| V-32 | MP-08 | Disconnect während Zug, Wiederverbindung nach Timeout | Verbleibende Zugzeit abwarten; nach Wiederverbindung Sit-out manuell deaktivieren |
| V-33 | MP-08/09 | Alle Spieler im Sit-out | Automatische Pause; Fortsetzen nur durch Ersteller mit mindestens einem aktiven Spieler |
| V-34 | MP-09 | Pause bei 17 Sekunden Restzugzeit und laufendem Blind-Timer | Alle spielrelevanten Abläufe eingefroren; nach Fortsetzen 17 Sekunden Restzugzeit |
| V-35 | MP-09 | Ersteller getrennt, andere Spieler aktiv | Turnier läuft weiter |
| V-36 | MP-09/11 | Sofortiger bestätigter Abbruch mit offener Hand und unverteilten Einsätzen | Einsätze zurück; keine weitere Aufdeckung, Potverteilung oder abgeschlossene Hand; Abgebrochen ohne Gewinner |
| V-37 | MP-09 | Löschversuch aktiv, anschließend beendet | Aktiv nicht löschbar; nach Ende und Bestätigung Löschung inklusive Summary |
| V-38 | MP-10 | Spieler-/Zuschaueransicht, Fold und Wettrundenwechsel | Eigener Sitz unten, sechs Plätze; Karten gemäß Rechten; Aktion bis Rundenwechsel sichtbar |
| V-39 | MP-10 | Halber Pot bei 101 Chips; Anzeige BB | Halber Pot 50 vor zulässiger Begrenzung; BB höchstens zwei Dezimalstellen; Einsätze ganzzahlig |
| V-40 | MP-11 | Abgeschlossene und annullierte Hände, Pause, Ausfall | Summary zählt nur abgeschlossene Hände; aktive Zeit ohne Pause/Ausfall |
| V-41 | MP-11 | Abbruch mit bereits ausgeschiedenen und verbleibenden Spielern | Bestehende Plätze erhalten; übrige ohne Platz mit Stack; kein Gewinner |
| V-42 | MP-12 | Spieler, Zuschauer und nicht mitspielender Ersteller lesen Spiel | Keine fremden verdeckten Handkarten oder privaten Accountdaten |
| V-43 | MP-12 | Doppelter Aktionsversuch, Aktion/Timeout gleichzeitig | Höchstens eine gültige Zustandsänderung; keine doppelten Chipbewegungen |
| V-44 | MP-12 | Neustart mitten in Hand mit Side Pot und laufendem Timer | Vollständiger Zustand wiederhergestellt, pausiert, Ausfallzeit ausgeschlossen |
| V-45 | MP-12 | Nicht zuverlässig wiederherstellbarer Zustand | Fehlerbedingter Abbruch ohne erfundenen Gewinner |
| V-46 | MP-12 | Veraltete Ansicht, Verbindungsabbruch, ungültiger Link | Synchronisierung bzw. letzte Ansicht mit deaktivierten Aktionen bzw. verständlicher Hinweis |
| V-47 | MP-01–12 | Folge regulärer Aktionen und Ausscheiden | Chips bleiben erhalten außer ausdrücklich entnommenen Reststacks; keine doppelten Karten, unzulässigen Aktionen oder privaten Datenlecks |
| V-48 | MP-06 | Gewinner ohne Showdown zeigt beide Karten innerhalb der fünf Sekunden bzw. versucht es danach | Nur innerhalb der Ergebnisanzeige erlaubt; beide Karten öffentlich, Timer unverändert |
| V-49 | MP-07/09 | Spieler scheidet mit 50 Chips im Pot aus; danach sofortiger Turnierabbruch | 50 Chips zurückerstattet und aus dem Turnier entfernt; Platzierung unverändert, kein Wiedereinstieg |
| V-50 | MP-07 | Freiwillige Aufgabe lässt nur einen Spieler übrig, laufende Hand offen | Regulärer Handabschluss und Potverteilung; verbleibender Spieler gewinnt; keine weitere Hand |
| V-51 | MP-07/09 | Freiwilliges Ausscheiden oder Entfernung während Pause | Sofort wirksam, All-in-Ausnahme bleibt gültig; bei feststehendem Turnierende regulärer Abschluss, sonst Timer eingefroren |
| V-52 | MP-01/02 | Vor Start entfernter Teilnehmer wird freigegeben | Er darf erneut einen freien Sitz belegen und bisherigen Namen verwenden |
| V-53 | MP-10 | P = 300, C = 100, E = 20; ausreichend Stack und Raise-Recht | Pot bzw. Halbpot zusätzlich 500 bzw. 300 Chips, Gesamteinsatz 520 bzw. 320 Chips |
| V-54 | MP-10 | Anzeige auf BB umgeschaltet; direkte Eingabe 352 Chips | Eingabeeinheit bleibt Chips; genau 352 Chips als gewählter Gesamteinsatz, sofern zulässig |
| V-55 | MP-12 | Wiederherstellung scheitert, nur einige Platzierungen sind zuverlässig | Fehlerbedingter Abbruch, verlässliche Platzierungen sichtbar, fehlende Angaben als nicht verfügbar, kein Gewinner |
| V-56 | MP-03 | Dealer-Ziehung vor erster Hand | Blind-Timer und aktive Turnierzeit beginnen erst mit erster Pokerhand |
