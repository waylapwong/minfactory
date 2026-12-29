# 3. Spezifische Anforderungen

## Inhaltsverzeichnis

- [3.1 Identität, Zugang und Rollen](#31-identität-zugang-und-rollen)
- [3.2 Partie erstellen, finden und beitreten](#32-partie-erstellen-finden-und-beitreten)
- [3.3 Turnier, Chips und Blind-Level](#33-turnier-chips-und-blind-level)
- [3.4 Handbeginn, Karten und Positionen](#34-handbeginn-karten-und-positionen)
- [3.5 Wettrunden und Aktionen](#35-wettrunden-und-aktionen)
- [3.6 Handabschluss, Showdown und Potverteilung](#36-handabschluss-showdown-und-potverteilung)
- [3.7 Ausscheiden und Platzierungen](#37-ausscheiden-und-platzierungen)
- [3.8 Sit-out, Zugzeit und Wiederverbindung](#38-sit-out-zugzeit-und-wiederverbindung)
- [3.9 Turnierlebenszyklus und Verwaltung](#39-turnierlebenszyklus-und-verwaltung)
- [3.10 Spielansicht und Interaktion](#310-spielansicht-und-interaktion)
- [3.11 Platzierungen und Turnier-Summary](#311-platzierungen-und-turnier-summary)
- [3.12 Informationsschutz, Störungen und Integrität](#312-informationsschutz-störungen-und-integrität)

> Abgestimmter fachlicher Soll-Zustand. Fachliche Prüffälle stehen in [Kapitel 4](04-verification.md). Übergreifende Anforderungen gelten gemäß [minFactory](../minfactory/03-specific-requirements.md).

## 3.1 Identität, Zugang und Rollen

- **MINPOKER-REQ-001:** Partien erstellen und eigene Partien verwalten dürfen nur User und Admins gemäß [MINFACTORY-REQ-012](../minfactory/03-specific-requirements.md#32-rollen-und-zugriff). Öffentliche Partien dürfen auch Guests ohne zusätzliche Einladung finden, spielen und beobachten.
- **MINPOKER-REQ-002:** Ein Benutzer darf gleichzeitig nur an einer Partie teilnehmen (als Spieler oder Zuschauer). Er darf beliebig viele eigene Partien besitzen und verwalten; reine Verwaltungsfunktionen zählen nicht als Teilnahme.
- **MINPOKER-REQ-003:** Der Ersteller muss nicht mitspielen. Er behält seine Verwaltungsrechte auch nach Verlassen oder Ausscheiden.
- **MINPOKER-REQ-004:** Jeder Teilnehmer muss beim erstmaligen Beitritt als Zuschauer einen Namen wählen. Der optionale plattformweite Anzeigename gemäß [MINFACTORY-REQ-044](../minfactory/03-specific-requirements.md#36-benutzerprofil) dient Usern und Admins vor dem Beitritt als änderbare Vorgabe. Fehlt der Name oder ist er ungültig oder bereits vergeben, müssen sie einen lokalen Namen wählen; Guests wählen ihren Teilnehmernamen selbst. Der gewählte Name ist während der gesamten Teilnahme unveränderlich. Profiländerungen werden nicht in laufende Teilnahmen übernommen.
- **MINPOKER-REQ-005:** Teilnehmernamen müssen innerhalb der Partie für Spieler und Zuschauer gemeinsam ohne Unterscheidung der Groß-/Kleinschreibung eindeutig sein. Konkurrierende Ansprüche auf denselben Namen dürfen höchstens einmal erfolgreich sein. Namen aus einem gestarteten Turnier ausgeschiedener Spieler bleiben bis zur Löschung reserviert. Ausdrückliches Verlassen oder Entfernung vor Turnierstart gibt den bisherigen Namen frei; ein wieder zugelassener Teilnehmer darf ihn erneut verwenden, sofern er nicht anderweitig belegt ist. Teilnehmer- und Turniername müssen jeweils 1–64 UTF-16-Codeeinheiten nach Randbereinigung enthalten. Der Zeichenvorrat und die gemeinsame Namensvalidierung richten sich nach MINFACTORY-REQ-092.
- **MINPOKER-REQ-006:** Teilnehmer werden ausschließlich textuell mit ihrem gewählten Namen identifiziert. Avatare sind in minPoker nicht vorgesehen.
- **MINPOKER-REQ-007:** Gastidentität und registrierter Account bleiben getrennt. Eine laufende Gastteilnahme darf nicht mit einem Account verknüpft werden. Vor der Teilnahme als Account muss eine der aktuellen Browsersitzung zuordenbare laufende Gastteilnahme ausdrücklich verlassen werden; reine Anmeldung oder ein Kontowechsel übernimmt keinen Sitz.
- **MINPOKER-REQ-008:** Die Gastidentität gilt ausschließlich während der aktuellen Browsersitzung. Pro Teilnehmer ist nur eine verwendbare Verbindung zulässig; die neueste Verbindung derselben Identität ersetzt die bisherige. Innerhalb der Browsersitzung ist eine ausdrücklich ausgelöste Wiederverbindung nach Reload mit gültigem Identitätsnachweis möglich. Nach Ende der Browsersitzung oder Verlust des Nachweises darf die bisherige Gastidentität nicht über einen Namen oder eine neue Identität übernommen werden. Ein belegter Sitz bleibt bis zum ausdrücklichen Verlassen vor Turnierstart, zur Entfernung durch den Ersteller vor Turnierstart oder zum fachlichen Ausscheiden beziehungsweise Turnierende reserviert. Ein bloßer Verbindungsabbruch und das Schließen des Browsers dürfen nicht als zuverlässiges ausdrückliches Verlassen behandelt werden.

## 3.2 Partie erstellen, finden und beitreten

- **MINPOKER-REQ-009:** Eine Partie wird mit einem Turniernamen erstellt, der nach Erstellung unveränderlich ist. Alle Partien sind öffentlich, sämtliche Spielparameter fest vorgegeben. Es gibt keine Auswahl eines Spielmodus oder einer Sichtbarkeit und keine gespeicherten individuellen Spielparameter.
- **MINPOKER-REQ-010:** Bei Erstellung entsteht genau ein unveränderlicher Partielink, gültig bis zur Löschung. Es gibt keine Linkerneuerung.
- **MINPOKER-REQ-011:** Die öffentliche Übersicht enthält wartende, aktive und pausierte Partien. Beendete und abgebrochene Partien sind nur über ihren Partielink als schreibgeschützte Ergebnisansicht zugänglich.
- **MINPOKER-REQ-012:** Eine Partie besitzt genau sechs Sitzplätze. Mindestens zwei und höchstens sechs Spieler nehmen an einem Turnier teil; die Zuschauerzahl ist fachlich nicht begrenzt.
- **MINPOKER-REQ-013:** Neue Teilnehmer sind zunächst Zuschauer. Vor Turnierstart kann ein Zuschauer einen beliebigen freien Sitzplatz belegen. Bei der Sitzplatzwahl erfolgt keine erneute Namenswahl. Die Sitzposition ist nach Belegung unveränderlich.
- **MINPOKER-REQ-014:** Ein belegter Sitzplatz kann nicht durch Wechsel in die Zuschauerrolle freigegeben oder getauscht werden. Ausdrückliches Verlassen oder Entfernung durch den Ersteller vor Start gibt den Platz und die Live-Teilnahme frei; ein bloßer Verbindungsabbruch oder Verlust der Gastidentität nicht. Ein vor Start entfernter Teilnehmer darf nach Aufhebung seiner Sperre erneut beitreten und einen freien Sitzplatz belegen.
- **MINPOKER-REQ-015:** Ein Bereitschaftsstatus ist nicht erforderlich. Der Ersteller startet manuell, sobald mindestens zwei sitzende Spieler verbunden sind. Nach dem Start ist kein neuer aktiver Beitritt mehr möglich; weitere Teilnehmer können nur zuschauen.
- **MINPOKER-REQ-016:** Bei konkurrierender Wahl desselben Sitzplatzes erhält ihn der erste erfolgreiche Teilnehmer. Der andere bleibt Zuschauer und erhält einen verständlichen Hinweis.

## 3.3 Turnier, Chips und Blind-Level

- **MINPOKER-REQ-017:** Gespielt wird ausschließlich No Limit Texas Hold’em als Single-Table-Turnier. Alle Spieler erhalten beim Start genau 1.000 ganzzahlige virtuelle Chips. Es gibt kein weiteres Guthaben, Nachkaufen, Rebuy oder Ante.
- **MINPOKER-REQ-018:** Das Turnier verwendet folgenden festen Blindplan; SB bezeichnet Small Blind, BB Big Blind.

- **MINPOKER-REQ-019:** Für den festen Blindplan müssen die folgenden Werte gelten.

| Level |   SB |   BB |
| ----- | ---: | ---: |
| 1     |    5 |   10 |
| 2     |   10 |   20 |
| 3     |   15 |   30 |
| 4     |   20 |   40 |
| 5     |   30 |   60 |
| 6     |   50 |  100 |
| 7     |   75 |  150 |
| 8     |  100 |  200 |
| 9     |  125 |  250 |
| 10    |  150 |  300 |
| 11    |  200 |  400 |
| 12    |  300 |  600 |
| 13    |  400 |  800 |
| 14    |  500 | 1000 |
| 15    |  600 | 1200 |
| 16    |  800 | 1600 |
| 17    | 1000 | 2000 |

- **MINPOKER-REQ-020:** Jedes Level dauert zehn Minuten aktiver Levelzeit. Bei Ablauf während einer Hand bleiben deren Blinds unverändert; der Timer steht bei null, bis die nächste Hand beginnt. Erst dann beginnt genau das folgende Level mit vollen zehn Minuten. Level werden nicht übersprungen.
- **MINPOKER-REQ-021:** Nach Ablauf des letzten Levels bleiben die Blinds konstant; anstelle eines Countdowns erscheint der Hinweis „Letztes Level“.
- **MINPOKER-REQ-022:** Es gibt keine planmäßigen automatischen Turnierpausen. Manuelle Pausen, die automatische Pause bei ausschließlich aussetzenden Spielern und die Wiederherstellungspause sind in [Abschnitt 3.8](#38-sit-out-zugzeit-und-wiederverbindung) und [Abschnitt 3.9](#39-turnierlebenszyklus-und-verwaltung) geregelt.
- **MINPOKER-REQ-023:** Die aktive Turnierzeit und der Timer des ersten Blind-Levels beginnen mit der ersten Pokerhand, nicht mit der Dealer-Ziehung; Pausen und Serverausfälle zählen nicht dazu.

## 3.4 Handbeginn, Karten und Positionen

- **MINPOKER-REQ-024:** Verwendet wird ein reguläres Pokerdeck mit 52 eindeutigen Karten ohne Joker. Jede Hand erhält eine neue zufällige Kartenreihenfolge. Keine Karte kommt innerhalb derselben Hand doppelt vor.
- **MINPOKER-REQ-025:** Der erste Dealer wird automatisch durch eine sichtbare Kartenziehung bestimmt: Jeder Spieler erhält eine Karte; der höchste Kartenrang gewinnt. Bei Gleichstand ziehen nur die höchstplatzierten Spieler erneut, bis ein Dealer feststeht. Gezogene Karten und Ergebnis sind für alle sichtbar.
- **MINPOKER-REQ-026:** Der Dealer rotiert nach jeder abgeschlossenen Hand im Uhrzeigersinn zum nächsten verbleibenden Spieler unter Überspringen leerer Plätze, mit der regulären Heads-up-Übergangsregel. Beim Übergang auf zwei Spieler wird die BB-Position so bestimmt, dass nach Möglichkeit kein Spieler zweimal hintereinander BB ist.
- **MINPOKER-REQ-027:** Bei mindestens drei Spielern folgen SB und BB im Uhrzeigersinn auf den Dealer. Heads-up ist der Dealer SB und handelt preflop zuerst, nach dem Flop zuletzt.
- **MINPOKER-REQ-028:** Die verpflichtenden Blinds werden vor der Wettrunde gesetzt. Ist der Stack geringer als die geforderte Blindhöhe, setzt der Spieler seinen gesamten Reststack als All-in.
- **MINPOKER-REQ-029:** Jeder Spieler erhält zwei private Handkarten, auch im Sit-out. Es gibt keine Burn Cards. Die Community Cards erscheinen als Flop (drei Karten), Turn (eine Karte) und River (eine Karte).
- **MINPOKER-REQ-030:** Eine weitere Hand beginnt automatisch nach fünf Sekunden Ergebnisanzeige, sofern das Turnier weiterläuft und nicht pausiert ist. Einzelne Hände können nicht separat durch den Ersteller abgebrochen werden.

## 3.5 Wettrunden und Aktionen

- **MINPOKER-REQ-031:** Die regulären Wettrunden sind Preflop, Flop, Turn und River. Preflop handelt bei mindestens drei Spielern der erste handlungsfähige Spieler links vom BB zuerst; postflop der erste handlungsfähige Spieler links vom Dealer. Heads-up gilt [Abschnitt 3.4](#34-handbeginn-karten-und-positionen). Gefoldete und All-in-Spieler werden bei der Zugreihenfolge übersprungen.
- **MINPOKER-REQ-032:** Fold ist auch zulässig, wenn Check möglich ist. Check ist nur ohne offenen Call-Betrag zulässig. Call gleicht den offenen Betrag bis zur Höhe des eigenen Stacks aus. Bet eröffnet eine Wettrunde ohne offenen Einsatz; Raise erhöht den bestehenden Einsatz.
- **MINPOKER-REQ-033:** Die regulären No-Limit-Mindestbeträge gelten: Eine eröffnende Bet beträgt mindestens einen BB, sofern nicht der verfügbare Stack geringer ist. Ein vollständiger Raise erhöht den zu erreichenden Gesamteinsatz mindestens um die letzte vollständige Erhöhung. Ein kleinerer Raise ist ausschließlich als All-in zulässig.
- **MINPOKER-REQ-034:** Ein unvollständiger All-in-Raise eröffnet für Spieler, die bereits gehandelt haben, nicht allein das Recht zum erneuten Raise. Kumulierte Erhöhungen, die für einen Spieler mindestens einen vollständigen Raise erreichen, eröffnen das Setzrecht nach regulären No-Limit-Regeln erneut. Noch nicht handelnde Spieler behalten ihre regulären Optionen.
- **MINPOKER-REQ-035:** Ein Spieler kann höchstens seinen verfügbaren Stack einsetzen. Der Betrag bei Bet/Raise bezeichnet den gesamten eigenen Einsatz in der aktuellen Wettrunde, nicht lediglich die zusätzliche Chipmenge. Bereits gesetzte Beträge werden entsprechend berücksichtigt.
- **MINPOKER-REQ-036:** Eine Wettrunde endet, sobald alle noch handlungsfähigen Spieler ihre erforderlichen Entscheidungen getroffen und offene Einsätze ausgeglichen haben oder keine weitere Wettrunde möglich ist. Ein Fold ist endgültig.
- **MINPOKER-REQ-037:** Nur der aktuell zugberechtigte Spieler darf eine zulässige Pokeraktion ausführen. Aktionen sind verbindlich und bedürfen keiner Bestätigung. Nicht zulässige Aktionen sind deaktiviert.

## 3.6 Handabschluss, Showdown und Potverteilung

- **MINPOKER-REQ-038:** Bleibt nur ein nicht gefoldeter Spieler übrig, gewinnt er die Hand ohne Showdown. Es werden keine weiteren Community Cards aufgedeckt. Während der fünfsekündigen Ergebnisanzeige darf der Gewinner freiwillig beide Handkarten für alle sichtbar machen. Der Ergebnis-Timer läuft unverändert weiter.
- **MINPOKER-REQ-039:** Sobald keine weiteren Einsätze möglich sind und mehrere Spieler noch gewinnberechtigt sind, werden deren Handkarten offengelegt. Fehlende Community Cards werden schrittweise in Abständen von einer Sekunde aufgedeckt (Flop als zusammengehörige Gruppe, dann Turn und River). Im regulären Showdown werden alle noch nicht gefoldeten Hände offengelegt.
- **MINPOKER-REQ-040:** Es zählt die beste Kombination aus genau fünf der sieben verfügbaren Karten; null, eine oder zwei Handkarten dürfen verwendet werden. Kartenfarben sind gleichwertig. Die Rangfolge und Gleichstandsregeln entsprechen regulärem Texas Hold’em (siehe Anhänge).
- **MINPOKER-REQ-041:** Nicht gecallte Einsatzanteile werden vor der Potverteilung gesondert zurückgegeben. Alle übrigen Einsätze bilden Main Pot und bei unterschiedlichen All-in-Beträgen Side Pots nach Beitragshöhe. Gefoldete Spieler tragen mit ihren Einsätzen zu den Pots bei, sind jedoch nicht gewinnberechtigt.
- **MINPOKER-REQ-042:** Jeder Pot wird unabhängig unter den dafür berechtigten Spielern ausgewertet. Gleich starke Hände teilen den jeweiligen Pot gleichmäßig in ganzen Chips; verbleibende Restchips werden einzeln im Uhrzeigersinn ab links vom Dealer an berechtigte gleichrangige Gewinner vergeben.
- **MINPOKER-REQ-043:** Die Ergebnisanzeige nennt Gewinner und Gewinnbeträge, bei einem Showdown zusätzlich Handkategorie und beste Fünf-Karten-Kombination. Bei mehreren Pots sind diese getrennt nachvollziehbar. Nicht aufgedeckte Karten dürfen nicht aus der Ergebnisanzeige ableitbar sein.
- **MINPOKER-REQ-044:** Nach der Potverteilung werden Ausscheidungen und Platzierungen festgestellt. Nur vollständig abgeschlossene Hände zählen zur Anzahl gespielter Hände.

## 3.7 Ausscheiden und Platzierungen

- **MINPOKER-REQ-045:** Ein Spieler scheidet aus, wenn er nach Abschluss einer Hand keine Chips mehr besitzt, freiwillig aufgibt oder vom Ersteller entfernt wird. Freiwilliges Ausscheiden ist jederzeit möglich und verlangt eine ausdrückliche Bestätigung der Endgültigkeit.
- **MINPOKER-REQ-046:** Während einer laufenden Hand wird bei freiwilligem Ausscheiden sofort gefoldet; bereits gesetzte Chips verbleiben im Pot, der nicht gesetzte Reststack wird aus dem Turnier entfernt. Ist der Spieler bereits All-in, erfolgt das Ausscheiden erst nach Handabschluss unter Erhalt seiner Gewinnberechtigung. Bei Entfernung durch den Ersteller gelten dieselben spielrelevanten Regeln.
- **MINPOKER-REQ-047:** Ein ausgeschiedener Spieler wird Zuschauer und sein Sitzplatz frei; ein Wiedereinstieg als Spieler ist ausgeschlossen. Ein durch den Ersteller entfernter Teilnehmer wird gesperrt. Der Ersteller darf diese Sperre aufheben; danach ist nur ein Beitritt als Zuschauer möglich, falls das Turnier bereits begonnen hat.
- **MINPOKER-REQ-048:** Freiwillige Ausscheidungen und Entfernungen erhalten eine reguläre Platzierung entsprechend der tatsächlichen Reihenfolge; je später das Ausscheiden, desto besser die Platzierung. Gleichzeitig durch dieselbe Potverteilung ausgeschiedene Spieler teilen sich die beste der für diese Gruppe verfügbaren Platzierungen; entsprechende Folgeplätze werden übersprungen (beispielsweise 1, 2, 2, 4).
- **MINPOKER-REQ-049:** Der letzte verbleibende Spieler mit Chips gewinnt regulär das Turnier. Der Turniersieg wird nach der Ergebnisanzeige und einer möglichen freiwilligen Kartenaufdeckung veröffentlicht. Steht das Turnierende fest, beginnt keine automatische Sit-out-Pause mehr. Verbleibt durch freiwilliges Ausscheiden oder Entfernung nur noch ein Spieler, wird die laufende Hand zunächst nach den regulären Pokerregeln abgeschlossen und der verbleibende Spieler zum Turniersieger erklärt. Die All-in-Ausnahme gilt bis zum Handabschluss; es werden keine zusätzlichen Hände begonnen, wenn das Turnierende feststeht. Bleibt kein Spieler übrig, wird das Turnier ohne Gewinner abgebrochen; für eine noch offene Hand gelten die Rückerstattungs- und Annullierungsregeln in [Abschnitt 3.9](#39-turnierlebenszyklus-und-verwaltung).
- **MINPOKER-REQ-050:** Der Ersteller kann selbst ausscheiden, behält aber seine Verwaltungsrechte.

## 3.8 Sit-out, Zugzeit und Wiederverbindung

- **MINPOKER-REQ-051:** Ein Spieler kann Sit-out jederzeit aktivieren oder deaktivieren, auch während einer Hand. Er behält Sitzplatz und Stack, erhält Handkarten und setzt verpflichtende Blinds. Bei jedem Zug im Sit-out erfolgt unmittelbar ein Fold, auch wenn Check möglich wäre. Ein All-in-Spieler benötigt keine weitere Aktion.
- **MINPOKER-REQ-052:** Nach Deaktivierung übernimmt der Spieler wieder zukünftige zulässige Aktionen selbst. Eine bereits gefoldete Hand wird nicht reaktiviert.
- **MINPOKER-REQ-053:** Jeder reguläre Spielerzug besitzt eine feste, nicht konfigurierbare Entscheidungszeit von 60 Sekunden. Nach Ablauf erfolgt einmalig ein automatischer Check, falls möglich, andernfalls Fold; anschließend wechselt der Spieler in Sit-out.
- **MINPOKER-REQ-054:** Ein Verbindungsabbruch entfernt keinen Spieler und löst nicht sofort einen Fold aus. Die aktuelle reguläre Zugzeit wird abgewartet; bei Ablauf greift die Timeout-Regel. Ist der getrennte Spieler noch nicht am Zug, gilt bei seinem nächsten regulären Zug die Zugzeit.
- **MINPOKER-REQ-055:** Wiederverbindung ist bis zum Ausscheiden oder Turnierende bei eindeutiger Wiedererkennung möglich; für Guests gilt die Browsersitzungsgrenze gemäß MINPOKER-REQ-008. Ein bereits ausgelöster Sit-out bleibt nach Wiederverbindung bestehen, bis er manuell deaktiviert wird.
- **MINPOKER-REQ-056:** Sind alle verbleibenden Spieler im Sit-out, pausiert das Turnier automatisch. Der Ersteller darf es erst fortsetzen, wenn mindestens ein verbleibender Spieler aktiv ist. Spieler dürfen ihren Sit-out während der Pause deaktivieren.
- **MINPOKER-REQ-057:** Eine getrennte Verbindung wird am Tisch zusätzlich zum Sit-out angezeigt. Die Trennung des Erstellers allein pausiert das Turnier nicht.

## 3.9 Turnierlebenszyklus und Verwaltung

- **MINPOKER-REQ-058:** Für den Turnierlebenszyklus müssen die folgenden Zustände und Übergänge gelten.

| Zustand     | Bedeutung                                 | Übergänge                                                                                                                                                      |
| ----------- | ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Wartend     | Noch nicht gestartet; Sitzplätze belegbar | Aktiv durch Ersteller; Löschung durch Ersteller                                                                                                                |
| Aktiv       | Regulärer Turnierablauf                   | Pausiert; Beendet bei regulärem Sieg; Abgebrochen bei Abbruch; Löschung durch Ersteller                                                                        |
| Pausiert    | Spielabläufe und Timer eingefroren        | Aktiv durch Ersteller bei mindestens einem aktiven Spieler; Beendet bei regulärem Sieg infolge Ausscheidens; Abgebrochen bei Abbruch; Löschung durch Ersteller |
| Beendet     | Regulärer Abschluss mit Gewinner          | Löschung durch Ersteller                                                                                                                                       |
| Abgebrochen | Vorzeitiger Abschluss ohne Gewinner       | Löschung durch Ersteller                                                                                                                                       |

- **MINPOKER-REQ-059:** Der Ersteller darf jederzeit während eines laufenden Turniers pausieren, auch mitten in einer Hand. Sämtliche spielrelevanten Abläufe einschließlich Blind-Timer, Zugzeit, Kartenausgabe und Ergebnisanzeige werden eingefroren. Beim Fortsetzen laufen die verbleibenden Zeiten weiter; es gibt keine neue volle Zugzeit.
- **MINPOKER-REQ-060:** Der Ersteller darf Teilnehmer einschließlich Zuschauer und Teilnehmer mit verlorener Gastidentität entfernen und gesperrte Teilnehmer wieder zulassen. Er darf mehrere eigene Partien unabhängig verwalten. Freiwilliges Ausscheiden und Entfernen sind auch während einer Pause mit sofortiger Wirkung zulässig, vorbehaltlich der All-in-Ausnahme in [Abschnitt 3.7](#37-ausscheiden-und-platzierungen). Wird dadurch das Turnierende erreicht, darf die laufende Hand zum regulären Abschluss abgewickelt und das Turnier unmittelbar beendet werden; andernfalls bleiben die Spielabläufe und Timer eingefroren.
- **MINPOKER-REQ-061:** Der Ersteller darf ein aktives oder pausiertes Turnier jederzeit nach Bestätigung der Unwiderruflichkeit sofort abbrechen. Eine laufende Hand wird annulliert; alle noch nicht zurückerstatteten Einsätze dieser Hand werden den jeweiligen Spielern zurückerstattet. Rückerstattungen an bereits ausgeschiedene Spieler werden ebenfalls aus dem Turnier entfernt; diese Spieler kehren nicht zurück und behalten ihre Platzierungen. Es erfolgt keine Gewinnerermittlung, weitere Kartenaufdeckung oder Potverteilung für die annullierte Hand. Bereits feststehende Turnierplatzierungen bleiben bestehen. Die Hand zählt nicht als abgeschlossen. Der Turnierabbruch kennt keinen Zwischenzustand und ist nicht rückgängig zu machen.
- **MINPOKER-REQ-062:** Regulär beendete und abgebrochene Turniere sind endgültig und schreibgeschützt. Ein weiteres Turnier am selben Tisch ist nicht möglich.
- **MINPOKER-REQ-063:** Nur der Ersteller darf eine Partie jeden Status nach ausdrücklicher Bestätigung des endgültigen Datenverlusts manuell löschen. Eine laufende Partie wird sofort ohne regulären Abschluss oder Abbruchauswertung beendet; auch die Daten einer offenen Hand werden endgültig entfernt. Die Partie einschließlich Summary wird dauerhaft unzugänglich, alle Teilnehmenden verlieren den Zugriff und der Link wird ungültig. Für eigene Partien bei Accountlöschung gilt [MINFACTORY-REQ-056](../minfactory/03-specific-requirements.md#38-accountlöschung-und-datenlebenszyklus). Bei Accountlöschung in einer fremden wartenden Partie müssen die Teilnahme, der Name und ein gegebenenfalls belegter Sitz unmittelbar freigegeben sowie alte Zugriffsrechte entzogen werden. In gestarteten fremden Partien bleiben gemäß [MINFACTORY-REQ-057](../minfactory/03-specific-requirements.md#38-accountlöschung-und-datenlebenszyklus) fachliche Teilnahme- und Ergebnisdaten ohne personenbezogene Accountzuordnung nach den Partieregeln erhalten.

## 3.10 Spielansicht und Interaktion

- **MINPOKER-REQ-064:** Für die Spielansicht gelten [MINFACTORY-REQ-083](../minfactory/03-specific-requirements.md#312-qualitätsanforderungen) und die übergreifenden [minDesign-Vorgaben](../../design/README.md). Die Spielansicht ist minimalistisch. In der Spieleransicht wird der Tisch so ausgerichtet, dass der eigene Sitz unten mittig erscheint. Alle sechs Sitzplätze bleiben sichtbar, auch leere.
- **MINPOKER-REQ-065:** Öffentliche Informationen umfassen Teilnehmernamen, Stacks, Einsätze, Dealer- und Blindpositionen, Community Cards, zulässig aufgedeckte Handkarten, aktuelle Wettrunde, Pots (bei mehreren getrennt), Spieleraktionen, Status, aktuelle/nächste Blinds, Level und Restzeit sowie laufende Zugzeit.
- **MINPOKER-REQ-066:** Gegnerische Handkarten werden verdeckt dargestellt, soweit keine berechtigte Aufdeckung erfolgt ist. Gefoldete Spieler erscheinen ausgegraut und ihre Karten sind für andere ausgeblendet. Eigene Karten bleiben nach Fold bis zum Handabschluss sichtbar.
- **MINPOKER-REQ-067:** Die zuletzt ausgeführte Aktion bleibt bis zur nächsten Wettrunde sichtbar; die eigene aktuelle Handkategorie wird ab dem Flop angezeigt.
- **MINPOKER-REQ-068:** Die Einsatzwahl erlaubt die direkte Festlegung eines gültigen Einsatzbetrags sowie die Schnellauswahl Minimum, halber Pot, Pot und Maximum. Werte werden auf den erlaubten Einsatzbereich begrenzt. Halbe Potbeträge werden auf ganze Chips abgerundet. All-in erfolgt über die reguläre Einsatzwahl beziehungsweise Call.
- **MINPOKER-REQ-069:** Chipbeträge können als absolute Chips oder Big Blinds dargestellt werden. Die BB-Anzeige besitzt maximal zwei Nachkommastellen. Die direkte Einsatzeingabe erfolgt unabhängig von der Anzeigeeinheit ausschließlich in ganzen Chips; die Einsatzsteuerung kennzeichnet die Einheit eindeutig.
- **MINPOKER-REQ-070:** Für die Pot-Schnellauswahl sei P der aktuell sichtbare Gesamtpot einschließlich bereits gesetzter Einsätze, C der noch offene Call-Betrag und E der bisherige eigene Einsatz in der aktuellen Wettrunde. Der zusätzliche Einsatz für Pot beträgt C + (P + C), für halben Pot C + abgerundet((P + C) / 2). Der ausgewählte Gesamteinsatz der Wettrunde ergibt sich jeweils durch Addition von E. Beispiel: P = 300, C = 100 ergibt 500 bzw. 300 zusätzliche Chips. Die Schnellauswahl respektiert den verfügbaren Stack, die Mindest-Raise-Regeln und die aktuelle Raise-Berechtigung; ist keine Bet bzw. kein Raise zulässig, kann die Schnellauswahl keine unzulässige Aktion auslösen.
- **MINPOKER-REQ-071:** Karten- und Chipzustände müssen ohne zusätzliche fachliche Verzögerung aktualisiert werden. Zeitversetzte Kartenaufdeckung und Ergebnisanzeige bleiben davon unberührt. Es gibt keinen Chat.

## 3.11 Platzierungen und Turnier-Summary

- **MINPOKER-REQ-072:** Bereits ausgeschiedene Platzierungen sind während des Turniers für alle Teilnehmer einsehbar.
- **MINPOKER-REQ-073:** Die Summary zeigt für alle Turnierspieler Platzierung, Name und Ausscheidungsgrund beziehungsweise Turniersieg. Sie enthält außerdem die aktive Turnierzeit und die Anzahl vollständig abgeschlossener Hände; letztere wird ausschließlich in der Summary angezeigt.
- **MINPOKER-REQ-074:** Bei Abbruch gibt es keinen offiziellen Gewinner. Bereits feststehende Platzierungen bleiben erhalten; noch verbleibende Spieler werden ohne Platzierung mit ihrem verbleibenden Stack dargestellt.
- **MINPOKER-REQ-075:** Die Summary bleibt bis zur Löschung der Partie über den unveränderten Partielink schreibgeschützt zugänglich, auch für zuvor unbeteiligte Personen.
- **MINPOKER-REQ-076:** Es gibt keine abrufbare Handhistorie, keine partieübergreifenden Spielerstatistiken und keine öffentliche Rangliste.

## 3.12 Informationsschutz, Störungen und Integrität

- **MINPOKER-REQ-077:** Andere Teilnehmer sehen als Identitätsinformation nur den gewählten Namen, keine privaten Accountdaten. Verdeckte Handkarten sind ausschließlich dem jeweiligen Spieler zugänglich. Ersteller und Zuschauer erhalten keine zusätzlichen Kartenrechte; öffentlich aufgedeckte Karten sind für alle zugänglich.
- **MINPOKER-REQ-078:** Ein Verbindungsabbruch zeigt dem Betroffenen den letzten bekannten Spielzustand mit verständlichem Verbindungshinweis; Spielaktionen sind deaktiviert. Die Wiederverbindung wird ausdrücklich ausgelöst und liefert den gültigen Zustand. Bei veraltetem oder unvollständigem Zustand bleiben betroffene Aktionen bis zur ausdrücklich ausgelösten lesenden Synchronisation gesperrt. Reguläre Zustandsupdates bleiben zulässig. Automatische Wiederverbindung, automatische Wiederholung fehlerhafter Aktionen und automatische Fehler-Synchronisierung sind nicht vorgesehen.
- **MINPOKER-REQ-079:** Für abgelehnte Spieleraktionen gelten die Fehlerhinweise gemäß [MINFACTORY-REQ-074](../minfactory/03-specific-requirements.md#311-fehlerbehandlung-und-datenkonsistenz) und der Schutz vor Mehrfachausführung gemäß [MINFACTORY-REQ-078](../minfactory/03-specific-requirements.md#311-fehlerbehandlung-und-datenkonsistenz). Nach dem Auslösen einer Aktion bleibt der zugehörige Aktionsbutton bis zur Bestätigung oder Ablehnung deaktiviert. Abgelehnte Spieleraktionen verändern den gültigen Spielzustand nicht; mehrfach ausgelöste Aktionen dürfen höchstens einmal wirksam werden. Konkurrieren Aktion und Timeout, zählt die zuerst akzeptierte gültige Aktion; die andere darf keine zusätzliche Zustandsänderung auslösen.
- **MINPOKER-REQ-080:** Der Turnierstand wird vor der ersten Hand und nach jeder vollständig abgeschlossenen Hand dauerhaft gespeichert. Bei einem Server-Neustart bleibt dieser Stand erhalten; ausschließlich die laufende Hand einschließlich Karten, Einsätzen und zugehörigen Laufzeitzuständen geht verloren. Unterbrochene Turniere bleiben pausiert und müssen durch den Ersteller fortgesetzt werden. Beim Fortsetzen beginnt eine neue Hand; die verlorene Hand zählt nicht als abgeschlossen. Dauerhafte Verwaltungsänderungen einschließlich wartender Teilnahmen, Sitzreservierungen und Sperren bleiben wirksam. Die Ausfallzeit und die aktive Zeit der verworfenen Hand werden nicht zur aktiven Spielzeit gerechnet. Die bestätigte Turnierzeit der letzten Handgrenze bleibt erhalten.
- **MINPOKER-REQ-081:** Ist der dauerhaft gespeicherte Turnierstand nicht zuverlässig wiederherstellbar, erfolgt ein als fehlerbedingt gekennzeichneter Abbruch ohne Gewinner. Der Verlust einer laufenden Hand allein ist kein Abbruchgrund. Die Summary enthält ausschließlich zuverlässig wiederherstellbare Informationen; fehlende oder unzuverlässige Angaben werden als nicht verfügbar gekennzeichnet. Es dürfen keine Ergebnisse aus unvollständigen oder unzuverlässigen Daten erfunden werden.
- **MINPOKER-REQ-082:** Bei nicht existierenden oder gelöschten Partien erhält der Benutzer einen verständlichen Hinweis und die Möglichkeit zur Rückkehr in die minPoker-Übersicht.
- **MINPOKER-REQ-083:** Invarianten: keine unbeabsichtigte Erzeugung oder Vernichtung von Chips; keine doppelte Karte innerhalb einer Hand; keine mehrfach wirksame Aktion; keine unberechtigte private Kartensicht; keine Pokeraktion außerhalb des gültigen Zuges; derselbe gültige öffentliche Spielzustand für alle verbundenen Teilnehmer; keine Bevorteilung durch technische Störungen. Die absichtliche Entfernung des Reststacks beim Ausscheiden ist eine ausdrücklich geregelte Ausnahme.
