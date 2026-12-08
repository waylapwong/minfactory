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

Übergreifende Anforderungen: [minFactory](../minfactory/03-specific-requirements.md).

Dieses Kapitel beschreibt ausschließlich den abgestimmten fachlichen Soll-Zustand. Der Implementierungsstand ist separat in [Kapitel 4](04-verification.md) dokumentiert.

## 3.1 Allgemeines und Navigation

- Die Anwendung bietet ohne Registrierung oder Anmeldung die Modi Singleplayer und Multiplayer. Beide benötigen eine Serververbindung. Spiele und Teilnahmen sind accountunabhängig; die Accountlöschung allein verändert sie nicht.
- Die minRPS-Startseite dient ausschließlich der Spielmodusauswahl. Singleplayer öffnet direkt das Spiel gegen minRobo; Multiplayer öffnet die öffentliche Spielübersicht.
- Eine gesonderte Spielanleitung, ein Tutorial und zusätzliche Spielinformationen auf der Startseite sind nicht vorgesehen.
- Spiele bestehen aus beliebig vielen unabhängigen Runden ohne Zielpunktestand, feste Rundenzahl oder Gesamtsieger.
- Beim bewussten Verlassen einer Spielansicht ist unabhängig von Modus und Rolle eine Sicherheitsabfrage erforderlich. Dies gilt für interne Navigation sowie Browser-Zurück/-Vorwärts, Neuladen, Schließen von Tab/Fenster und Wechsel auf andere Websites, soweit vom Browser unterstützt und die Aktion die Spielansicht tatsächlich verlässt. Abbrechen verwirft die beabsichtigte Navigation. Unfreiwillige Verbindungsabbrüche benötigen keine Bestätigung.
- Die reguläre Verlassen-Aktion führt im Singleplayer zur minRPS-Startseite, im Multiplayer zur Spielübersicht, auch bei Einstieg über einen direkten Spiellink. Bei bestätigten Browser-Aktionen wird die jeweilige Browser-Aktion ausgeführt (z. B. Neuladen oder Schließen).
- Eine Sicherheitsabfrage pausiert den Multiplayer-Spielzustand nicht. Andere Teilnehmer können weiterhin zulässige Aktionen ausführen.

## 3.2 Gemeinsame Spielregeln und Rundenablauf

### 3.2.1 Spielregeln

| Geste  | Gewinnt gegen | Verliert gegen |
| ------ | ------------- | -------------- |
| Schere | Papier        | Stein          |
| Stein  | Schere        | Papier         |
| Papier | Stein         | Schere         |

Identische Gesten ergeben ein Unentschieden. Eine abgeschlossene Runde hat genau ein Ergebnis: Sieg einer Spielpartei oder Unentschieden.

### 3.2.2 Spielzug

1. Zu Beginn einer Runde ist keine Geste vorausgewählt.
2. Der Spieler wählt genau eine der drei Gesten. Ohne Auswahl ist die Bestätigung nicht möglich.
3. Vor der Bestätigung kann die Auswahl durch eine andere Geste ersetzt werden. Erneutes Auswählen derselben Geste ändert nichts; eine vollständige Abwahl ist nicht vorgesehen.
4. Eine separate Bestätigung gibt den Spielzug ab. Während der Verarbeitung sind Auswahl und erneute Bestätigung gesperrt. Ein angenommener Spielzug ist für diese Runde verbindlich.
5. Sind beide gültigen Spielzüge bestätigt, wird genau ein Rundenergebnis ermittelt. Beide Gesten und das Ergebnis werden sichtbar; gleichzeitig wird die Ergebnishistorie ergänzt.
6. Das Ergebnis wird regulär drei Sekunden angezeigt. Währenddessen sind keine weiteren Spielzüge zulässig. Anschließend beginnt automatisch eine neue Runde mit vollständig zurückgesetzten Gesten und Bestätigungszuständen. Das Freigeben eines Spielerplatzes im Multiplayer beendet die Anzeige gegebenenfalls vorzeitig.

