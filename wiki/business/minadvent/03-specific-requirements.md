# 3. Spezifische Anforderungen

## Inhaltsverzeichnis

- [3.1 Kalender und Lebenszyklus](#31-kalender-und-lebenszyklus)
  - [3.1.1 Erstellen und Kalenderjahr](#311-erstellen-und-kalenderjahr)
  - [3.1.2 Veröffentlichung und Kalenderstatus](#312-veröffentlichung-und-kalenderstatus)
  - [3.1.3 Türchenzustände](#313-türchenzustände)
  - [3.1.4 Türchenreaktionen](#314-türchenreaktionen)
  - [3.1.5 Datumsregeln](#315-datumsregeln)
  - [3.1.6 Manueller Lebenszyklus](#316-manueller-lebenszyklus)
  - [3.1.7 Löschen](#317-löschen)
- [3.2 Inhalte, Bearbeitung und Validierung](#32-inhalte-bearbeitung-und-validierung)
  - [3.2.1 Bearbeitungsmodell](#321-bearbeitungsmodell)
  - [3.2.2 Türcheninhalt](#322-türcheninhalt)
  - [3.2.3 Pflichtfelder und Grenzen](#323-pflichtfelder-und-grenzen)
  - [3.2.4 Version und gleichzeitige Bearbeitung](#324-version-und-gleichzeitige-bearbeitung)
  - [3.2.5 Fachliche Fehler und Rückmeldungen](#325-fachliche-fehler-und-rückmeldungen)
- [3.3 Benutzerabläufe und Grenzfälle](#33-benutzerabläufe-und-grenzfälle)
  - [3.3.1 Ersteller: Kalender anlegen und gestalten](#331-ersteller-kalender-anlegen-und-gestalten)
  - [3.3.2 Empfänger: Countdown, Übersicht und Öffnung](#332-empfänger-countdown-übersicht-und-öffnung)
  - [3.3.3 Empfänger: Versionskonflikt und Netzwerkausfall](#333-empfänger-versionskonflikt-und-netzwerkausfall)
  - [3.3.4 Ersteller: Statuswechsel und Löschen](#334-ersteller-statuswechsel-und-löschen)
  - [3.3.5 Konflikt-, Berechtigungs- und Zeitgrenzen](#335-konflikt--berechtigungs--und-zeitgrenzen)
  - [3.3.6 V1.0.0-Abgrenzung](#336-v100-abgrenzung)

> Abgestimmter fachlicher Soll-Zustand v1.0.0. Fachliche Prüffälle stehen in [Kapitel 4](04-verification.md). Der Soll-Ist-Abgleich erfolgt separat. Übergreifende Anforderungen gelten gemäß [minFactory](../minfactory/03-specific-requirements.md).

## 3.1 Kalender und Lebenszyklus

### 3.1.1 Erstellen und Kalenderjahr

- **MINADVENT-REQ-001:** User und Admins dürfen als Ersteller gemäß [Plattformrollen](../minfactory/03-specific-requirements.md#32-rollen-und-zugriff) eigene Kalender verwalten. Der Ersteller legt über ein Formular einen Kalender mit Kalendertitel, Empfängername und Kalenderjahr an. Das Jahr ist ein Pflichtfeld, mit dem aktuellen Jahr vorbelegt und darf bewusst in der Vergangenheit oder Zukunft liegen. Nach dem Anlegen ist es unveränderlich: Eine falsche Jahreswahl erfordert das Löschen und Neuanlegen des Kalenders. Titel und Empfängername können während der bearbeitbaren Lebensphase separat geändert werden. Pro Ersteller sind beliebig viele Kalender erlaubt, jeweils mit genau 24 Türchen (1–24). Alle beginnen leer.

- **MINADVENT-REQ-002:** Alle Regeln für Dezember und Türchen beziehen sich auf das gewählte Kalenderjahr, nicht automatisch auf das laufende Jahr; die relevante Zeitzone ist `Europe/Berlin`.

### 3.1.2 Veröffentlichung und Kalenderstatus

- **MINADVENT-REQ-003:** Jeder Kalender muss genau einen persistenten Status gemäß folgender Tabelle besitzen.

| Status      | Bedeutung                                                                                         | Erlaubte Statuswechsel                                          |
| ----------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `DRAFT`     | Privat; kein aktiver Freigabelink                                                                 | Manuell veröffentlichen → `PUBLISHED`                           |
| `PUBLISHED` | Über den aktiven Link erreichbar; zeitlich freigegebene Türchen können erstmals geöffnet werden   | Manuell archivieren → `ARCHIVED`; Freigabe widerrufen → `DRAFT` |
| `ARCHIVED`  | Link bleibt gültig; bereits geöffnete Türchen bleiben lesbar, neue Türchenöffnungen sind gesperrt | Manuell wiederherstellen → `PUBLISHED`                          |

- **MINADVENT-REQ-004:** Die Oberfläche verwendet eine einheitliche Farbsemantik: `DRAFT` und `ARCHIVED` sind grau, `PUBLISHED` ist grün. In der Erstelleransicht sind leere Türchen gelb, befüllte blau und geöffnete grün; in der Empfängeransicht sind gesperrte Türchen gelb, freigegebene ungeöffnete blau und geöffnete grün. Leere und befüllte ungeöffnete Türchen bleiben für Empfänger visuell und über zugängliche Beschriftungen ununterscheidbar. Das heutige Türchen erhält nur einen blauen Rahmen, der seine Statusfläche nicht überschreibt. Kalender anlegen, veröffentlichen und wiederherstellen sind grüne Aktionen; Speichern, Türchen schließen und konfliktbedingtes Neuladen blau; Archivieren gelb; endgültiges Löschen und Freigabe widerrufen rot. Kopieren, Teilen, Zurück, Abbrechen und gewöhnliches Neuladen bleiben neutral. Informationen sind blau, Erfolge grün, Warnungen gelb/amber und Fehler rot. Countdown-Akzente bleiben dekorativ und vermitteln keinen fachlichen Zustand.

- **MINADVENT-REQ-005:** Neue Kalender müssen im Status `DRAFT` beginnen. Auch ein leerer Kalender darf manuell veröffentlicht werden. Der geheime Link entsteht bei der Veröffentlichung. Widerruf setzt den Status auf `DRAFT` und macht den bisherigen Link sofort ungültig; eine spätere Veröffentlichung erzeugt einen neuen Link. Linkerneuerung ersetzt den aktiven Link atomar.

- **MINADVENT-REQ-006:** Nur der Ersteller darf einen veröffentlichten Kalender jederzeit archivieren und einen archivierten Kalender jederzeit wiederherstellen. Archivieren und Wiederherstellen ändern weder den Link noch Inhalte oder Türchenzustände. Im Status `ARCHIVED` sind Änderungen an Inhalten, Stammdaten und Freigabe (einschließlich Widerruf und Linkrotation) gesperrt; erlaubt bleiben ausschließlich Wiederherstellen und Löschen. Ein archivierter Kalender ist für Empfänger weiterhin über seinen Link erreichbar, zeigt aber nur bereits geöffnete Inhalte.

- **MINADVENT-REQ-007:** Die optionale persönliche Widmung gehört zu den Kalender-Stammdaten. Der Ersteller kann sie in `DRAFT` und `PUBLISHED` hinzufügen, ändern oder entfernen; in `ARCHIVED` ist sie nicht bearbeitbar. Archivieren und Wiederherstellen erhalten die gespeicherte Widmung.

- **MINADVENT-REQ-008:** Jeder erfolgreiche manuelle Statuswechsel prüft die erwartete globale Kalender-Version atomar und erhöht sie genau einmal. Veraltete Versionen führen ohne Zustandsänderung zu `409 VERSION_CONFLICT`; unzulässige Übergänge werden serverseitig abgelehnt. Pro Kalender existiert höchstens ein aktiver Freigabelink. Gelöschte, widerrufene, ersetzte oder ungültige Links zeigen neutral: „Dieser Adventskalender ist nicht verfügbar.“

### 3.1.3 Türchenzustände

- **MINADVENT-REQ-009:** Türchen müssen den folgenden Zuständen und zulässigen Übergängen entsprechen.

| Zustand  | Bedeutung                                                    | Zulässiger nächster Zustand                                                                                                                                                  |
| -------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `EMPTY`  | Kein gültiger Türchentext                                    | Der Ersteller speichert nicht-leeren Text → `FILLED`, solange der Kalender nicht `ARCHIVED` ist.                                                                             |
| `FILLED` | Text vorhanden, noch nie seit dem letzten Schließen geöffnet | Empfänger öffnet ab dem jeweiligen Dezembertag → `OPENED`, wenn der Kalender `PUBLISHED` ist; Ersteller leert den Text → `EMPTY`, solange der Kalender nicht `ARCHIVED` ist. |
| `OPENED` | Durch Empfänger geöffnet                                     | Der Ersteller darf das Türchen in `PUBLISHED` wieder auf `FILLED` schließen.                                                                                                 |

- **MINADVENT-REQ-010:** `OPENED`-Türchen sind nicht editierbar. Schließen stellt `FILLED` wieder her und löscht Öffnungszeitpunkt und Reaktion; danach kann der Ersteller die Inhalte bearbeiten. Nur eine erstmalig erfolgreiche Öffnung über den Freigabelink setzt `OPENED` und speichert den Zeitpunkt. Erneutes Ansehen ändert ihn nicht. Schließen und erneutes Öffnen setzt einen neuen Zeitpunkt; Archivieren/Wiederherstellen und Freigabeänderungen erhalten ihn. Es wird nur der jeweils aktuelle Zeitpunkt gespeichert, keine Öffnungshistorie.

- **MINADVENT-REQ-011:** Der Öffnungszeitpunkt ist ausschließlich für den Ersteller in der Kalenderverwaltung sichtbar und wird minutengenau in `Europe/Berlin` dargestellt. Bereits geöffnete Bestands-Türchen ohne gespeicherten Zeitpunkt zeigen „Öffnungszeitpunkt unbekannt“; ungeöffnete Türchen zeigen keinen Zeitpunkt. Empfänger- und Shared-DTOs geben ihn nicht aus.

### 3.1.4 Türchenreaktionen

- **MINADVENT-REQ-012:** Für jedes geöffnete Türchen kann der Empfänger optional genau eine Reaktion aus ❤️ 😍 😂 🥹 😭 auswählen. Sie kann über den gültigen Freigabelink ohne Account gesetzt, geändert oder entfernt werden. Ungeöffnete Türchen können nicht bewertet werden. Die Reaktion ist für Empfänger und Ersteller sichtbar; bei `ARCHIVED` bleibt sie lesbar, ist aber unveränderbar.

- **MINADVENT-REQ-013:** Eine tatsächliche Reaktionsänderung erhöht die globale Kalender-Version einmal und wird atomar mit der Versions- und Statusprüfung gespeichert. Eine unveränderte Auswahl ist idempotent und ändert die Version nicht. Archivieren/Wiederherstellen sowie Freigabeänderungen erhalten Reaktionen. Beim Schließen eines einzelnen Türchens wird dessen Reaktion atomar gelöscht. Reaktionen besitzen weder Zeitpunkte noch Historie; es gibt keine Benachrichtigungen oder Kommentare.

### 3.1.5 Datumsregeln

- **MINADVENT-REQ-014:** Vor dem 1. Dezember, 00:00 Uhr des Kalenderjahres: Der Empfänger sieht nur Kalendertitel und Countdown; noch kein Raster.
- **MINADVENT-REQ-015:** Ab dem 1. Dezember, 00:00 Uhr: Das 24-Türchen-Raster bleibt dauerhaft sichtbar – auch am 25. Dezember und in späteren Jahren; ein Countdown kehrt nie zurück.
- **MINADVENT-REQ-016:** Türchen `N` ist ab N. Dezember, 00:00 Uhr des Kalenderjahres zeitlich freigegeben. Leere Türchen bleiben dennoch nicht zu öffnen.
- **MINADVENT-REQ-017:** Ein `FILLED`-Türchen kann auch nach Weihnachten oder Jahre später erstmals geöffnet werden, sofern der Kalender `PUBLISHED` ist.
- **MINADVENT-REQ-018:** `ARCHIVED` übersteuert die Datumsfreigabe: Empfänger können dann nur `OPENED`-Türchen erneut lesen; `FILLED`-Türchen bleiben ungeöffnet.
- **MINADVENT-REQ-019:** Der Ersteller kann Kalender unabhängig von Kalenderjahr, Datum und Türchenzuständen manuell archivieren und wiederherstellen; jede Änderung erhöht die globale Version atomar.

### 3.1.6 Manueller Lebenszyklus

- **MINADVENT-REQ-020:** Der Kalender darf seinen Status nicht automatisch wechseln. Kalenderjahr, aktuelles Datum und Türchenzustände beeinflussen ausschließlich die Freigabe für eine erste Türchenöffnung; sie lösen insbesondere keine automatische Archivierung am 25. Dezember aus. Kalender aus vergangenen Jahren können weiterhin veröffentlicht, archiviert und wiederhergestellt werden.

- **MINADVENT-REQ-021:** Im Status `ARCHIVED` bleiben Freigabelink und Türchenzustände unverändert. Empfänger dürfen nur den Inhalt bereits `OPENED`-Türchen erneut per GET lesen; Erstöffnungen von `FILLED`-Türchen sind gesperrt. Reaktionen bleiben sichtbar, können aber nicht gesetzt, geändert oder entfernt werden. Der Ersteller kann weder Inhalte noch Stammdaten ändern und weder Freigabe widerrufen noch erneuern. Erlaubt sind nur Wiederherstellen nach `PUBLISHED` und endgültiges Löschen. Nach dem Wiederherstellen gelten wieder die normalen Bearbeitungs- und Datumsregeln.

### 3.1.7 Löschen

- **MINADVENT-REQ-022:** Eigene Kalender können in jedem Status nach Sicherheitsabfrage vollständig und unwiderruflich gelöscht werden; aktive Freigabelinks funktionieren danach nicht mehr. Für die Accountlöschung gelten [MINFACTORY-REQ-056](../minfactory/03-specific-requirements.md#38-accountlöschung-und-datenlebenszyklus) und [MINFACTORY-REQ-057](../minfactory/03-specific-requirements.md#38-accountlöschung-und-datenlebenszyklus). Zu den eigenen Kalenderdaten zählen insbesondere Türchen, Inhalte, Öffnungszeitpunkte und Reaktionen. Accountunabhängige Empfängeraktionen an fremden Kalendern bleiben nach deren fachlichen Regeln erhalten. Gelöschte Kalender können nicht wiederhergestellt werden; das unterscheidet sich von der Wiederherstellung archivierter Kalender.

## 3.2 Inhalte, Bearbeitung und Validierung

### 3.2.1 Bearbeitungsmodell

- **MINADVENT-REQ-023:** Die Erstelleransicht enthält genau 24 nummerierte Türchen mit sichtbar unterschiedlichen Zuständen `EMPTY`, `FILLED`, `OPENED` sowie „X von 24 Türchen befüllt“. Der Ersteller bearbeitet nur eigene, noch nicht geöffnete Türchen, solange der Kalender nicht `ARCHIVED` ist. Ein geöffnetes Türchen kann im Status `PUBLISHED` vom Ersteller geschlossen und danach neu bearbeitet werden.

- **MINADVENT-REQ-024:** Manuelles Speichern: Der Ersteller speichert den Türchentext durch eine einzige ausdrückliche Aktion. Es gibt weder automatisches Speichern noch ein kalenderweites Sammelspeichern. Kalendertitel und Empfängername werden getrennt davon gespeichert. Beim Verlassen ungespeicherter Änderungen und bei Versionskonflikten gelten [MINFACTORY-REQ-072](../minfactory/03-specific-requirements.md#39-navigation-und-plattformstruktur) und [MINFACTORY-REQ-080](../minfactory/03-specific-requirements.md#311-fehlerbehandlung-und-datenkonsistenz). Verwerfen und Neuladen benötigen eine ausdrückliche Bestätigung; die Eingaben bleiben bis dahin lokal erhalten.

### 3.2.2 Türcheninhalt

- **MINADVENT-REQ-025:** Jedes Türchen muss genau ein mehrzeiliges Textfeld besitzen. Separate Inhaltstypen Link und Gutschein sowie das Hinzufügen, Entfernen und Sortieren einzelner Bausteine sind nicht vorgesehen. Links und Gutscheine werden als lesbarer Klartext eingetragen; es gibt keine separate Verlinkung oder digitale Gutscheineinlösung.

- **MINADVENT-REQ-026:** Zusätzlich kann der Ersteller eine optionale, mehrzeilige persönliche Widmung für den Empfänger speichern. Sie umfasst höchstens 512 Zeichen; Absätze und Leerzeilen bleiben erhalten. Reiner Whitespace gilt als leer. Die Widmung kann nach dem Erstellen des Kalenders in der Kalenderverwaltung hinzugefügt, geändert oder entfernt werden; das Erstellungsformular bleibt unverändert.

- **MINADVENT-REQ-027:** Der Text kann leer sein oder bis zu 512 Zeichen enthalten. Reiner Whitespace gilt als leer und setzt das Türchen auf `EMPTY`; nicht-leerer Text setzt es auf `FILLED`. Zeilenumbrüche und Leerzeilen bleiben erhalten. Inhalte werden in der Empfängeransicht sicher als Klartext und nicht als HTML dargestellt.

- **MINADVENT-REQ-028:** Bei der Datenmigration werden bisherige Blöcke in ihrer bestehenden Reihenfolge mit Absatztrennung zusammengeführt. Textformatierung wird in Klartext mit erhaltenen Zeilenumbrüchen überführt; Links enthalten Titel und URL, Gutscheine Titel und Beschreibung. Migrationsinhalte über 512 Zeichen bleiben vollständig erhalten und müssen vom Ersteller bei der nächsten Bearbeitung manuell gekürzt werden, bevor sie gespeichert werden können.

### 3.2.3 Pflichtfelder und Grenzen

- **MINADVENT-REQ-029:** Die folgenden Pflichtfelder und Längengrenzen müssen gelten.

| Inhalt        | Regel                                                                      |
| ------------- | -------------------------------------------------------------------------- |
| Kalendertitel | Erforderlich, höchstens **50 Zeichen**                                     |
| Empfängername | Erforderlich, höchstens **50 Zeichen**                                     |
| Kalenderjahr  | Erforderlich, vorbelegt mit aktuellem Jahr; nach Erstellung unveränderlich |
| Widmung       | Optional, höchstens **512 Zeichen**; reiner Whitespace gilt als leer       |
| Türchentext   | Leer oder höchstens **512 Zeichen**                                        |

- **MINADVENT-REQ-030:** Ein Inhalt, der nur aus Leerzeichen besteht, zählt als leer. Das Frontend und Backend prüfen die 512-Zeichen-Grenze für Widmung und Türchentext. Überlange migrierte Türchentexte bleiben vollständig lesbar und gespeichert; vor dem nächsten Speichern muss der Ersteller sie kürzen. Textinhalte werden als einfacher Text dargestellt und nicht als HTML interpretiert.

### 3.2.4 Version und gleichzeitige Bearbeitung

- **MINADVENT-REQ-031:** Jeder Kalender muss genau eine globale Version für Stammdaten, alle 24 Türchen und den Kalenderstatus besitzen. Es gibt weder Türchenversionen noch gesonderte Linkversionen. Eine tatsächliche erfolgreiche Änderung erhöht sie genau einmal: Türcheninhalte und -reaktionen, Widmung, Archivieren, Titel/Empfängername, erstmalige Öffnung, Veröffentlichen, Widerrufen, Erneuern des Links, manuelles Archivieren oder Wiederherstellen.

- **MINADVENT-REQ-032:** Jeder zustandsändernde Request muss die aktuelle erwartete globale Version mitgeben. Die Version wird strikt auch bei einem wiederholten `PUT` auf ein bereits `OPENED`-Türchen geprüft: veraltet → `409 VERSION_CONFLICT`, selbst wenn dieselbe Tür inzwischen geöffnet ist oder der Kalender inzwischen `ARCHIVED` ist. Bei passender Version bleibt der wiederholte Öffnungs-`PUT` idempotent: `firstOpened: false`, keine zusätzliche Animation und keine neue Version.

- **MINADVENT-REQ-033:** Ein echter Versionskonflikt hat Vorrang vor sonstigen fachlichen Regelverletzungen, auch wenn unterschiedliche Türchen betroffen sind. Der Verlierer konkurrierender Änderungen erhält `409` ohne Teiländerung. Speichern, Öffnen, Schließen, Widerruf, Linkerneuerung und Statuswechsel werden konsistent atomar geordnet; globale Version und Status werden innerhalb derselben synchronisierten Transaktion geprüft. Die Sperre eines archivierten Kalenders darf durch parallele Schreibvorgänge nicht umgangen werden.

- **MINADVENT-REQ-034:** Beim Ersteller führt `409 VERSION_CONFLICT` zu einer verständlichen Meldung; lokale Entwürfe werden zunächst bewahrt. Erst nach ausdrücklicher Bestätigung wird neu geladen beziehungsweise verworfen. Ist der Kalender mittlerweile `ARCHIVED`, sind direkte Inhalts-, Stammdaten- und Freigabeänderungen gesperrt; nur Wiederherstellen und Löschen bleiben möglich.

### 3.2.5 Fachliche Fehler und Rückmeldungen

- **MINADVENT-REQ-035:** Fehlerfälle müssen gemäß folgender Zuordnung behandelt werden.

| Fehlerart                                            | Status  | Beispielcode / Verhalten                                                                                                                 |
| ---------------------------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Veraltete globale Version                            | **409** | `VERSION_CONFLICT`, Vorrang bei `PUT`                                                                                                    |
| Fachliche Regelverletzung / Zustandskonflikt         | **409** | `CALENDAR_ARCHIVED`, `INVALID_STATUS_TRANSITION`, `DOOR_EMPTY`, `DOOR_NOT_YET_UNLOCKED`, `DOOR_NOT_OPENED`, Inhalts- und Feldvalidierung |
| Fehlende Aktionsberechtigung bei berechtigt bekanntem Kalender | **403** | Keine Berechtigung für die angeforderte Aktion |
| Formal fehlerhafter Request                          | **400** | Ungültige JSON-Struktur, Türchennummer außerhalb 1–24                                                                                    |
| Nicht verfügbarer Kalender, geschützte Kalenderexistenz oder ungültiger, ersetzter oder widerrufener Freigabelink | **404** | Einheitlich: „Dieser Adventskalender ist nicht verfügbar.“ |

- **MINADVENT-REQ-036:** Jeder Fehler besitzt einen stabilen maschinenlesbaren Code, anhand dessen das Frontend eine passende Meldung zeigt. Der Status `403` bezeichnet fehlende Aktionsberechtigung bei einer berechtigt bekannten Ressource. Wenn bereits die Existenz eines Kalenders geschützt ist, antwortet der Server unabhängig von seiner tatsächlichen Existenz neutral mit `404`; fachliche Regeln werden nicht durch Einführung von `422` behandelt. Ungültige Tokens liefern keine Informationen über Existenz oder Fortschritt des Kalenders.

- **MINADVENT-REQ-037:** Die URL-Länge darf fachlich und technisch höchstens 50 Zeichen betragen.

## 3.3 Benutzerabläufe und Grenzfälle

### 3.3.1 Ersteller: Kalender anlegen und gestalten

- **MINADVENT-REQ-038:** Der Ersteller mit mindestens der Plattformrolle User legt mit Titel, Empfängername und Kalenderjahr einen neuen Kalender an. Kalenderjahr ist mit dem aktuellen Jahr vorbelegt; vergangene/zukünftige Jahre sind zulässig.
- **MINADVENT-REQ-039:** Kalender erscheint in der Verwaltung mit 24 leeren Türchen; der Ersteller befüllt beliebige Türen unabhängig von deren Dezemberdatum und speichert jedes Türchen vollständig und separat.
- **MINADVENT-REQ-040:** Der Ersteller bearbeitet je Türchen genau ein mehrzeiliges Textfeld. Ein Türchen darf leer bleiben. Titel und Empfängername sind separat speicherbar; das Kalenderjahr bleibt unveränderlich.
- **MINADVENT-REQ-041:** Ersteller kann einen Kalender ausdrücklich veröffentlichen, widerrufen oder den Link erneuern. Ein `PUBLISHED`-Kalender kann jederzeit geschlossen und ein `ARCHIVED`-Kalender jederzeit wieder geöffnet werden; Statuswechsel ändern keine Inhalte, Türchenzustände oder den bestehenden Link.

- **MINADVENT-REQ-042:** Die Erstelleransicht zeigt das 24er-Raster, die Zustände, „X von 24 Türchen befüllt“, den Öffnungsstand und den Kalenderstatus. Es gibt keinen Vorschauzugriff auf die Empfängeransicht aus der Erstelleroberfläche. Wer die Empfängeransicht erproben möchte, verwendet einen gewöhnlichen Kalender und dessen freigegebenen Link.

### 3.3.2 Empfänger: Countdown, Übersicht und Öffnung

- **MINADVENT-REQ-043:** Nur über einen aktiven Freigabelink ist der Kalender zugänglich. Es ist keine Anmeldung erforderlich; jede Person mit dem Link hat dieselben Empfängerrechte.
- **MINADVENT-REQ-044:** Vor dem 1. Dezember des ausgewählten Jahres sieht der Empfänger eines `PUBLISHED`-Kalenders Kalendertitel und Countdown, kein Raster. `ARCHIVED` zeigt stattdessen immer die Türchenübersicht für bereits geöffnete Türchen.
- **MINADVENT-REQ-045:** Ab 1. Dezember des ausgewählten Jahres sieht der Empfänger Kalendertitel und alle 24 Türchen; ein Countdown erscheint nie wieder, auch bei Kalendern früherer Jahre.
- **MINADVENT-REQ-046:** Ein `FILLED`-Türchen wird am jeweiligen Dezembertag um 00:00 Uhr (`Europe/Berlin`) freigegeben. Der Empfänger klickt und löst die erste Öffnung aus. Der Server kontrolliert Status, Datum, gültigen Link und globale Version erneut, setzt `OPENED`, liefert Inhalte und `firstOpened: true`. Der Dialog zeigt eine kurze dezente Animation.
- **MINADVENT-REQ-047:** Bei `OPENED` wird der Inhalt über einen rein lesenden Abruf erneut angezeigt, ohne Animation und ohne Versionsänderung. Der Dialog kann geschlossen werden, hat aber keine Vor/Zurück-Türchen-Navigation.
- **MINADVENT-REQ-048:** `EMPTY` kann nicht geöffnet werden; zeitlich noch gesperrte Türchen bleiben bis zu ihrem Freigabetag deaktiviert. Geöffnete Türchen zeigen ein grünes Haken-Icon auf grüner Fläche, freigegebene ungeöffnete Türchen ein blaues Geschenk-Icon auf blauer Fläche und gesperrte Türchen ein gelbes Schloss-Icon auf gelber Fläche; eine gemeinsame Legende erklärt die Status-Icons. `EMPTY` und `FILLED` bleiben vor dem Öffnen visuell sowie über zugängliche Beschriftungen ununterscheidbar. Ein Klick auf ein freigegebenes leeres Türchen zeigt eine neutrale Rückmeldung, ohne den Zustand zu ändern oder den Befüllungsstatus zu nennen. Gesperrte Türchen sind optisch zurückgenommen und nicht bedienbar. Es gibt keinen Fortschrittszähler und keinen Fortschrittsbalken.

- **MINADVENT-REQ-049:** Während des 1.–24. Dezembers des ausgewählten Kalenderjahres wird bei `PUBLISHED` das heutige Türchen mit blauem Rahmen hervorgehoben; der aktuelle Tag steht dann auch unter dem Titel. Die heutige Hervorhebung überlagert die Statusfläche nicht. Sie ändert den Türchenstatus nicht und entfällt bei archivierten Kalendern sowie außerhalb des genannten Zeitraums.

- **MINADVENT-REQ-050:** Der Kalenderüberblick enthält nur Kalenderinformationen, globale Version und Türchenzustände, keine Inhaltsblöcke. Die interne Unterscheidung zwischen `EMPTY` und `FILLED` wird in der Empfängerübersicht nicht offengelegt. Ein lesender Detailabruf liefert Inhalt ausschließlich, wenn das Türchen bei der serverseitigen Prüfung aktuell `OPENED` ist. Wurde es zwischenzeitlich durch den Ersteller wieder geschlossen, darf der Abruf keinen Inhalt liefern und keinen Öffnungszustand ändern. Nach Aktualisierung kann der Empfänger es erneut öffnen; dies zählt wieder als Erstöffnung mit Animation.

### 3.3.3 Empfänger: Versionskonflikt und Netzwerkausfall

- **MINADVENT-REQ-051:** Das Frontend zeigt eine verständliche Meldung und aktualisiert den Überblick erst nach ausdrücklicher Bestätigung. Ist das angeklickte Türchen inzwischen `OPENED`, lädt das Frontend per `GET` seinen Inhalt und zeigt keine Animation. Steht es weiterhin auf `FILLED`, muss der Empfänger selbst erneut klicken; kein automatischer zweiter `PUT`, kein stilles Neuladen.

- **MINADVENT-REQ-052:** Bei verloren gegangener Antwort einer erfolgreichen Erstöffnung muss die Regel für wiederholte Öffnungsanfragen mit veralteter Version gelten; nach bestätigter Aktualisierung muss ein bereits geöffnetes Türchen ohne Animation rein lesend angezeigt werden. Nur die ursprünglich erfolgreiche Öffnung erhöht die Version.

- **MINADVENT-REQ-053:** Bei fehlender Internetverbindung sowie Lade- und Speicherfehlern gelten [MINFACTORY-REQ-074](../minfactory/03-specific-requirements.md#311-fehlerbehandlung-und-datenkonsistenz), [MINFACTORY-REQ-075](../minfactory/03-specific-requirements.md#311-fehlerbehandlung-und-datenkonsistenz), [MINFACTORY-REQ-076](../minfactory/03-specific-requirements.md#311-fehlerbehandlung-und-datenkonsistenz), [MINFACTORY-REQ-077](../minfactory/03-specific-requirements.md#311-fehlerbehandlung-und-datenkonsistenz) und [MINFACTORY-REQ-078](../minfactory/03-specific-requirements.md#311-fehlerbehandlung-und-datenkonsistenz). Lokale ungespeicherte Eingaben werden nicht ungefragt verworfen. In unklaren Öffnungssituationen wird zunächst der aktuelle Überblick abgefragt, statt blind denselben `PUT` zu wiederholen.

### 3.3.4 Ersteller: Statuswechsel und Löschen

- **MINADVENT-REQ-054:** Ein `PUBLISHED`-Kalender kann jederzeit archiviert werden, unabhängig von Jahr, Datum und Türchenzuständen. Der aktive Link bleibt unverändert.
- **MINADVENT-REQ-055:** `ARCHIVED` verhindert Stammdaten- und Inhaltsänderungen sowie jede Freigabeänderung. Wiederherstellen führt zurück nach `PUBLISHED`, ohne Link, Inhalte oder Türchenzustände anzutasten. Ein `OPENED`-Türchen kann erst nach dem Wiederherstellen geschlossen und bearbeitet werden.
- **MINADVENT-REQ-056:** Die Türchen-Erstöffnung bleibt für `PUBLISHED` kalenderabhängig vom Dezembertag. `ARCHIVED` sperrt jede Erstöffnung, auch wenn das Türchen nach Datum freigegeben wäre.
- **MINADVENT-REQ-057:** Löschen erfordert eine Sicherheitsbestätigung und entfernt alle zugehörigen Daten unwiderruflich. Für die Löschung eigener Kalender und Freigaben bei Accountlöschung gilt [MINFACTORY-REQ-056](../minfactory/03-specific-requirements.md#38-accountlöschung-und-datenlebenszyklus).

### 3.3.5 Konflikt-, Berechtigungs- und Zeitgrenzen

- **MINADVENT-REQ-058:** Die globale Versionsprüfung und die Statusübergänge werden bei schreibenden Requests innerhalb derselben atomaren und synchronisierten Datenbanktransaktion ermittelt. Das gilt auch für Reaktionsänderungen: nur `OPENED`-Türchen in `PUBLISHED` können geändert werden; `ARCHIVED` bleibt lesbar. Fachliche und Versionsfehler verwenden `409` mit unterscheidbaren maschinenlesbaren Fehlercodes. `403` bezeichnet fehlende Aktionsberechtigung bei berechtigt bekanntem Kalender, `400` strukturell ungültige Requests und `404` nicht verfügbare Kalender, geschützte Kalenderexistenz oder ungültige Freigabelinks. Implementierungsspezifische Schritte und Payloads werden in [#176](https://github.com/waylapwong/minfactory/issues/176) dokumentiert.

### 3.3.6 V1.0.0-Abgrenzung

- **MINADVENT-REQ-059:** Nicht vorgesehen sind Themes, individuelle Begrüßungen, Empfängeraccounts, Vorschau-/Testsondermodus, digitale Gutscheineinlösung, Kalenderduplizierung, Öffnungs- oder Reaktionshistorien, Benachrichtigungen, Kommentare, automatisches Speichern, Sammelspeichern oder automatisches Konflikt-Merging. Die fachliche Dokumentation beschreibt ausschließlich das geplante Produktverhalten; sie implementiert keine Funktionalität.
