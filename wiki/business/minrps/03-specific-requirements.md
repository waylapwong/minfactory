# 3. Spezifische Anforderungen

## Inhaltsverzeichnis

- [3.1 Allgemeines und Navigation](#31-allgemeines-und-navigation)
- [3.2 Gemeinsame Spielregeln und Rundenablauf](#32-gemeinsame-spielregeln-und-rundenablauf)
  - [3.2.1 Spielregeln](#321-spielregeln)
  - [3.2.2 Spielzug](#322-spielzug)
  - [3.2.3 Fehlgeschlagene Aktionen](#323-fehlgeschlagene-aktionen)
- [3.3 Singleplayer](#33-singleplayer)
- [3.4 Multiplayer-Spielverwaltung](#34-multiplayer-spielverwaltung)
  - [3.4.1 Öffentlichkeit und Lebensdauer](#341-öffentlichkeit-und-lebensdauer)
  - [3.4.2 Erstellung und Spielname](#342-erstellung-und-spielname)
  - [3.4.3 Teilen und Identität](#343-teilen-und-identität)
  - [3.4.4 Manuelle Löschung](#344-manuelle-löschung)
- [3.5 Öffentliche Multiplayer-Spielübersicht](#35-öffentliche-multiplayer-spielübersicht)
  - [3.5.1 Informationen und Sortierung](#351-informationen-und-sortierung)
  - [3.5.2 Suche und Filter](#352-suche-und-filter)
  - [3.5.3 Aktualisierung und Zustände](#353-aktualisierung-und-zustände)
- [3.6 Multiplayer-Teilnahme und Rollen](#36-multiplayer-teilnahme-und-rollen)
  - [3.6.1 Beitritt und Spielerplätze](#361-beitritt-und-spielerplätze)
  - [3.6.2 Spielzustände](#362-spielzustände)
  - [3.6.3 Ende einer Begegnung und Verbindungsabbruch](#363-ende-einer-begegnung-und-verbindungsabbruch)
  - [3.6.4 Darstellung und Aktualisierung](#364-darstellung-und-aktualisierung)
  - [3.6.5 Fehler beim Betreten](#365-fehler-beim-betreten)
- [3.7 Ergebnishistorie](#37-ergebnishistorie)
- [3.8 Übergreifende Anforderungen](#38-übergreifende-anforderungen)

> Abgestimmter fachlicher Soll-Zustand. Fachliche Prüffälle stehen in [Kapitel 4](04-verification.md). Übergreifende Anforderungen gelten gemäß [minFactory](../minfactory/03-specific-requirements.md).

## 3.1 Allgemeines und Navigation

- **MINRPS-REQ-001:** Die Anwendung muss die Modi Singleplayer und Multiplayer ohne Accountpflicht bereitstellen. Beide benötigen eine Serververbindung. Spiele und Teilnahmen sind accountunabhängig; die Accountlöschung allein verändert sie nicht.
- **MINRPS-REQ-002:** Die minRPS-Startseite dient ausschließlich der Spielmodusauswahl. Singleplayer öffnet direkt das Spiel gegen minRobo; Multiplayer öffnet die öffentliche Spielübersicht.
- **MINRPS-REQ-003:** Eine gesonderte Spielanleitung, ein Tutorial und zusätzliche Spielinformationen auf der Startseite sind nicht vorgesehen.
- **MINRPS-REQ-004:** Spiele bestehen aus beliebig vielen unabhängigen Runden ohne Zielpunktestand, feste Rundenzahl oder Gesamtsieger.
- **MINRPS-REQ-005:** Beim bewussten Verlassen einer Spielansicht ist unabhängig von Modus und Rolle eine Sicherheitsabfrage erforderlich. Dies gilt für interne Navigation sowie Browser-Zurück/-Vorwärts, Neuladen, Schließen von Tab/Fenster und Wechsel auf andere Websites, soweit vom Browser unterstützt und die Aktion die Spielansicht tatsächlich verlässt. Abbrechen verwirft die beabsichtigte Navigation. Unfreiwillige Verbindungsabbrüche benötigen keine Bestätigung.
- **MINRPS-REQ-006:** Die reguläre Verlassen-Aktion führt im Singleplayer zur minRPS-Startseite, im Multiplayer zur Spielübersicht, auch bei Einstieg über einen direkten Spiellink. Bei bestätigten Browser-Aktionen wird die jeweilige Browser-Aktion ausgeführt (z. B. Neuladen oder Schließen).
- **MINRPS-REQ-007:** Eine Sicherheitsabfrage darf den Multiplayer-Spielzustand nicht pausieren. Andere Teilnehmer können weiterhin zulässige Aktionen ausführen.

## 3.2 Gemeinsame Spielregeln und Rundenablauf

### 3.2.1 Spielregeln

- **MINRPS-REQ-008:** Die Regeln zur Ermittlung des Rundenergebnisses müssen der folgenden Tabelle entsprechen.

| Geste  | Gewinnt gegen | Verliert gegen |
| ------ | ------------- | -------------- |
| Schere | Papier        | Stein          |
| Stein  | Schere        | Papier         |
| Papier | Stein         | Schere         |

- **MINRPS-REQ-009:** Identische Gesten müssen zu einem Unentschieden führen. Eine abgeschlossene Runde hat genau ein Ergebnis: Sieg einer Spielpartei oder Unentschieden.

### 3.2.2 Spielzug

- **MINRPS-REQ-010:** Zu Beginn einer Runde ist keine Geste vorausgewählt.
- **MINRPS-REQ-011:** Der Spieler wählt genau eine der drei Gesten. Ohne Auswahl ist die Bestätigung nicht möglich.
- **MINRPS-REQ-012:** Vor der Bestätigung kann die Auswahl durch eine andere Geste ersetzt werden. Erneutes Auswählen derselben Geste ändert nichts; eine vollständige Abwahl ist nicht vorgesehen.
- **MINRPS-REQ-013:** Eine separate Bestätigung gibt den Spielzug ab. Während der Verarbeitung sind Auswahl und erneute Bestätigung gesperrt. Ein angenommener Spielzug ist für diese Runde verbindlich.
- **MINRPS-REQ-014:** Sind beide gültigen Spielzüge bestätigt, wird genau ein Rundenergebnis ermittelt. Beide Gesten und das Ergebnis werden sichtbar; gleichzeitig wird die Ergebnishistorie ergänzt.
- **MINRPS-REQ-015:** Das Ergebnis wird regulär drei Sekunden angezeigt. Währenddessen sind keine weiteren Spielzüge zulässig. Anschließend beginnt automatisch eine neue Runde mit vollständig zurückgesetzten Gesten und Bestätigungszuständen. Das Freigeben eines Spielerplatzes im Multiplayer beendet die Anzeige gegebenenfalls vorzeitig.

- **MINRPS-REQ-016:** Es gibt kein Zeitlimit für Gestenauswahl oder Bestätigung und keine automatische Niederlage aufgrund von Inaktivität. Mehrfachausführungen und verspätete Aktionen aus einer vergangenen Runde oder Begegnung dürfen keine zusätzlichen Ergebnisse oder Veränderungen einer neuen Runde bewirken.

### 3.2.3 Fehlgeschlagene Aktionen

- **MINRPS-REQ-017:** Bei vorübergehend fehlgeschlagenen Spielaktionen gelten [MINFACTORY-REQ-074](../minfactory/03-specific-requirements.md#311-fehlerbehandlung-und-datenkonsistenz) bis [MINFACTORY-REQ-076](../minfactory/03-specific-requirements.md#311-fehlerbehandlung-und-datenkonsistenz); der Nutzer bleibt im Spiel und darf nur eine weiterhin zulässige Aktion wiederholen. Bereits angenommene Spielzüge dürfen nicht nochmals gewertet werden. Der aktuelle gültige Zustand ist vor einer Wiederholung maßgeblich. Bei unklarem Ausgang einer Multiplayer-Aktion oder einem Versionskonflikt gilt zusätzlich [MINFACTORY-REQ-080](../minfactory/03-specific-requirements.md#311-fehlerbehandlung-und-datenkonsistenz); weitere mutierende Aktionen bleiben bis zur erfolgreichen, ausdrücklich ausgelösten Aktualisierung gesperrt. Reguläre Echtzeit-Updates bleiben sichtbar, ersetzen diese Klärung jedoch nicht. Verlassen bleibt möglich.

- **MINRPS-REQ-018:** Bei einem eindeutig nicht angenommenen Spielzug werden Auswahl und Bestätigung in derselben noch laufenden Runde wieder freigegeben; die gewählte Geste bleibt erhalten. Ein vorübergehender Fehler allein löscht keine Ergebnishistorie. Besondere Verbindungsfehler werden gemäß den jeweiligen Spielmodusregeln behandelt.

## 3.3 Singleplayer

- **MINRPS-REQ-019:** Beim Aufruf muss unmittelbar eine neue Begegnung gegen minRobo beginnen, ohne Namenseingabe, Konfiguration oder separate Startbestätigung.
- **MINRPS-REQ-020:** minRobo wählt pro Runde unabhängig und gleichverteilt zufällig Schere, Stein oder Papier (je ein Drittel Wahrscheinlichkeit). Weder die aktuelle noch frühere Gestenauswahlen des menschlichen Spielers beeinflussen die Wahl. Es gibt keine Schwierigkeitsgrade.
- **MINRPS-REQ-021:** Die gemeinsame Spielzugbestätigung, Ergebnisanzeige und der automatische Rundenübergang gelten unverändert.
- **MINRPS-REQ-022:** Der eigene Spieler wird links, minRobo rechts dargestellt. Ergebnisse werden aus menschlicher Spielerperspektive als Sieg, Niederlage oder Unentschieden angezeigt.
- **MINRPS-REQ-023:** Bei jedem erneuten Aufruf oder Neuladen der Spielansicht beginnt eine neue Begegnung. Frühere Gesten und Ergebnisse werden nicht wiederhergestellt.
- **MINRPS-REQ-024:** Bei einer Verbindungsunterbrechung innerhalb der bestehenden Ansicht bleibt der Spieler dort und die bisherige Historie bleibt erhalten. Ohne Verbindung können keine Spielzüge bestätigt werden. Nach Wiederherstellung ist die Fortsetzung möglich.
- **MINRPS-REQ-025:** Ist nach einem Verbindungsfehler unklar, ob ein bestätigter Spielzug verarbeitet wurde, wird diese ungeklärte Runde verworfen. Der Nutzer erhält einen Hinweis. Bereits erhaltene Ergebnisse bleiben erhalten; ein unbekanntes Ergebnis wird nicht gewertet. Nach Wiederherstellung der Verbindung beginnt eine neue Runde ohne Vorauswahl. Verspätete Ergebnisse der verworfenen Runde werden ignoriert. Eindeutig nicht angenommene Spielzüge folgen der allgemeinen Fehlerregel.

## 3.4 Multiplayer-Spielverwaltung

### 3.4.1 Öffentlichkeit und Lebensdauer

- **MINRPS-REQ-026:** Alle Multiplayer-Spiele sind öffentlich, in der Spielübersicht auffindbar und für jeden Nutzer zugänglich. Private Spiele, Passwörter und automatische Spielvermittlung sind nicht vorgesehen.
- **MINRPS-REQ-027:** Jeder Nutzer darf ohne Konto ein Spiel erstellen. Es gibt keine fachliche Obergrenze für gleichzeitig existierende Spiele.
- **MINRPS-REQ-028:** Spiele besitzen eine unbegrenzte Lebensdauer. Es gibt keine automatische Löschung, Löschfrist, Inaktivitätsbereinigung oder Ablaufdaten.
- **MINRPS-REQ-029:** Spielname, Erstellungszeitpunkt und individuelle Spielidentität bleiben bis zur manuellen Löschung erhalten, auch bei einem Serverneustart. Teilnehmer, aktuelle Begegnung, Gesten und Historie werden bei einem Neustart zurückgesetzt.

### 3.4.2 Erstellung und Spielname

- **MINRPS-REQ-030:** Der Nutzer erstellt ein Spiel manuell mit einem Namen. Führende und nachfolgende Leerzeichen werden entfernt. Nach dieser Bereinigung muss der Name 2 bis 64 Zeichen lang und unabhängig von Groß- und Kleinschreibung innerhalb aller existierenden Spiele eindeutig sein.
- **MINRPS-REQ-031:** Buchstaben, Zahlen, Sonderzeichen, Emojis und innere Leerzeichen sind zulässig; reine Leerzeicheneingaben sind unzulässig.
- **MINRPS-REQ-032:** Bei gleichzeitig beantragten gleichnamigen Spielen darf höchstens eine Erstellung erfolgreich sein. Ungültige oder bereits vergebene Namen führen zu einem verständlichen Hinweis.
- **MINRPS-REQ-033:** Bei fehlgeschlagener Erstellung bleibt der eingegebene Name erhalten und kann korrigiert oder erneut bestätigt werden.
- **MINRPS-REQ-034:** Nach erfolgreicher Erstellung betritt der Ersteller das Spiel automatisch als Zuschauer. Er erhält keinen reservierten Platz und keine Sonderrechte. Scheitert der anschließende Beitritt technisch, bleibt das erstellte Spiel bestehen und es gilt die Fehlerregel zum Spielbeitritt.
- **MINRPS-REQ-035:** Der Spielname ist nach Erstellung unveränderlich.

### 3.4.3 Teilen und Identität

- **MINRPS-REQ-036:** Jedes Spiel muss einen eigenen, nicht wiederverwendbaren Spiellink besitzen. Eine Teilen-Funktion ermöglicht dessen Kopieren und Weitergeben mit Rückmeldung über erfolgreiches Kopieren. Der Link führt direkt in das Spiel als Zuschauer und vermittelt keine zusätzlichen Berechtigungen. Nach Löschung bleibt der bisherige Link dauerhaft ungültig, auch wenn derselbe Spielname erneut vergeben wird.

### 3.4.4 Manuelle Löschung

- **MINRPS-REQ-037:** Jeder Nutzer darf ausschließlich ein vollständig leeres Spiel löschen (kein Spieler und kein Zuschauer). Die Löschaktion wird nur bei Spielen angezeigt, die nach dem zuletzt geladenen Zustand vollständig leer sind.
- **MINRPS-REQ-038:** Die Löschung erfordert eine Sicherheitsabfrage und ist unwiderruflich. Abbrechen lässt das Spiel unverändert.
- **MINRPS-REQ-039:** Auch zum Zeitpunkt der tatsächlichen Löschung muss das Spiel existieren und vollständig leer sein. Betreten und Löschen dürfen nicht zu einer Teilnahme an einem bereits gelöschten Spiel führen. Löschung und konkurrierende Änderungen des Multiplayer-Spielzustands (insbesondere Platzwahl, Platzfreigabe und Spielzug) unterliegen [MINFACTORY-REQ-079](../minfactory/03-specific-requirements.md#311-fehlerbehandlung-und-datenkonsistenz).
- **MINRPS-REQ-040:** Nach Löschung ist der Name wieder verfügbar; der alte Link bleibt ungültig.
- **MINRPS-REQ-041:** Nach eigener erfolgreicher Löschung wird nur der betroffene Eintrag aus der Spielübersicht entfernt.
- **MINRPS-REQ-042:** Ist das Spiel inzwischen belegt, wird die Löschung abgelehnt. Der Nutzer erhält einen Fehlerhinweis und der betroffene Eintrag wird anhand seines tatsächlichen Zustands aktualisiert.
- **MINRPS-REQ-043:** Wurde das Spiel bereits durch einen anderen Nutzer gelöscht, erscheint ein entsprechender Hinweis und der Eintrag wird entfernt, ohne eine eigene erfolgreiche Löschung vorzutäuschen.
- **MINRPS-REQ-044:** Andere Spieleinträge behalten bei diesen Aktionen ihren zuletzt geladenen Zustand. Suche, Filter und Sortierung werden weiterhin angewendet.

- **MINRPS-REQ-045:** Für Erstellung und Löschung gelten [MINFACTORY-REQ-076](../minfactory/03-specific-requirements.md#311-fehlerbehandlung-und-datenkonsistenz) und [MINFACTORY-REQ-078](../minfactory/03-specific-requirements.md#311-fehlerbehandlung-und-datenkonsistenz). Die betroffene Aktion bleibt bis zur Rückmeldung gesperrt; der Nutzer erhält eine sichtbare Verarbeitungsrückmeldung und darf bei einem Fehler nur eine weiterhin zulässige Aktion wiederholen.

## 3.5 Öffentliche Multiplayer-Spielübersicht

### 3.5.1 Informationen und Sortierung

- **MINRPS-REQ-046:** Jeder Eintrag zeigt Spielname, Spielerbelegung (0/2, 1/2, 2/2), Zuschaueranzahl sowie Erstellungsdatum und Uhrzeit. Spielernamen, Aktivitäts- oder Ablaufangaben werden nicht angezeigt.

- **MINRPS-REQ-047:** Die primäre Sortierung ist 1/2, anschließend 0/2 und zuletzt 2/2 Spieler. Innerhalb gleicher Spielerbelegung stehen die neuesten Spiele zuerst. Zuschaueranzahl beeinflusst die Sortierung nicht.

### 3.5.2 Suche und Filter

- **MINRPS-REQ-048:** Die Namenssuche muss Teilübereinstimmungen unabhängig von Groß- und Kleinschreibung unterstützen. Es kann gleichzeitig höchstens einer der folgenden Filter aktiv sein:

- **MINRPS-REQ-049:** Die Filterbedingungen müssen der folgenden Tabelle entsprechen.

| Filter              | Bedingung                   |
| ------------------- | --------------------------- |
| Freie Spielerplätze | 0/2 oder 1/2 Spieler        |
| Vollständig belegt  | 2/2 Spieler                 |
| Vollständig leer    | 0/2 Spieler und 0 Zuschauer |

- **MINRPS-REQ-050:** Ohne Filter werden alle Spiele berücksichtigt. Bei kombinierter Suche und Filter müssen beide Bedingungen erfüllt sein. Suche, Filter und Sortierung beziehen sich auf den zuletzt geladenen Stand einschließlich aktionsbezogener Änderungen.

- **MINRPS-REQ-051:** Suchbegriff und Filter bleiben innerhalb des Multiplayer-Bereichs einschließlich Rückkehr aus einem Spiel und manueller Aktualisierung erhalten. Beim Verlassen des Multiplayer-Bereichs oder Neuladen der Anwendung werden sie zurückgesetzt. Eine dauerhafte Speicherung ist nicht vorgesehen.

### 3.5.3 Aktualisierung und Zustände

- **MINRPS-REQ-052:** Die vollständige Übersicht wird beim Öffnen und bei ausdrücklicher manueller Aktualisierung geladen. Es gibt keine periodische oder Echtzeit-Aktualisierung der Übersicht.
- **MINRPS-REQ-053:** Aktionsbezogene Änderungen gemäß 3.4 betreffen nur den jeweiligen Eintrag. Der tatsächlich aktuelle Spielzustand bestimmt stets die Zulässigkeit einer Aktion.
- **MINRPS-REQ-054:** Existieren keine Spiele, zeigt die Übersicht einen Leerzustand mit Möglichkeit zur Erstellung.
- **MINRPS-REQ-055:** Existieren Spiele, aber keine passenden Suchergebnisse, zeigt sie einen anderen Leerzustand mit Möglichkeit zum Zurücksetzen von Suche und Filter.
- **MINRPS-REQ-056:** Bei fehlgeschlagenem erstmaligem Laden oder fehlgeschlagener Aktualisierung gelten [MINFACTORY-REQ-075](../minfactory/03-specific-requirements.md#311-fehlerbehandlung-und-datenkonsistenz), [MINFACTORY-REQ-076](../minfactory/03-specific-requirements.md#311-fehlerbehandlung-und-datenkonsistenz) und [MINFACTORY-REQ-077](../minfactory/03-specific-requirements.md#311-fehlerbehandlung-und-datenkonsistenz). Suche und Filter bleiben erhalten.

## 3.6 Multiplayer-Teilnahme und Rollen

### 3.6.1 Beitritt und Spielerplätze

- **MINRPS-REQ-057:** Jeder Teilnehmer muss ein existierendes Spiel zunächst als Zuschauer betreten, unabhängig vom Zugangsweg.
- **MINRPS-REQ-058:** Es gibt genau zwei gleichwertige Spielerplätze und fachlich unbegrenzt viele Zuschauer. Zuschauer dürfen das Geschehen verfolgen und freie Plätze einnehmen, aber keine Spielzüge abgeben.
- **MINRPS-REQ-059:** Ein Zuschauer wählt einen beliebigen freien Spielerplatz. Es ist keine Namenseingabe erforderlich. Die Spieler heißen ausschließlich Spieler 1 und Spieler 2.
- **MINRPS-REQ-060:** Ein Teilnehmer kann höchstens einen Spielerplatz belegen; Spieler werden nicht gleichzeitig als Zuschauer gezählt.
- **MINRPS-REQ-061:** Bei konkurrierender Platzwahl darf nur ein Teilnehmer den Platz erhalten. Der andere bleibt Zuschauer und erhält einen Hinweis. Auch konkurrierende Spielzugbestätigungen auf derselben veralteten Spielversion werden abgelehnt; nach ausdrücklicher Aktualisierung kann der noch zulässige Zug erneut bestätigt werden. Eine noch gültige lokale Gestenauswahl bleibt erhalten.
- **MINRPS-REQ-062:** Ein Spieler kann jederzeit seinen Platz mit Sicherheitsabfrage freigeben und bleibt anschließend Zuschauer. Abbrechen verwirft die beabsichtigte Freigabe. Ein direkter Wechsel zwischen Spielerplätzen ist nicht vorgesehen; er erfolgt über die Zuschauerrolle.
- **MINRPS-REQ-063:** Jeder Browser-Tab nimmt unabhängig teil. Mehrfachteilnahme am selben oder an unterschiedlichen Spielen und Spielen gegen sich selbst sind zulässig. Eine tab- oder geräteübergreifende Identitätsprüfung ist nicht vorgesehen.
- **MINRPS-REQ-064:** Es gibt keine Ersteller-, Moderator- oder sonstige Sonderrolle. Teilnehmer dürfen andere Teilnehmer weder entfernen noch deren Plätze freigeben. Solange die Verbindung besteht, werden Spieler oder Zuschauer nicht wegen Inaktivität entfernt.

### 3.6.2 Spielzustände

- **MINRPS-REQ-065:** Die folgenden Spielzustände und zulässigen Aktionen müssen gelten.

| Zustand         | Voraussetzung                         | Zulässige spielbezogene Aktionen                                                                    |
| --------------- | ------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Wartezustand    | Weniger als zwei Spielerplätze belegt | Freie Plätze einnehmen oder eigenen Platz freigeben; keine Gestenauswahl oder Spielzugbestätigung   |
| Laufende Runde  | Beide Plätze belegt                   | Eigene Geste auswählen und einmal bestätigen, solange noch nicht bestätigt; eigenen Platz freigeben |
| Ergebnisanzeige | Beide gültigen Spielzüge bestätigt    | Ergebnis betrachten; eigenen Platz freigeben; keine neuen Spielzüge                                 |

- **MINRPS-REQ-066:** Zuschauer können das Spiel in allen Zuständen betreten oder verlassen; alle Teilnehmer können es gemäß den Navigationsregeln verlassen. Vollständig leer ist eine Belegungseigenschaft des Wartezustands, kein zusätzlicher Rundenzustand.

- **MINRPS-REQ-067:** Sobald der zweite Spielerplatz belegt wird, beginnt automatisch eine neue Begegnung und deren erste Runde. Der bisher wartende Spieler erhält eine temporäre Benachrichtigung ohne Bestätigungspflicht.

- **MINRPS-REQ-068:** Während einer laufenden Runde bleiben die gewählten Gesten für Gegner und Zuschauer geheim. Für alle ist sichtbar, ob die jeweilige Spielpartei bereits bestätigt hat. Der eigene Spieler sieht seine eigene Auswahl. Die Geheimhaltung gilt unabhängig von der Darstellung und für alle Zustandsaktualisierungen einschließlich neuer Zuschauer. Erst bei Rundenauflösung werden beide Gesten und das Ergebnis offengelegt.

### 3.6.3 Ende einer Begegnung und Verbindungsabbruch

- **MINRPS-REQ-069:** Sobald ein Spielerplatz frei wird, endet die Begegnung. Beide Gesten und die gesamte Historie werden zurückgesetzt. Eine nicht abgeschlossene Runde wird ersatzlos abgebrochen, ohne Wertung oder nachträgliche Offenlegung verborgener Gesten. Eine laufende Ergebnisanzeige endet sofort.
- **MINRPS-REQ-070:** Das Spiel wechselt in den Wartezustand; alte Rundenübergänge dürfen eine neue Begegnung nicht beeinflussen.
- **MINRPS-REQ-071:** Der verbleibende Spieler erhält eine temporäre Benachrichtigung unabhängig davon, ob der Mitspieler freiwillig ausgeschieden ist oder die Verbindung verloren hat.
- **MINRPS-REQ-072:** Das Betreten oder Verlassen durch Zuschauer allein verändert weder Runde noch Historie.
- **MINRPS-REQ-073:** Bei erkanntem Verbindungsabbruch wird der betreffende Teilnehmer unmittelbar entfernt; ein Spielerplatz wird ohne Reservierung freigegeben. Der betroffene Nutzer gelangt automatisch mit Benachrichtigung zur Spielübersicht. Eine automatische Wiederverbindung findet nicht statt.
- **MINRPS-REQ-074:** Bei erneutem Betreten nimmt der Nutzer als Zuschauer teil. Frühere Plätze und Begegnungen werden nicht wiederhergestellt.
- **MINRPS-REQ-075:** Wird der Server neu gestartet, bleiben die Spiele bestehen; laufende Teilnahmen und Begegnungen enden.

### 3.6.4 Darstellung und Aktualisierung

- **MINRPS-REQ-076:** Alle Teilnehmer erhalten innerhalb des Spiels automatisch in Echtzeit den für ihre Rolle zulässigen aktuellen Zustand: Spielerbelegung, Zuschaueranzahl, Spielbereitschaft, Bestätigungsstatus, aufgedeckte Gesten, Ergebnis, Historie und Rundenübergänge. Im regulären Betrieb ist kein manueller Aktualisierungsschritt erforderlich; bei unklarem Aktionsausgang oder Versionskonflikt gilt MINRPS-REQ-017.

- **MINRPS-REQ-077:** Zuschauer sehen Spieler 1 links und Spieler 2 rechts. Spieler sehen sich selbst links und ihren Gegner rechts, jeweils mit unveränderter nummerierter Spielerbezeichnung; der eigene Platz wird eindeutig gekennzeichnet (z. B. Spieler 2 (Du)). Spieler erhalten Ergebnisse aus eigener Perspektive, Zuschauer neutral nach Gewinnerplatz bzw. Unentschieden.

- **MINRPS-REQ-078:** Die Zuschaueranzahl ist für alle sichtbar und wird in Echtzeit aktualisiert. Jeder Zuschauer zählt selbst mit; eine individuelle Zuschauerliste wird nicht angezeigt.

- **MINRPS-REQ-079:** Neu beitretende Zuschauer erhalten unmittelbar den aktuellen Zustand einschließlich Historie. Während der Ergebnisanzeige sehen sie das Ergebnis für die verbleibende Anzeigedauer. Der Beitritt beeinflusst weder die Runde noch deren Zeitablauf.

### 3.6.5 Fehler beim Betreten

- **MINRPS-REQ-080:** Existiert das gewünschte Spiel nicht (auch bei veraltetem Übersichtsstand oder ehemaligem Link), erscheint eine separate Fehleransicht mit Hinweis und Rückkehrmöglichkeit zur Spielübersicht, ohne automatische Weiterleitung.
- **MINRPS-REQ-081:** Existiert das Spiel, scheitert der Beitritt aber technisch, erscheint eine separate Fehleransicht mit Wiederholungs- und Rückkehrmöglichkeit.
- **MINRPS-REQ-082:** Ein bereits erfolgreich beigetretener Teilnehmer wird bei Verbindungsabbruch dagegen automatisch zur Spielübersicht zurückgeführt.

## 3.7 Ergebnishistorie

- **MINRPS-REQ-083:** Beide Spielmodi müssen bis zu zehn zuletzt abgeschlossene Rundenergebnisse anzeigen. Die Aufnahme erfolgt unmittelbar bei Rundenauflösung, nicht erst beim nächsten Rundenbeginn. Abgebrochene und ungeklärte Runden werden nicht gewertet.
- **MINRPS-REQ-084:** Es wird nur das Rundenergebnis dargestellt, ohne Gesten, Zeitpunkte oder weitere Details. Ohne Ergebnisse erscheint ein entsprechender Hinweis.
- **MINRPS-REQ-085:** Die Reihenfolge ist chronologisch von links (ältestes) nach rechts (neuestes). Bei Überschreitung der Grenze wird der älteste Eintrag entfernt.
- **MINRPS-REQ-086:** Singleplayer und Multiplayer-Spieler sehen Sieg, Niederlage oder Unentschieden aus eigener Perspektive. Zuschauer sehen Sieg Spieler 1, Sieg Spieler 2 oder Unentschieden. Die zugrunde liegenden Ergebnisse sind für alle gleich.
- **MINRPS-REQ-087:** Im Singleplayer gehört die Historie zur aktuellen Ansicht; erneuter Aufruf oder Neuladen setzt sie zurück. Eine Verbindungsunterbrechung allein setzt sie nicht zurück.
- **MINRPS-REQ-088:** Im Multiplayer gehört die Historie zur aktuellen Begegnung. Die Freigabe eines der beiden Plätze oder ein Serverneustart setzt sie vollständig zurück. Zuschauerwechsel beeinflussen die Historie nicht.
- **MINRPS-REQ-089:** Es gibt keine separate Zurücksetzfunktion, keine zusätzlichen Statistiken, kumulierten Siege, Gewinnquoten, Ranglisten oder dauerhaft gespeicherten Begegnungsergebnisse.

## 3.8 Übergreifende Anforderungen

- **MINRPS-REQ-090:** Für Fehlerhinweise, Sicherheitsabfragen, Ladezustände und Leerzustände gelten [MINFACTORY-REQ-072](../minfactory/03-specific-requirements.md#39-navigation-und-plattformstruktur), [MINFACTORY-REQ-074](../minfactory/03-specific-requirements.md#311-fehlerbehandlung-und-datenkonsistenz) bis [MINFACTORY-REQ-081](../minfactory/03-specific-requirements.md#311-fehlerbehandlung-und-datenkonsistenz) und die [minDesign-Vorgaben](../../design/README.md). Diese SRS definiert fachlich erforderliche Informationen und Aktionen, nicht konkrete Komponenten, Protokolle oder Layoutdetails jenseits der abgestimmten Spielerperspektive. Technische Kapazitäts- und Missbrauchsschutzmaßnahmen sind unabhängig von fachlich unbegrenzten Spielen und Zuschauern zu behandeln.