Es gibt kein Zeitlimit für Gestenauswahl oder Bestätigung und keine automatische Niederlage aufgrund von Inaktivität. Mehrfachausführungen und verspätete Aktionen aus einer vergangenen Runde oder Begegnung dürfen keine zusätzlichen Ergebnisse oder Veränderungen einer neuen Runde bewirken.

### 3.2.3 Fehlgeschlagene Aktionen

Bei vorübergehend fehlgeschlagenen Spielaktionen bleibt der Nutzer im Spiel und erhält einen Fehlerhinweis. Eine weiterhin zulässige Aktion kann manuell wiederholt werden; automatische Wiederholungen sind nicht vorgesehen. Bereits angenommene Spielzüge dürfen nicht nochmals gewertet werden. Der aktuelle gültige Zustand ist vor einer Wiederholung maßgeblich.

Bei einem eindeutig nicht angenommenen Spielzug werden Auswahl und Bestätigung in derselben noch laufenden Runde wieder freigegeben; die gewählte Geste bleibt erhalten. Ein vorübergehender Fehler allein löscht keine Ergebnishistorie. Besondere Verbindungsfehler werden gemäß den jeweiligen Spielmodusregeln behandelt.

## 3.3 Singleplayer

- Der Aufruf beginnt unmittelbar eine neue Begegnung gegen minRobo, ohne Namenseingabe, Konfiguration oder separate Startbestätigung.
- minRobo wählt pro Runde unabhängig und gleichverteilt zufällig Schere, Stein oder Papier (je ein Drittel Wahrscheinlichkeit). Weder die aktuelle noch frühere Gestenauswahlen des menschlichen Spielers beeinflussen die Wahl. Es gibt keine Schwierigkeitsgrade.
- Die gemeinsame Spielzugbestätigung, Ergebnisanzeige und der automatische Rundenübergang gelten unverändert.
- Der eigene Spieler wird links, minRobo rechts dargestellt. Ergebnisse werden aus menschlicher Spielerperspektive als Sieg, Niederlage oder Unentschieden angezeigt.
- Bei jedem erneuten Aufruf oder Neuladen der Spielansicht beginnt eine neue Begegnung. Frühere Gesten und Ergebnisse werden nicht wiederhergestellt.
- Bei einer Verbindungsunterbrechung innerhalb der bestehenden Ansicht bleibt der Spieler dort und die bisherige Historie bleibt erhalten. Ohne Verbindung können keine Spielzüge bestätigt werden. Nach Wiederherstellung ist die Fortsetzung möglich.
- Ist nach einem Verbindungsfehler unklar, ob ein bestätigter Spielzug verarbeitet wurde, wird diese ungeklärte Runde verworfen. Der Nutzer erhält einen Hinweis. Bereits erhaltene Ergebnisse bleiben erhalten; ein unbekanntes Ergebnis wird nicht gewertet. Nach Wiederherstellung der Verbindung beginnt eine neue Runde ohne Vorauswahl. Verspätete Ergebnisse der verworfenen Runde werden ignoriert. Eindeutig nicht angenommene Spielzüge folgen der allgemeinen Fehlerregel.

## 3.4 Multiplayer-Spielverwaltung

### 3.4.1 Öffentlichkeit und Lebensdauer

- Alle Multiplayer-Spiele sind öffentlich, in der Spielübersicht auffindbar und für jeden Nutzer zugänglich. Private Spiele, Passwörter und automatische Spielvermittlung sind nicht vorgesehen.
- Jeder Nutzer darf ohne Konto ein Spiel erstellen. Es gibt keine fachliche Obergrenze für gleichzeitig existierende Spiele.
- Spiele besitzen eine unbegrenzte Lebensdauer. Es gibt keine automatische Löschung, Löschfrist, Inaktivitätsbereinigung oder Ablaufdaten.
- Spielname, Erstellungszeitpunkt und individuelle Spielidentität bleiben bis zur manuellen Löschung erhalten, auch bei einem Serverneustart. Teilnehmer, aktuelle Begegnung, Gesten und Historie werden bei einem Neustart zurückgesetzt.

### 3.4.2 Erstellung und Spielname

