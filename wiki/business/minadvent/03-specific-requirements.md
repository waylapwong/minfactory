# 3. Spezifische Anforderungen

## Inhaltsverzeichnis

- [3.1 minAdvent | Kalender und Lebenszyklus](#31-minadvent--kalender-und-lebenszyklus)
  - [3.1.1 Erstellen und Kalenderjahr](#311-erstellen-und-kalenderjahr)
    - [3.1.1.1 Veröffentlichung und Kalenderstatus](#3111-veröffentlichung-und-kalenderstatus)
    - [3.1.1.2 Türchenzustände](#3112-türchenzustände)
    - [3.1.1.3 Türchenreaktionen](#3113-türchenreaktionen)
    - [3.1.1.4 Datumsregeln](#3114-datumsregeln)
    - [3.1.1.5 Manueller Lebenszyklus](#3115-manueller-lebenszyklus)
    - [3.1.1.6 Löschen](#3116-löschen)
- [3.2 minAdvent | Inhalte, Bearbeitung und Validierung](#32-minadvent--inhalte-bearbeitung-und-validierung)
  - [3.2.1 Bearbeitungsmodell](#321-bearbeitungsmodell)
    - [3.2.1.1 Türcheninhalt](#3211-türcheninhalt)
    - [3.2.1.2 Pflichtfelder und Grenzen](#3212-pflichtfelder-und-grenzen)
    - [3.2.1.3 Version und gleichzeitige Bearbeitung](#3213-version-und-gleichzeitige-bearbeitung)
    - [3.2.1.4 Fachliche Fehler und Rückmeldungen](#3214-fachliche-fehler-und-rückmeldungen)
- [3.3 minAdvent | Benutzerabläufe und Grenzfälle](#33-minadvent--benutzerabläufe-und-grenzfälle)
  - [3.3.1 Ersteller: Kalender anlegen und gestalten](#331-ersteller-kalender-anlegen-und-gestalten)
    - [3.3.1.1 Empfänger: Countdown, Übersicht und Öffnung](#3311-empfänger-countdown-übersicht-und-öffnung)
    - [3.3.1.2 Empfänger: Versionskonflikt und Netzwerkausfall](#3312-empfänger-versionskonflikt-und-netzwerkausfall)
    - [3.3.1.3 Ersteller: Statuswechsel und Löschen](#3313-ersteller-statuswechsel-und-löschen)
    - [3.3.1.4 Konflikt-, Berechtigungs- und Zeitgrenzen](#3314-konflikt--berechtigungs--und-zeitgrenzen)
    - [3.3.1.5 V1.0.0-Abgrenzung](#3315-v100-abgrenzung)

Übergreifende Anforderungen: [minFactory](../minfactory/03-specific-requirements.md).

## 3.1 minAdvent | Kalender und Lebenszyklus

> **Geplanter Soll-Zustand v1.0.0.** [Zur Übersicht](README.md)

### 3.1.1 Erstellen und Kalenderjahr

User und Admins dürfen als Ersteller gemäß [Plattformrollen](../minfactory/03-specific-requirements.md#32-rollen-und-zugriff) eigene Kalender verwalten. Der Ersteller legt über ein Formular einen Kalender mit **Kalendertitel**, **Empfängername** und **Kalenderjahr** an. Das Jahr ist ein Pflichtfeld, mit dem aktuellen Jahr vorbelegt und darf bewusst in der Vergangenheit oder Zukunft liegen. Nach dem Anlegen ist es **unveränderlich**: Eine falsche Jahreswahl erfordert das Löschen und Neuanlegen des Kalenders. Titel und Empfängername können während der bearbeitbaren Lebensphase separat geändert werden. Pro Ersteller sind beliebig viele Kalender erlaubt, jeweils mit genau **24 Türchen (1–24)**. Alle beginnen leer.

Alle Regeln für Dezember und Türchen beziehen sich auf das **gewählte Kalenderjahr**, nicht automatisch auf das laufende Jahr; die relevante Zeitzone ist `Europe/Berlin`.

#### 3.1.1.1 Veröffentlichung und Kalenderstatus

Jeder Kalender hat genau einen persistenten Status:

| Status      | Bedeutung                                                                                         | Erlaubte Statuswechsel                                          |
| ----------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `DRAFT`     | Privat; kein aktiver Freigabelink                                                                 | Manuell veröffentlichen → `PUBLISHED`                           |
| `PUBLISHED` | Über den aktiven Link erreichbar; zeitlich freigegebene Türchen können erstmals geöffnet werden   | Manuell archivieren → `ARCHIVED`; Freigabe widerrufen → `DRAFT` |
| `ARCHIVED`  | Link bleibt gültig; bereits geöffnete Türchen bleiben lesbar, neue Türchenöffnungen sind gesperrt | Manuell wiederherstellen → `PUBLISHED`                          |

Die Oberfläche verwendet eine einheitliche Farbsemantik: `DRAFT` und `ARCHIVED` sind grau, `PUBLISHED` ist grün. In der Erstelleransicht sind leere Türchen gelb, befüllte blau und geöffnete grün; in der Empfängeransicht sind gesperrte Türchen gelb, freigegebene ungeöffnete blau und geöffnete grün. Leere und befüllte ungeöffnete Türchen bleiben für Empfänger visuell und über zugängliche Beschriftungen ununterscheidbar. Das heutige Türchen erhält nur einen blauen Rahmen, der seine Statusfläche nicht überschreibt. Kalender anlegen, veröffentlichen und wiederherstellen sind grüne Aktionen; Speichern, Türchen schließen und konfliktbedingtes Neuladen blau; Archivieren gelb; endgültiges Löschen und Freigabe widerrufen rot. Kopieren, Teilen, Zurück, Abbrechen und gewöhnliches Neuladen bleiben neutral. Informationen sind blau, Erfolge grün, Warnungen gelb/amber und Fehler rot. Countdown-Akzente bleiben dekorativ und vermitteln keinen fachlichen Zustand.

Neue Kalender beginnen als `DRAFT`. Auch ein leerer Kalender darf manuell veröffentlicht werden. Der geheime Link entsteht bei der Veröffentlichung. Widerruf setzt den Status auf `DRAFT` und macht den bisherigen Link sofort ungültig; eine spätere Veröffentlichung erzeugt einen neuen Link. Linkerneuerung ersetzt den aktiven Link atomar.

Nur der Ersteller darf einen veröffentlichten Kalender jederzeit archivieren und einen archivierten Kalender jederzeit wiederherstellen. Archivieren und Wiederherstellen ändern weder den Link noch Inhalte oder Türchenzustände. Im Status `ARCHIVED` sind Änderungen an Inhalten, Stammdaten und Freigabe (einschließlich Widerruf und Linkrotation) gesperrt; erlaubt bleiben ausschließlich Wiederherstellen und Löschen. Ein archivierter Kalender ist für Empfänger weiterhin über seinen Link erreichbar, zeigt aber nur bereits geöffnete Inhalte.

Die optionale persönliche Widmung gehört zu den Kalender-Stammdaten. Der Ersteller kann sie in `DRAFT` und `PUBLISHED` hinzufügen, ändern oder entfernen; in `ARCHIVED` ist sie nicht bearbeitbar. Archivieren und Wiederherstellen erhalten die gespeicherte Widmung.

Jeder erfolgreiche manuelle Statuswechsel prüft die erwartete globale Kalender-Version atomar und erhöht sie genau einmal. Veraltete Versionen führen ohne Zustandsänderung zu `409 VERSION_CONFLICT`; unzulässige Übergänge werden serverseitig abgelehnt. Pro Kalender existiert höchstens ein aktiver Freigabelink. Gelöschte, widerrufene, ersetzte oder ungültige Links zeigen neutral: „Dieser Adventskalender ist nicht verfügbar.“

#### 3.1.1.2 Türchenzustände

| Zustand  | Bedeutung                                                    | Zulässiger nächster Zustand                                                                                                                                                  |
| -------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `EMPTY`  | Kein gültiger Türchentext                                    | Der Ersteller speichert nicht-leeren Text → `FILLED`, solange der Kalender nicht `ARCHIVED` ist.                                                                             |
| `FILLED` | Text vorhanden, noch nie seit dem letzten Schließen geöffnet | Empfänger öffnet ab dem jeweiligen Dezembertag → `OPENED`, wenn der Kalender `PUBLISHED` ist; Ersteller leert den Text → `EMPTY`, solange der Kalender nicht `ARCHIVED` ist. |
| `OPENED` | Durch Empfänger geöffnet                                     | Der Ersteller darf das Türchen in `PUBLISHED` wieder auf `FILLED` schließen.                                                                                                 |

`OPENED`-Türchen sind nicht editierbar. Schließen stellt `FILLED` wieder her und löscht Öffnungszeitpunkt und Reaktion; danach kann der Ersteller die Inhalte bearbeiten. Nur eine erstmalig erfolgreiche Öffnung über den Freigabelink setzt `OPENED` und speichert den Zeitpunkt. Erneutes Ansehen ändert ihn nicht. Schließen und erneutes Öffnen setzt einen neuen Zeitpunkt; Archivieren/Wiederherstellen und Freigabeänderungen erhalten ihn. Es wird nur der jeweils aktuelle Zeitpunkt gespeichert, keine Öffnungshistorie.

Der Öffnungszeitpunkt ist ausschließlich für den Ersteller in der Kalenderverwaltung sichtbar und wird minutengenau in `Europe/Berlin` dargestellt. Bereits geöffnete Bestands-Türchen ohne gespeicherten Zeitpunkt zeigen „Öffnungszeitpunkt unbekannt“; ungeöffnete Türchen zeigen keinen Zeitpunkt. Empfänger- und Shared-DTOs geben ihn nicht aus.

#### 3.1.1.3 Türchenreaktionen

Für jedes geöffnete Türchen kann der Empfänger optional genau eine Reaktion aus **❤️ 😍 😂 🥹 😭** auswählen. Sie kann über den gültigen Freigabelink ohne Account gesetzt, geändert oder entfernt werden. Ungeöffnete Türchen können nicht bewertet werden. Die Reaktion ist für Empfänger und Ersteller sichtbar; bei `ARCHIVED` bleibt sie lesbar, ist aber unveränderbar.

Eine tatsächliche Reaktionsänderung erhöht die globale Kalender-Version einmal und wird atomar mit der Versions- und Statusprüfung gespeichert. Eine unveränderte Auswahl ist idempotent und ändert die Version nicht. Archivieren/Wiederherstellen sowie Freigabeänderungen erhalten Reaktionen. Beim Schließen eines einzelnen Türchens wird dessen Reaktion atomar gelöscht. Reaktionen besitzen weder Zeitpunkte noch Historie; es gibt keine Benachrichtigungen oder Kommentare.

#### 3.1.1.4 Datumsregeln

- **Vor dem 1. Dezember, 00:00 Uhr** des Kalenderjahres: Der Empfänger sieht **nur Kalendertitel und Countdown**; noch kein Raster.
- **Ab dem 1. Dezember, 00:00 Uhr**: Das 24-Türchen-Raster bleibt dauerhaft sichtbar – auch am 25. Dezember und in späteren Jahren; ein Countdown kehrt nie zurück.
- Türchen `N` ist ab **N. Dezember, 00:00 Uhr** des Kalenderjahres zeitlich freigegeben. Leere Türchen bleiben dennoch nicht zu öffnen.
- Ein `FILLED`-Türchen kann auch nach Weihnachten oder Jahre später erstmals geöffnet werden, sofern der Kalender `PUBLISHED` ist.
- `ARCHIVED` übersteuert die Datumsfreigabe: Empfänger können dann nur `OPENED`-Türchen erneut lesen; `FILLED`-Türchen bleiben ungeöffnet.
- Der Ersteller kann Kalender unabhängig von Kalenderjahr, Datum und Türchenzuständen manuell archivieren und wiederherstellen; jede Änderung erhöht die globale Version atomar.

#### 3.1.1.5 Manueller Lebenszyklus

Der Kalender wechselt niemals automatisch seinen Status. Kalenderjahr, aktuelles Datum und Türchenzustände beeinflussen ausschließlich die Freigabe für eine erste Türchenöffnung; sie lösen insbesondere keine automatische Archivierung am 25. Dezember aus. Kalender aus vergangenen Jahren können weiterhin veröffentlicht, archiviert und wiederhergestellt werden.

Im Status `ARCHIVED` bleiben Freigabelink und Türchenzustände unverändert. Empfänger dürfen nur den Inhalt bereits `OPENED`-Türchen erneut per GET lesen; Erstöffnungen von `FILLED`-Türchen sind gesperrt. Reaktionen bleiben sichtbar, können aber nicht gesetzt, geändert oder entfernt werden. Der Ersteller kann weder Inhalte noch Stammdaten ändern und weder Freigabe widerrufen noch erneuern. Erlaubt sind nur Wiederherstellen nach `PUBLISHED` und endgültiges Löschen. Nach dem Wiederherstellen gelten wieder die normalen Bearbeitungs- und Datumsregeln.

#### 3.1.1.6 Löschen

Eigene Kalender können in jedem Status nach Sicherheitsabfrage **vollständig und unwiderruflich** gelöscht werden; aktive Freigabelinks funktionieren danach nicht mehr. Bei [Accountlöschung](../minfactory/03-specific-requirements.md#38-accountlöschung-und-datenlebenszyklus) werden alle eigenen Kalender einschließlich Türchen, Inhalten, Öffnungszeitpunkten, Reaktionen und Freigabelinks entfernt. Accountunabhängige Empfängeraktionen an fremden Kalendern bleiben nach deren fachlichen Regeln erhalten. Gelöschte Kalender können nicht wiederhergestellt werden; das unterscheidet sich von der Wiederherstellung archivierter Kalender.

---

## 3.2 minAdvent | Inhalte, Bearbeitung und Validierung

> **Geplanter Soll-Zustand v1.0.0.** [Zur Übersicht](README.md)

### 3.2.1 Bearbeitungsmodell

Die Erstelleransicht enthält genau 24 nummerierte Türchen mit sichtbar unterschiedlichen Zuständen `EMPTY`, `FILLED`, `OPENED` sowie „X von 24 Türchen befüllt“. Der Ersteller bearbeitet nur eigene, **noch nicht geöffnete** Türchen, solange der Kalender nicht `ARCHIVED` ist. Ein geöffnetes Türchen kann im Status `PUBLISHED` vom Ersteller geschlossen und danach neu bearbeitet werden.

**Manuelles Speichern:** Der Ersteller speichert den Türchentext durch eine einzige ausdrückliche Aktion. Es gibt weder automatisches Speichern noch ein kalenderweites Sammelspeichern. Kalendertitel und Empfängername werden getrennt davon gespeichert. Werden ungespeicherte Änderungen verlassen, erscheint eine Warnung; insbesondere bei Versionskonflikten bleiben Eingaben zunächst lokal erhalten. Verwerfen und Neuladen benötigen eine ausdrückliche Bestätigung.

#### 3.2.1.1 Türcheninhalt

Jedes Türchen besitzt genau **ein mehrzeiliges Textfeld**. Die bisherigen Inhaltstypen Link und Gutschein sowie das Hinzufügen, Entfernen und Sortieren einzelner Bausteine entfallen. Links und Gutscheine werden als lesbarer Klartext eingetragen; es gibt keine separate Verlinkung oder digitale Gutscheineinlösung.

Zusätzlich kann der Ersteller eine optionale, mehrzeilige persönliche Widmung für den Empfänger speichern. Sie umfasst höchstens 512 Zeichen; Absätze und Leerzeilen bleiben erhalten. Reiner Whitespace gilt als leer. Die Widmung kann nach dem Erstellen des Kalenders in der Kalenderverwaltung hinzugefügt, geändert oder entfernt werden; das Erstellungsformular bleibt unverändert.

Der Text kann leer sein oder bis zu **512 Zeichen** enthalten. Reiner Whitespace gilt als leer und setzt das Türchen auf `EMPTY`; nicht-leerer Text setzt es auf `FILLED`. Zeilenumbrüche und Leerzeilen bleiben erhalten. Inhalte werden in der Empfängeransicht sicher als Klartext und nicht als HTML dargestellt.

Bei der Datenmigration werden bisherige Blöcke in ihrer bestehenden Reihenfolge mit Absatztrennung zusammengeführt. Textformatierung wird in Klartext mit erhaltenen Zeilenumbrüchen überführt; Links enthalten Titel und URL, Gutscheine Titel und Beschreibung. Migrationsinhalte über 512 Zeichen bleiben vollständig erhalten und müssen vom Ersteller bei der nächsten Bearbeitung manuell gekürzt werden, bevor sie gespeichert werden können.

#### 3.2.1.2 Pflichtfelder und Grenzen

| Inhalt        | Regel                                                                      |
| ------------- | -------------------------------------------------------------------------- |
| Kalendertitel | Erforderlich, höchstens **50 Zeichen**                                     |
| Empfängername | Erforderlich, höchstens **50 Zeichen**                                     |
| Kalenderjahr  | Erforderlich, vorbelegt mit aktuellem Jahr; nach Erstellung unveränderlich |
| Widmung       | Optional, höchstens **512 Zeichen**; reiner Whitespace gilt als leer       |
| Türchentext   | Leer oder höchstens **512 Zeichen**                                        |

Ein Inhalt, der nur aus Leerzeichen besteht, zählt als leer. Das Frontend und Backend prüfen die 512-Zeichen-Grenze für Widmung und Türchentext. Überlange migrierte Türchentexte bleiben vollständig les- und speicherbar, aber ein Ersteller muss sie vor dem nächsten Speichern kürzen. Textinhalte werden als einfacher Text dargestellt und nicht als HTML interpretiert.

#### 3.2.1.3 Version und gleichzeitige Bearbeitung

Jeder Kalender besitzt **genau eine globale Version** für Stammdaten, alle 24 Türchen und den Kalenderstatus. Es gibt weder Türchenversionen noch gesonderte Linkversionen. Eine tatsächliche erfolgreiche Änderung erhöht sie **genau einmal**: Türcheninhalte und -reaktionen, Widmung, Archivieren, Titel/Empfängername, erstmalige Öffnung, Veröffentlichen, Widerrufen, Erneuern des Links, manuelles Archivieren oder Wiederherstellen.

Jeder zustandsändernde Request muss die **aktuelle erwartete globale Version** mitgeben. Die Version wird strikt auch bei einem wiederholten `PUT` auf ein bereits `OPENED`-Türchen geprüft: **veraltet → `409 VERSION_CONFLICT`**, selbst wenn dieselbe Tür inzwischen geöffnet ist oder der Kalender inzwischen `ARCHIVED` ist. Bei passender Version bleibt der wiederholte Öffnungs-`PUT` idempotent: `firstOpened: false`, keine zusätzliche Animation und keine neue Version.

Ein echter Versionskonflikt hat Vorrang vor sonstigen fachlichen Regelverletzungen, auch wenn unterschiedliche Türchen betroffen sind. Der Verlierer konkurrierender Änderungen erhält `409` ohne Teiländerung. Speichern, Öffnen, Schließen, Widerruf, Linkerneuerung und Statuswechsel werden konsistent atomar geordnet; globale Version und Status werden **innerhalb derselben synchronisierten Transaktion** geprüft. Die Sperre eines archivierten Kalenders darf durch parallele Schreibvorgänge nicht umgangen werden.

Beim Ersteller führt `409 VERSION_CONFLICT` zu einer verständlichen Meldung; lokale Entwürfe werden zunächst bewahrt. Erst nach ausdrücklicher Bestätigung wird neu geladen beziehungsweise verworfen. Ist der Kalender mittlerweile `ARCHIVED`, sind direkte Inhalts-, Stammdaten- und Freigabeänderungen gesperrt; nur Wiederherstellen und Löschen bleiben möglich.

#### 3.2.1.4 Fachliche Fehler und Rückmeldungen

| Fehlerart                                            | Status  | Beispielcode / Verhalten                                                                                                                 |
| ---------------------------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Veraltete globale Version                            | **409** | `VERSION_CONFLICT`, Vorrang bei `PUT`                                                                                                    |
| Fachliche Regelverletzung / Zustandskonflikt         | **409** | `CALENDAR_ARCHIVED`, `INVALID_STATUS_TRANSITION`, `DOOR_EMPTY`, `DOOR_NOT_YET_UNLOCKED`, `DOOR_NOT_OPENED`, Inhalts- und Feldvalidierung |
| Unzureichende Berechtigung                           | **403** | Fremden Kalender bearbeiten                                                                                                              |
| Formal fehlerhafter Request                          | **400** | Ungültige JSON-Struktur, Türchennummer außerhalb 1–24                                                                                    |
| Ungültiger, ersetzter oder widerrufener Freigabelink | **404** | Einheitlich: „Dieser Adventskalender ist nicht verfügbar.“                                                                               |

Jeder Fehler besitzt einen **stabilen maschinenlesbaren Code**, anhand dessen das Frontend eine passende Meldung zeigt. Der Status `403` ist Berechtigungsproblemen vorbehalten; fachliche Regeln werden nicht durch Einführung von `422` behandelt. Ungültige Tokens liefern keine Informationen über Existenz oder Fortschritt des Kalenders.

Die maximale URL-Länge beträgt fachlich und technisch **50 Zeichen**.

---

## 3.3 minAdvent | Benutzerabläufe und Grenzfälle

> **Geplanter Soll-Zustand v1.0.0.** [Zur Übersicht](README.md)

### 3.3.1 Ersteller: Kalender anlegen und gestalten

1. Angemeldeter Ersteller legt mit Titel, Empfängername und Kalenderjahr einen neuen Kalender an. Kalenderjahr ist mit dem aktuellen Jahr vorbelegt; vergangene/zukünftige Jahre sind zulässig.
2. Kalender erscheint in der Verwaltung mit 24 leeren Türchen; der Ersteller befüllt beliebige Türen unabhängig von deren Dezemberdatum und speichert **jedes Türchen vollständig und separat**.
3. Der Ersteller verwendet bis zu zehn gemischte Inhaltsblöcke in 1-basierter Reihenfolge. Ein Türchen darf leer bleiben. Titel und Empfängername sind separat speicherbar; das Kalenderjahr bleibt unveränderlich.
4. Ersteller kann einen Kalender ausdrücklich veröffentlichen, widerrufen oder den Link erneuern. Ein `PUBLISHED`-Kalender kann jederzeit geschlossen und ein `ARCHIVED`-Kalender jederzeit wieder geöffnet werden; Statuswechsel ändern keine Inhalte, Türchenzustände oder den bestehenden Link.

Die Erstelleransicht zeigt das 24er-Raster, die Zustände, „X von 24 Türchen befüllt“, den Öffnungsstand und den Kalenderstatus. Es gibt **keinen Vorschauzugriff auf die Empfängeransicht aus der Erstelleroberfläche**. Wer die Empfängeransicht erproben möchte, verwendet einen gewöhnlichen Kalender und dessen freigegebenen Link.

#### 3.3.1.1 Empfänger: Countdown, Übersicht und Öffnung

1. Nur über einen **aktiven** Freigabelink ist der Kalender zugänglich. Es ist keine Anmeldung erforderlich; jede Person mit dem Link hat dieselben Empfängerrechte.
2. Vor dem 1. Dezember des ausgewählten Jahres sieht der Empfänger eines `PUBLISHED`-Kalenders **Kalendertitel und Countdown**, kein Raster. `ARCHIVED` zeigt stattdessen immer die Türchenübersicht für bereits geöffnete Türchen.
3. Ab 1. Dezember des ausgewählten Jahres sieht der Empfänger **Kalendertitel und alle 24 Türchen**; ein Countdown erscheint nie wieder, auch bei Kalendern früherer Jahre.
4. Ein `FILLED`-Türchen wird am jeweiligen Dezembertag um 00:00 Uhr (`Europe/Berlin`) freigegeben. Der Empfänger klickt und löst die **erste Öffnung** aus. Der Server kontrolliert Status, Datum, gültigen Link und globale Version erneut, setzt `OPENED`, liefert Inhalte und `firstOpened: true`. Der Dialog zeigt eine **kurze dezente Animation**.
5. Bei `OPENED` wird der Inhalt über einen **rein lesenden Abruf** erneut angezeigt, ohne Animation und ohne Versionsänderung. Der Dialog kann geschlossen werden, hat aber keine Vor/Zurück-Türchen-Navigation.
6. `EMPTY` kann nicht geöffnet werden; zeitlich noch gesperrte Türchen bleiben bis zu ihrem Freigabetag deaktiviert. Geöffnete Türchen zeigen ein grünes Haken-Icon auf grüner Fläche, freigegebene ungeöffnete Türchen ein blaues Geschenk-Icon auf blauer Fläche und gesperrte Türchen ein gelbes Schloss-Icon auf gelber Fläche; eine gemeinsame Legende erklärt die Status-Icons. `EMPTY` und `FILLED` bleiben vor dem Öffnen visuell sowie über zugängliche Beschriftungen ununterscheidbar. Ein Klick auf ein freigegebenes leeres Türchen zeigt eine neutrale Rückmeldung, ohne den Zustand zu ändern oder den Befüllungsstatus zu nennen. Gesperrte Türchen sind optisch zurückgenommen und nicht bedienbar. Es gibt **keinen Fortschrittszähler** und keinen Fortschrittsbalken.

Während des 1.–24. Dezembers des ausgewählten Kalenderjahres wird bei `PUBLISHED` das heutige Türchen mit blauem Rahmen hervorgehoben; der aktuelle Tag steht dann auch unter dem Titel. Die heutige Hervorhebung überlagert die Statusfläche nicht. Sie ändert den Türchenstatus nicht und entfällt bei archivierten Kalendern sowie außerhalb des genannten Zeitraums.

Der Kalenderüberblick enthält **nur Kalenderinformationen, globale Version und Türchenzustände**, keine Inhaltsblöcke. Die interne Unterscheidung zwischen `EMPTY` und `FILLED` wird in der Empfängerübersicht nicht offengelegt. Ein lesender Detailabruf liefert Inhalt ausschließlich, wenn das Türchen bei der serverseitigen Prüfung **aktuell `OPENED`** ist. Wurde es zwischenzeitlich durch den Ersteller wieder geschlossen, darf der Abruf **keinen** Inhalt liefern und **keinen** Öffnungszustand ändern. Nach Aktualisierung kann der Empfänger es erneut öffnen; dies zählt wieder als Erstöffnung mit Animation.

#### 3.3.1.2 Empfänger: Versionskonflikt und Netzwerkausfall

**Beispiel:** Empfänger hat Version 15 geladen; Ersteller ändert zwischenzeitlich ein anderes Türchen auf Version 16. Der Empfänger versucht einen Öffnungs-`PUT` mit Version 15: **`409 VERSION_CONFLICT`** ohne Öffnung, auch wenn Versionänderung eine andere Tür betraf.

Das Frontend zeigt eine verständliche Meldung und aktualisiert den Überblick **erst nach ausdrücklicher Bestätigung**. Ist das angeklickte Türchen inzwischen `OPENED`, lädt das Frontend **per `GET`** seinen Inhalt und zeigt **keine Animation**. Steht es weiterhin auf `FILLED`, muss der Empfänger selbst erneut klicken; **kein automatischer zweiter `PUT`**, kein stilles Neuladen.

**Verlorene erfolgreiche Antwort:** Wird eine Erstöffnung serverseitig gespeichert, aber die Antwort geht verloren, kann die Client-Version veraltet sein. Ein erneut mit der alten Version gesendeter `PUT` liefert trotzdem strikt `409 VERSION_CONFLICT`, auch wenn die Tür bereits geöffnet und der Kalender inzwischen `ARCHIVED` ist. Nach bestätigter Übersicht-Aktualisierung wird die bereits geöffnete Tür **per `GET` ohne Animation** angezeigt. Nur die ursprünglich serverseitig erfolgreiche Öffnung erhöht die Version.

**Keine Internetverbindung, Lade- und Speicherfehler:** Verständliche, situationsspezifische Meldungen und manuell auslösbare erneute Versuche; lokale ungespeicherte Eingaben werden nicht ungefragt verworfen. In unklaren Öffnungssituationen wird zunächst der aktuelle Überblick abgefragt, statt blind denselben `PUT` zu wiederholen.

#### 3.3.1.3 Ersteller: Statuswechsel und Löschen

- Ein `PUBLISHED`-Kalender kann jederzeit archiviert werden, unabhängig von Jahr, Datum und Türchenzuständen. Der aktive Link bleibt unverändert.
- `ARCHIVED` verhindert Stammdaten- und Inhaltsänderungen sowie jede Freigabeänderung. Wiederherstellen führt zurück nach `PUBLISHED`, ohne Link, Inhalte oder Türchenzustände anzutasten. Ein `OPENED`-Türchen kann erst nach dem Wiederherstellen geschlossen und bearbeitet werden.
- Die Türchen-Erstöffnung bleibt für `PUBLISHED` kalenderabhängig vom Dezembertag. `ARCHIVED` sperrt jede Erstöffnung, auch wenn das Türchen nach Datum freigegeben wäre.
- Löschen erfordert eine Sicherheitsbestätigung und entfernt alle zugehörigen Daten unwiderruflich. Nach Accountlöschung sind sämtliche Kalender und Freigaben weg.

#### 3.3.1.4 Konflikt-, Berechtigungs- und Zeitgrenzen

| Ausgangslage                                           | Aktion                                            | Erwartetes Ergebnis                                                                                                        |
| ------------------------------------------------------ | ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Version veraltet; Kalender inzwischen geschlossen      | Ersteller speichert                               | **409 VERSION_CONFLICT hat Vorrang**, Entwurf bleibt lokal, erst nach bestätigter Aktualisierung nur lesbar.               |
| Aktuelle Version; Kalender `ARCHIVED`                  | Ersteller ändert Inhalt, Stammdaten oder Freigabe | **409 CALENDAR_ARCHIVED**, keine Änderung; Wiederherstellen ist erforderlich.                                              |
| Aktuelle Version; leeres Türchen                       | Empfänger versucht Öffnen                         | **409 DOOR_EMPTY**, kein Inhalt, keine Zustandsänderung.                                                                   |
| Aktuelle Version; Türchendatum noch nicht erreicht     | Empfänger versucht Öffnen                         | **409 DOOR_NOT_YET_UNLOCKED**.                                                                                             |
| Beliebiges Datum; Status `PUBLISHED`                   | Ersteller schließt Kalender                       | Erlaubt bei passender Version; aktiver Link bleibt gleich.                                                                 |
| Beliebiges Datum; Status `ARCHIVED`                    | Empfänger öffnet `OPENED` erneut                  | Inhalt bleibt per GET lesbar; keine Zustands- oder Versionsänderung.                                                       |
| Beliebiges Datum; Status `ARCHIVED`                    | Empfänger versucht `FILLED` erstmals zu öffnen    | **409 CALENDAR_ARCHIVED**, keine Änderung.                                                                                 |
| Kalender vergangenes Jahr; Status `PUBLISHED`          | Ersteller oder Empfänger verwendet Kalender       | Kein automatischer Statuswechsel; Veröffentlichungs- und Türchenregeln bleiben manuell steuerbar.                          |
| Empfänger-Öffnung und Ersteller-Speichern gleichzeitig | Beide nutzen dieselbe alte Version                | Genau eine Änderung erfolgreich; andere erhält `409 VERSION_CONFLICT`, keine Teilmutation.                                 |
| Linkwiderruf und Empfänger-Öffnung gleichzeitig        | Gleichzeitige Requests                            | Erste erfolgreiche Änderung gewinnt: anderer Request 409 oder bei bereits invalidem Link neutrale Nicht-verfügbar-Meldung. |
| Andere Person verwaltet fremden Kalender               | Mutation                                          | **403 Forbidden**.                                                                                                         |
| Ungültiger/widerrufener Freigabelink                   | Lese- oder Öffnungszugriff                        | **404**, neutral „Dieser Adventskalender ist nicht verfügbar.“                                                             |
| Aktive Freigabe, Status `ARCHIVED`                     | Widerruf/Rotation/Neuveröffentlichung             | **409 CALENDAR_ARCHIVED**; erst wiederherstellen, dann Freigabe ändern.                                                    |

Die globale Versionsprüfung und die Statusübergänge werden bei schreibenden Requests **innerhalb derselben atomaren und synchronisierten Datenbanktransaktion** ermittelt. Das gilt auch für Reaktionsänderungen: nur `OPENED`-Türchen in `PUBLISHED` können geändert werden; `ARCHIVED` bleibt lesbar. Fachliche und Versionsfehler verwenden `409` mit unterscheidbaren **maschinenlesbaren Fehlercodes**. `403` bezeichnet Berechtigungsmängel, `400` strukturell ungültige Requests, `404` ungültige Freigabelinks. Implementierungsspezifische Schritte und Payloads werden in [#176](https://github.com/waylapwong/minfactory/issues/176) dokumentiert.

#### 3.3.1.5 V1.0.0-Abgrenzung

Nicht vorgesehen sind Themes, individuelle Begrüßungen, Empfängeraccounts, Vorschau-/Testsondermodus, digitale Gutscheineinlösung, Kalenderduplizierung, Öffnungs- oder Reaktionshistorien, Benachrichtigungen, Kommentare, automatisches Speichern, Sammelspeichern oder automatisches Konflikt-Merging. Die fachliche Dokumentation beschreibt ausschließlich das geplante Produktverhalten; sie implementiert keine Funktionalität.