- Der Nutzer erstellt ein Spiel manuell mit einem Namen. Führende und nachfolgende Leerzeichen werden entfernt. Nach dieser Bereinigung muss der Name 2 bis 64 Zeichen lang und unabhängig von Groß- und Kleinschreibung innerhalb aller existierenden Spiele eindeutig sein.
- Buchstaben, Zahlen, Sonderzeichen, Emojis und innere Leerzeichen sind zulässig; reine Leerzeicheneingaben sind unzulässig.
- Bei gleichzeitig beantragten gleichnamigen Spielen darf höchstens eine Erstellung erfolgreich sein. Ungültige oder bereits vergebene Namen führen zu einem verständlichen Hinweis.
- Bei fehlgeschlagener Erstellung bleibt der eingegebene Name erhalten und kann korrigiert oder erneut bestätigt werden.
- Nach erfolgreicher Erstellung betritt der Ersteller das Spiel automatisch als Zuschauer. Er erhält keinen reservierten Platz und keine Sonderrechte. Scheitert der anschließende Beitritt technisch, bleibt das erstellte Spiel bestehen und es gilt die Fehlerregel zum Spielbeitritt.
- Der Spielname ist nach Erstellung unveränderlich.

### 3.4.3 Teilen und Identität

Jedes Spiel besitzt einen eigenen, nicht wiederverwendbaren Spiellink. Eine Teilen-Funktion ermöglicht dessen Kopieren und Weitergeben mit Rückmeldung über erfolgreiches Kopieren. Der Link führt direkt in das Spiel als Zuschauer und vermittelt keine zusätzlichen Berechtigungen. Nach Löschung bleibt der bisherige Link dauerhaft ungültig, auch wenn derselbe Spielname erneut vergeben wird.

### 3.4.4 Manuelle Löschung

- Jeder Nutzer darf ausschließlich ein vollständig leeres Spiel löschen (kein Spieler und kein Zuschauer). Die Löschaktion wird nur bei Spielen angezeigt, die nach dem zuletzt geladenen Zustand vollständig leer sind.
- Die Löschung erfordert eine Sicherheitsabfrage und ist unwiderruflich. Abbrechen lässt das Spiel unverändert.
- Auch zum Zeitpunkt der tatsächlichen Löschung muss das Spiel existieren und vollständig leer sein. Betreten und Löschen dürfen nicht zu einer Teilnahme an einem bereits gelöschten Spiel führen. Konkurrierende Änderungen mit fachlichem Konfliktpotenzial unterliegen der [Versionsprüfung der Plattform](../minfactory/03-specific-requirements.md#311-fehlerbehandlung-und-datenkonsistenz).
- Nach Löschung ist der Name wieder verfügbar; der alte Link bleibt ungültig.
- Nach eigener erfolgreicher Löschung wird nur der betroffene Eintrag aus der Spielübersicht entfernt.
- Ist das Spiel inzwischen belegt, wird die Löschung abgelehnt. Der Nutzer erhält einen Fehlerhinweis und der betroffene Eintrag wird anhand seines tatsächlichen Zustands aktualisiert.
- Wurde das Spiel bereits durch einen anderen Nutzer gelöscht, erscheint ein entsprechender Hinweis und der Eintrag wird entfernt, ohne eine eigene erfolgreiche Löschung vorzutäuschen.
- Andere Spieleinträge behalten bei diesen Aktionen ihren zuletzt geladenen Zustand. Suche, Filter und Sortierung werden weiterhin angewendet.

Während Erstellung oder Löschung läuft, ist die betroffene Aktion bis zur Rückmeldung gesperrt. Der Nutzer erhält eine sichtbare Verarbeitungsrückmeldung. Bei einem Fehler kann eine weiterhin zulässige Aktion erneut ausgeführt werden.

## 3.5 Öffentliche Multiplayer-Spielübersicht

### 3.5.1 Informationen und Sortierung

Jeder Eintrag zeigt Spielname, Spielerbelegung (0/2, 1/2, 2/2), Zuschaueranzahl sowie Erstellungsdatum und Uhrzeit. Spielernamen, Aktivitäts- oder Ablaufangaben werden nicht angezeigt.

Die primäre Sortierung ist 1/2, anschließend 0/2 und zuletzt 2/2 Spieler. Innerhalb gleicher Spielerbelegung stehen die neuesten Spiele zuerst. Zuschaueranzahl beeinflusst die Sortierung nicht.

### 3.5.2 Suche und Filter

Die Namenssuche unterstützt Teilübereinstimmungen unabhängig von Groß- und Kleinschreibung. Es kann gleichzeitig höchstens einer der folgenden Filter aktiv sein:

| Filter              | Bedingung                   |
| ------------------- | --------------------------- |
| Freie Spielerplätze | 0/2 oder 1/2 Spieler        |
| Vollständig belegt  | 2/2 Spieler                 |
| Vollständig leer    | 0/2 Spieler und 0 Zuschauer |

Ohne Filter werden alle Spiele berücksichtigt. Bei kombinierter Suche und Filter müssen beide Bedingungen erfüllt sein. Suche, Filter und Sortierung beziehen sich auf den zuletzt geladenen Stand einschließlich aktionsbezogener Änderungen.

Suchbegriff und Filter bleiben innerhalb des Multiplayer-Bereichs einschließlich Rückkehr aus einem Spiel und manueller Aktualisierung erhalten. Beim Verlassen des Multiplayer-Bereichs oder Neuladen der Anwendung werden sie zurückgesetzt. Eine dauerhafte Speicherung ist nicht vorgesehen.

### 3.5.3 Aktualisierung und Zustände

- Die vollständige Übersicht wird beim Öffnen und bei ausdrücklicher manueller Aktualisierung geladen. Es gibt keine periodische oder Echtzeit-Aktualisierung der Übersicht.
- Aktionsbezogene Änderungen gemäß 3.4 betreffen nur den jeweiligen Eintrag. Der tatsächlich aktuelle Spielzustand bestimmt stets die Zulässigkeit einer Aktion.
- Existieren keine Spiele, zeigt die Übersicht einen Leerzustand mit Möglichkeit zur Erstellung.
- Existieren Spiele, aber keine passenden Suchergebnisse, zeigt sie einen anderen Leerzustand mit Möglichkeit zum Zurücksetzen von Suche und Filter.
- Bei fehlgeschlagenem erstmaligem Laden oder fehlgeschlagener Aktualisierung erscheint gemäß [Plattformanforderungen zur Fehlerbehandlung](../minfactory/03-specific-requirements.md#311-fehlerbehandlung-und-datenkonsistenz) ein Fehlerzustand der gesamten Seite mit Wiederholungsmöglichkeit. Suche und Filter bleiben erhalten. Fehler dürfen nicht als Leerzustand dargestellt werden.

## 3.6 Multiplayer-Teilnahme und Rollen

### 3.6.1 Beitritt und Spielerplätze

- Jeder Teilnehmer betritt ein existierendes Spiel zunächst als Zuschauer, unabhängig vom Zugangsweg.
- Es gibt genau zwei gleichwertige Spielerplätze und fachlich unbegrenzt viele Zuschauer. Zuschauer dürfen das Geschehen verfolgen und freie Plätze einnehmen, aber keine Spielzüge abgeben.
- Ein Zuschauer wählt einen beliebigen freien Spielerplatz. Es ist keine Namenseingabe erforderlich. Die Spieler heißen ausschließlich Spieler 1 und Spieler 2.
- Ein Teilnehmer kann höchstens einen Spielerplatz belegen; Spieler werden nicht gleichzeitig als Zuschauer gezählt.
- Bei konkurrierender Platzwahl darf nur ein Teilnehmer den Platz erhalten. Der andere bleibt Zuschauer und erhält einen Hinweis.
- Ein Spieler kann jederzeit seinen Platz mit Sicherheitsabfrage freigeben und bleibt anschließend Zuschauer. Abbrechen verwirft die beabsichtigte Freigabe. Ein direkter Wechsel zwischen Spielerplätzen ist nicht vorgesehen; er erfolgt über die Zuschauerrolle.
- Jeder Browser-Tab nimmt unabhängig teil. Mehrfachteilnahme am selben oder an unterschiedlichen Spielen und Spielen gegen sich selbst sind zulässig. Eine tab- oder geräteübergreifende Identitätsprüfung ist nicht vorgesehen.
- Es gibt keine Ersteller-, Moderator- oder sonstige Sonderrolle. Teilnehmer dürfen andere Teilnehmer weder entfernen noch deren Plätze freigeben. Solange die Verbindung besteht, werden Spieler oder Zuschauer nicht wegen Inaktivität entfernt.

### 3.6.2 Spielzustände

| Zustand         | Voraussetzung                         | Zulässige spielbezogene Aktionen                                                                    |
| --------------- | ------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Wartezustand    | Weniger als zwei Spielerplätze belegt | Freie Plätze einnehmen oder eigenen Platz freigeben; keine Gestenauswahl oder Spielzugbestätigung   |
| Laufende Runde  | Beide Plätze belegt                   | Eigene Geste auswählen und einmal bestätigen, solange noch nicht bestätigt; eigenen Platz freigeben |
| Ergebnisanzeige | Beide gültigen Spielzüge bestätigt    | Ergebnis betrachten; eigenen Platz freigeben; keine neuen Spielzüge                                 |

Zuschauer können das Spiel in allen Zuständen betreten oder verlassen; alle Teilnehmer können es gemäß den Navigationsregeln verlassen. Vollständig leer ist eine Belegungseigenschaft des Wartezustands, kein zusätzlicher Rundenzustand.

Sobald der zweite Spielerplatz belegt wird, beginnt automatisch eine neue Begegnung und deren erste Runde. Der bisher wartende Spieler erhält eine temporäre Benachrichtigung ohne Bestätigungspflicht.

Während einer laufenden Runde bleiben die gewählten Gesten für Gegner und Zuschauer geheim. Für alle ist sichtbar, ob die jeweilige Spielpartei bereits bestätigt hat. Der eigene Spieler sieht seine eigene Auswahl. Die Geheimhaltung gilt unabhängig von der Darstellung und für alle Zustandsaktualisierungen einschließlich neuer Zuschauer. Erst bei Rundenauflösung werden beide Gesten und das Ergebnis offengelegt.

### 3.6.3 Ende einer Begegnung und Verbindungsabbruch

- Sobald ein Spielerplatz frei wird, endet die Begegnung. Beide Gesten und die gesamte Historie werden zurückgesetzt. Eine nicht abgeschlossene Runde wird ersatzlos abgebrochen, ohne Wertung oder nachträgliche Offenlegung verborgener Gesten. Eine laufende Ergebnisanzeige endet sofort.
- Das Spiel wechselt in den Wartezustand; alte Rundenübergänge dürfen eine neue Begegnung nicht beeinflussen.
- Der verbleibende Spieler erhält eine temporäre Benachrichtigung unabhängig davon, ob der Mitspieler freiwillig ausgeschieden ist oder die Verbindung verloren hat.
- Das Betreten oder Verlassen durch Zuschauer allein verändert weder Runde noch Historie.
- Bei erkanntem Verbindungsabbruch wird der betreffende Teilnehmer unmittelbar entfernt; ein Spielerplatz wird ohne Reservierung freigegeben. Der betroffene Nutzer gelangt automatisch mit Benachrichtigung zur Spielübersicht. Eine automatische Wiederverbindung findet nicht statt.
- Bei erneutem Betreten nimmt der Nutzer als Zuschauer teil. Frühere Plätze und Begegnungen werden nicht wiederhergestellt.
- Wird der Server neu gestartet, bleiben die Spiele bestehen; laufende Teilnahmen und Begegnungen enden.

### 3.6.4 Darstellung und Aktualisierung

Alle Teilnehmer erhalten innerhalb des Spiels automatisch in Echtzeit den für ihre Rolle zulässigen aktuellen Zustand: Spielerbelegung, Zuschaueranzahl, Spielbereitschaft, Bestätigungsstatus, aufgedeckte Gesten, Ergebnis, Historie und Rundenübergänge. Ein manueller Aktualisierungsschritt ist nicht erforderlich.

Zuschauer sehen Spieler 1 links und Spieler 2 rechts. Spieler sehen sich selbst links und ihren Gegner rechts, jeweils mit unveränderter nummerierter Spielerbezeichnung; der eigene Platz wird eindeutig gekennzeichnet (z. B. Spieler 2 (Du)). Spieler erhalten Ergebnisse aus eigener Perspektive, Zuschauer neutral nach Gewinnerplatz bzw. Unentschieden.

Die Zuschaueranzahl ist für alle sichtbar und wird in Echtzeit aktualisiert. Jeder Zuschauer zählt selbst mit; eine individuelle Zuschauerliste wird nicht angezeigt.

Neu beitretende Zuschauer erhalten unmittelbar den aktuellen Zustand einschließlich Historie. Während der Ergebnisanzeige sehen sie das Ergebnis für die verbleibende Anzeigedauer. Der Beitritt beeinflusst weder die Runde noch deren Zeitablauf.

### 3.6.5 Fehler beim Betreten

- Existiert das gewünschte Spiel nicht (auch bei veraltetem Übersichtsstand oder ehemaligem Link), erscheint eine separate Fehleransicht mit Hinweis und Rückkehrmöglichkeit zur Spielübersicht, ohne automatische Weiterleitung.
- Existiert das Spiel, scheitert der Beitritt aber technisch, erscheint eine separate Fehleransicht mit Wiederholungs- und Rückkehrmöglichkeit.
- Ein bereits erfolgreich beigetretener Teilnehmer wird bei Verbindungsabbruch dagegen automatisch zur Spielübersicht zurückgeführt.

## 3.7 Ergebnishistorie

- Beide Spielmodi zeigen bis zu zehn zuletzt abgeschlossene Rundenergebnisse. Die Aufnahme erfolgt unmittelbar bei Rundenauflösung, nicht erst beim nächsten Rundenbeginn. Abgebrochene und ungeklärte Runden werden nicht gewertet.
- Es wird nur das Rundenergebnis dargestellt, ohne Gesten, Zeitpunkte oder weitere Details. Ohne Ergebnisse erscheint ein entsprechender Hinweis.
- Die Reihenfolge ist chronologisch von links (ältestes) nach rechts (neuestes). Bei Überschreitung der Grenze wird der älteste Eintrag entfernt.
- Singleplayer und Multiplayer-Spieler sehen Sieg, Niederlage oder Unentschieden aus eigener Perspektive. Zuschauer sehen Sieg Spieler 1, Sieg Spieler 2 oder Unentschieden. Die zugrunde liegenden Ergebnisse sind für alle gleich.
- Im Singleplayer gehört die Historie zur aktuellen Ansicht; erneuter Aufruf oder Neuladen setzt sie zurück. Eine Verbindungsunterbrechung allein setzt sie nicht zurück.
- Im Multiplayer gehört die Historie zur aktuellen Begegnung. Die Freigabe eines der beiden Plätze oder ein Serverneustart setzt sie vollständig zurück. Zuschauerwechsel beeinflussen die Historie nicht.
- Es gibt keine separate Zurücksetzfunktion, keine zusätzlichen Statistiken, kumulierten Siege, Gewinnquoten, Ranglisten oder dauerhaft gespeicherten Begegnungsergebnisse.

## 3.8 Übergreifende Anforderungen

Fehlerhinweise, Sicherheitsabfragen, Ladezustände und Leerzustände sind entsprechend den gültigen minFactory- und minDesign-Vorgaben umzusetzen. Diese SRS definiert fachlich erforderliche Informationen und Aktionen, nicht konkrete Komponenten, Protokolle oder Layoutdetails jenseits der abgestimmten Spielerperspektive. Technische Kapazitäts- und Missbrauchsschutzmaßnahmen sind unabhängig von fachlich unbegrenzten Spielen und Zuschauern zu behandeln.
