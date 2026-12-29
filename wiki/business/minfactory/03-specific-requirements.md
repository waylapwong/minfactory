# 3. Spezifische Anforderungen

## Inhaltsverzeichnis

- [3.1 Plattform und Funktionsumfang](#31-plattform-und-funktionsumfang)
- [3.2 Rollen und Zugriff](#32-rollen-und-zugriff)
- [3.3 minApp-Lebenszyklus und Versionierung](#33-minapp-lebenszyklus-und-versionierung)
- [3.4 Registrierung](#34-registrierung)
- [3.5 Anmeldung und Abmeldung](#35-anmeldung-und-abmeldung)
- [3.6 Benutzerprofil](#36-benutzerprofil)
- [3.7 Accountverwaltung](#37-accountverwaltung)
- [3.8 Accountlöschung und Datenlebenszyklus](#38-accountlöschung-und-datenlebenszyklus)
- [3.9 Navigation und Plattformstruktur](#39-navigation-und-plattformstruktur)
- [3.10 Datenschutz und Informationssicherheit](#310-datenschutz-und-informationssicherheit)
- [3.11 Fehlerbehandlung und Datenkonsistenz](#311-fehlerbehandlung-und-datenkonsistenz)
- [3.12 Qualitätsanforderungen](#312-qualitätsanforderungen)

> Abgestimmter fachlicher Soll-Zustand. Fachliche Prüffälle stehen in [Kapitel 4](04-verification.md).

## 3.1 Plattform und Funktionsumfang

- **MINFACTORY-REQ-001:** minFactory muss ausschließlich gemeinsame Plattformfunktionen bereitstellen. Jede minApp muss genau einer der Kategorien minGames oder minTools zugeordnet sein und unabhängig von anderen minApps nutzbar sein. Zusammenhängende fachliche Anwendungsfälle müssen innerhalb einer minApp abgebildet werden.
- **MINFACTORY-REQ-002:** Die Plattform muss kostenlos und werbefrei ohne Premiumfunktionen nutzbar sein. Sie muss zunächst Deutsch unterstützen; weitere Sprachen können bei Bedarf ergänzt werden.
- **MINFACTORY-REQ-003:** Die Plattform muss ohne verpflichtende Installation im Browser nutzbar sein. Eine allgemeine Offline-Funktion ist nicht vorgesehen; minApps können bei fachlichem Bedarf eigene Offline-Funktionen definieren.
- **MINFACTORY-REQ-004:** Neue minApps müssen den gemeinsamen Plattformanforderungen und verabschiedeten minDesign-Vorgaben entsprechen und eine eigene fachliche Spezifikation besitzen.
- **MINFACTORY-REQ-005:** Eine offene Entwicklerplattform, öffentlich angebotene API für Drittanwendungen, native Anwendungen und eigenständige externe Produktseiten sind nicht vorgesehen. Externe Dienste können bei dokumentierter fachlicher Notwendigkeit genutzt werden; Datenschutzanforderungen werden separat betrachtet.
- **MINFACTORY-REQ-006:** Plattformweite Nachrichten, Freundeslisten, Ranglisten, Auszeichnungen, Push-Benachrichtigungen, ein zentraler Benachrichtigungsbereich, allgemeine Datei- und Medienverwaltung sowie allgemeine KI-Funktionen sind nicht vorgesehen. Fachlich erforderliche Funktionen können minApp-spezifisch spezifiziert werden. Erforderliche Account-E-Mails bleiben zulässig.
- **MINFACTORY-REQ-007:** Weiterentwicklungen müssen einen allgemeinen Anwendernutzen besitzen und vor der Umsetzung fachlich spezifiziert werden. Individuelle Anpassungen für einzelne Nutzer, integriertes Support-Ticketsystem und öffentliche Roadmap sind nicht vorgesehen. Eine allgemeine Kontaktmöglichkeit muss verfügbar sein.

## 3.2 Rollen und Zugriff

- **MINFACTORY-REQ-008:** Die Plattform muss die Rollen Guest, User und Admin mit der in der Einleitung definierten Vererbung unterscheiden. Die Rolle Admin darf ausschließlich durch den Plattformbetreiber vergeben werden; öffentliche Selbstzuweisung und eine eigenständige Admin-Oberfläche sind nicht vorgesehen.
- **MINFACTORY-REQ-009:** Die Admin-Rolle allein darf keinen Zugriff auf private Ressourcen anderer Nutzer vermitteln. minApp-spezifische Rollen müssen unabhängig von Plattformrollen gemäß der jeweiligen Spezifikation gelten; mehrere minApp-Rollen können zulässig sein.
- **MINFACTORY-REQ-010:** Ein Zugriff muss sämtliche einschlägigen Voraussetzungen aus minApp-Lebenszyklus, Plattformrolle und Ressourcenberechtigung gleichzeitig erfüllen, unabhängig vom Zugangsweg. Geschützte Zugriffe und Aktionen müssen anhand aktuell gültiger Berechtigungen geprüft werden.
- **MINFACTORY-REQ-011:** Startseite, App-Katalog, Anmeldung, Registrierung, allgemeine Plattforminformationen und öffentliche Release Notes müssen ohne Anmeldung erreichbar sein, soweit die Lebenszyklusregeln der jeweiligen minApp dies zulassen.
- **MINFACTORY-REQ-012:** Jede minApp muss festlegen, welche Funktionen ohne Account, mit mindestens User-Rolle oder mit zusätzlichen Ressourcenberechtigungen nutzbar sind. Vollständig öffentliche und vollständig kontogebundene minApps sind zulässig. Kontogebundene minApp-Funktionen setzen mindestens User voraus, nicht lediglich eine Anmeldung.
- **MINFACTORY-REQ-013:** Für nicht angemeldete Guests muss bei erforderlicher Anmeldung ein verständlicher Hinweis mit Zugang zur Anmeldung angeboten werden. Für angemeldete Guests muss bei erforderlicher User-Rolle ein Hinweis auf die ausstehende Bestätigung mit Zugang zum Profil angeboten werden. Fehlende Berechtigungen angemeldeter Nutzer müssen zu einer Zugriffsverweigerung mit verständlichem Hinweis und sicherer Navigation führen.
- **MINFACTORY-REQ-014:** Gewöhnliche Ressourcenkennungen dürfen allein keinen Zugriff gewähren. Geheime Freigabelinks müssen auf die zugehörige Ressource und ausdrücklich erlaubte Aktionen begrenzt bleiben. Sie dürfen weder die Plattformrolle ändern noch allein durch eine Anmeldung zusätzliche Verwaltungsrechte vermitteln. Lebensdauer, Widerruf und Erneuerung bestimmt die minApp-Spezifikation.
- **MINFACTORY-REQ-015:** Nicht vorhandene oder nicht zugängliche private Ressourcen müssen neutral als nicht verfügbar dargestellt werden, wenn genauere Angaben geschützte Informationen offenlegen würden. Bei nicht zuverlässig feststellbaren oder entfallenen Berechtigungen müssen weitere geschützte Aktionen verweigert und Nutzer informiert werden; bei vorübergehenden Fehlern muss ein erneuter Versuch möglich sein.
- **MINFACTORY-REQ-016:** Ein Account ist für genau eine Person bestimmt. Gemeinsame Nutzung ist nicht vorgesehen. Es gibt keine dauerhafte plattformweite Guest-Identität außerhalb eines Accounts; minApp-spezifische Gastidentitäten bleiben möglich.

## 3.3 minApp-Lebenszyklus und Versionierung

- **MINFACTORY-REQ-017:** Jede minApp muss genau einen der folgenden Zustände besitzen. Sichtbarkeit und Zugriff müssen auf allen Zugangswegen entsprechend dem aktuellen Zustand gelten.

| Zustand        | Sichtbarkeit und Zugriff                                                                          |
| -------------- | ------------------------------------------------------------------------------------------------- |
| Geplant        | Nicht im Katalog, nicht aufrufbar.                                                                |
| In Arbeit      | Sichtbar mit `soon`-Kennzeichnung; nur Admins dürfen die minApp aufrufen, sofern sie nutzbar ist. |
| Veröffentlicht | Sichtbar und gemäß den fachlichen Zugriffsregeln nutzbar.                                         |

- **MINFACTORY-REQ-018:** Ausschließlich der Plattformbetreiber darf Zustandswechsel festlegen. Jeder benachbarte Übergang muss in beide Richtungen zulässig sein; ein Zustand darf nicht übersprungen werden. Es gibt keine weiteren Zustände für Einstellung, Archivierung oder Deaktivierung und keine öffentliche Beta-Phase.

```mermaid
stateDiagram-v2
    state "Geplant" as Planned
    state "In Arbeit" as InProgress
    state "Veröffentlicht" as Published
    Planned --> InProgress
    InProgress --> Planned
    InProgress --> Published
    Published --> InProgress
```

- **MINFACTORY-REQ-019:** Zustandswechsel müssen bestehende Daten, Freigabelinks und Veröffentlichungshistorie erhalten. Links und Release Notes müssen den aktuellen Zugriffsregeln unterliegen und bei erneuter Veröffentlichung wieder regulär erreichbar sein, soweit ihre sonstigen Gültigkeitsbedingungen erfüllt sind.
- **MINFACTORY-REQ-020:** Weiterentwicklung einer veröffentlichten minApp muss ohne zwingenden Zustandswechsel möglich sein. Vor einer Veröffentlichung müssen Lieferumfang, relevante Akzeptanzkriterien, Qualitätsprüfungen und Dokumentation abgestimmt sein.
- **MINFACTORY-REQ-021:** Plattform und minApps müssen unabhängig versioniert werden. Die tatsächlich verwendete Version muss im jeweiligen Anwendungskontext dauerhaft erreichbar sein, auch für Admins bei minApps in Arbeit.
- **MINFACTORY-REQ-022:** Alle veröffentlichten Versionen müssen kurze, anwenderorientierte Release Notes besitzen, innerhalb der jeweiligen minApp beziehungsweise separat für minFactory. Interne Entwicklungsversionen benötigen keine öffentlichen Release Notes.

## 3.4 Registrierung

- **MINFACTORY-REQ-023:** Jeder Nutzer muss unter Berücksichtigung geltender rechtlicher Anforderungen einen Account mit E-Mail-Adresse, Passwort und Passwortbestätigung erstellen können. Weitere Registrierungsdaten oder externe Anmeldeanbieter sind nicht vorgesehen.
- **MINFACTORY-REQ-024:** E-Mail-Adressen müssen unabhängig von Groß- und Kleinschreibung eindeutig sein. Mehrere unabhängige Accounts mit unterschiedlichen Adressen sind zulässig; eine personenbezogene Mehrfachregistrierungsprüfung ist nicht vorgesehen. Bei bereits verwendeter Adresse muss ein ausdrücklicher Hinweis erscheinen.
- **MINFACTORY-REQ-025:** Passwörter müssen 8–128 Zeichen enthalten, ohne vorgeschriebene Kombination bestimmter Zeichentypen. Passwortbestätigung muss übereinstimmen; Einfügen und Passwortmanager müssen möglich sein. Passwortvergleich muss Groß- und Kleinschreibung unterscheiden.
- **MINFACTORY-REQ-026:** Erforderliche rechtliche Informationen müssen bereitgestellt werden. Eine ausdrückliche Bestätigung ist nicht vorgesehen, soweit rechtlich zulässig.
- **MINFACTORY-REQ-027:** Ein neu erstellter Account muss zunächst die Rolle Guest erhalten. Die Plattform muss eine Bestätigungs-E-Mail versenden, den Accountinhaber automatisch anmelden und das eingeschränkte Profil öffnen. Bei Versandfehler muss der Account bestehen bleiben, der Guest angemeldet werden und einen erneuten Versand anfordern können.
- **MINFACTORY-REQ-028:** Der Bestätigungslink muss 24 Stunden gültig sein. Ein angemeldeter Guest muss im Profil frühestens nach 60 Sekunden eine neue Bestätigungs-E-Mail anfordern können; zusätzlicher angemessener Missbrauchsschutz ist erforderlich.
- **MINFACTORY-REQ-029:** Ein angemeldeter Guest muss alle öffentlichen Funktionen, eingeschränkte Accountverwaltung, erneute Anmeldung, Abmeldung und Accountlöschung nutzen können. Dauerhaft unbestätigte Accounts dürfen nicht allein deshalb automatisch gelöscht werden.
- **MINFACTORY-REQ-030:** Erfolgreiche E-Mail-Bestätigung muss den Account zur Rolle User überführen. Eine Bestätigung auf einem anderen Gerät muss möglich sein, darf dort ohne bestehende gültige Sitzung jedoch keine automatische Anmeldung bewirken. Sobald die Bestätigung erkannt wurde, müssen User-Berechtigungen ohne erneute Anmeldung wirksam werden. Die aktuelle Seite bleibt erhalten und eine Erfolgsrückmeldung muss möglich sein; die Profilanzeige wird erst beim erneuten Öffnen aktualisiert.
- **MINFACTORY-REQ-031:** Ungültige oder abgelaufene Bestätigungslinks müssen verständlich erklärt werden. Angemeldete Guests müssen neuen Versand anfordern können; nicht angemeldete Personen müssen sich dafür anmelden.
- **MINFACTORY-REQ-032:** Registrierung muss gegen automatisierten Missbrauch geschützt sein. Ungültige Eingaben müssen nach Feldinteraktion oder Absenden korrigierbar angezeigt werden. Während der Verarbeitung muss mehrfaches Absenden verhindert werden. Fehlgeschlagene oder teilweise erfolgreiche Registrierung muss sicher wiederholbar sein, ohne doppelte Accounts zu erzeugen.

```mermaid
flowchart TD
    A[Registrierung] --> B[Account mit Rolle Guest]
    B --> C[Bestätigungs-E-Mail versenden]
    C --> D[Automatisch anmelden]
    D --> E[Eingeschränktes Profil]
    E --> F[Öffentliche Funktionen nutzen]
    E --> G[Erneuten Versand anfordern]
    E --> H[E-Mail bestätigen]
    F --> H
    G --> H
    H --> I[Rolle User]
    I --> J[Aktuelle Seite und Erfolgshinweis]
```

## 3.5 Anmeldung und Abmeldung

- **MINFACTORY-REQ-033:** Die Anmeldung muss ausschließlich per E-Mail-Adresse und Passwort möglich sein. Bei ungültigen Zugangsdaten muss ein einheitlicher Hinweis erscheinen, ohne zwischen unbekannter Adresse und falschem Passwort zu unterscheiden. Erneute Versuche müssen angemessen gegen Missbrauch begrenzt werden.
- **MINFACTORY-REQ-034:** Reguläre Anmeldung muss zum eigenen Profil führen. Nach Anmeldung aufgrund eines geschützten Aufrufs muss die ursprünglich beabsichtigte zulässige Seite geöffnet werden, ohne die ursprüngliche fachliche Aktion automatisch auszuführen. Ist der Zugriff weiterhin nicht erlaubt, müssen Hinweis und sichere Navigation angeboten werden.
- **MINFACTORY-REQ-035:** Eine gültige Sitzung muss beim Neuladen und nach Schließen des Browsers erhalten bleiben. Eine feste fachliche Sitzungsdauer oder zusätzliche Inaktivitätsgrenze ist nicht vorgesehen; gültige Sitzungen dürfen sicher erneuert werden. Ungültige Sitzungen dürfen nicht weiter für geschützte Aktionen verwendet werden.
- **MINFACTORY-REQ-036:** Eine zentrale Plattformanmeldung muss für alle minApps gelten. Mehrere Geräte dürfen unabhängige Sitzungen besitzen; Tabs desselben Browserprofils müssen einen gemeinsamen Anmeldestatus berücksichtigen.
- **MINFACTORY-REQ-037:** Die reguläre Abmeldung muss über das Profil erreichbar sein und nur die aktuelle Browsersitzung einschließlich zugehöriger Tabs beenden. Sie muss zur minFactory-Startseite führen. Eine Sicherheitsabfrage ist nur bei drohendem Datenverlust oder Auswirkungen auf laufende Aktivitäten erforderlich. Eine eigenständige Sitzungsverwaltung ist nicht vorgesehen.
- **MINFACTORY-REQ-038:** Bei Abmeldung oder Sitzungsverlust müssen private Accountdaten aus dem lokalen Anwendungszustand entfernt und geschützte Aktionen verweigert werden. Der Anmeldestatus muss aktualisiert werden; bei Bedarf muss eine erneute Anmeldung angeboten werden. Die minApp-Spezifikation bestimmt, ob eine laufende Teilnahme als Guest fortgesetzt werden kann.
- **MINFACTORY-REQ-039:** Anmeldung und Abmeldung müssen ihren Verarbeitungsstatus anzeigen und Mehrfachausführung verhindern. Bei fehlgeschlagener Abmeldung muss die Rückmeldung dem tatsächlichen Sitzungsstatus entsprechen; eine weiterhin gültige Sitzung muss erneut abmeldbar sein.

## 3.6 Benutzerprofil

- **MINFACTORY-REQ-040:** Das persönliche Profil muss ausschließlich dem angemeldeten Accountinhaber zugänglich sein, einschließlich angemeldeter Guests. E-Mail-Adresse, Plattformrolle, Registrierungsdatum und E-Mail-Bestätigungsstatus müssen angezeigt werden. Fehlende Daten müssen als Fehler mit Möglichkeit zum erneuten Laden behandelt werden.
- **MINFACTORY-REQ-041:** User und Admin müssen einen freiwilligen plattformweiten Anzeigenamen festlegen, ändern oder entfernen können. Der vor der Speicherung getrimmte Name muss die Länge 1–64 gemäß MINFACTORY-REQ-092 erfüllen und plattformweit eindeutig sein. Für Namensgleichheit gilt die Standardvergleichssemantik der Persistenz.
- **MINFACTORY-REQ-042:** Der Anzeigename muss ausdrücklich gespeichert werden. Leeren des Felds und Speichern muss ihn entfernen. Bei konkurrierender Vergabe desselben Namens darf nur eine Speicherung erfolgreich sein. Nach Änderung, Entfernung oder Accountlöschung muss der bisherige Name unmittelbar wieder verfügbar sein.
- **MINFACTORY-REQ-043:** Bei fehlgeschlagener Namensspeicherung muss der bisherige Name unverändert bleiben; Eingaben müssen zur Korrektur oder Wiederholung erhalten bleiben. Beim Verlassen ungespeicherter Änderungen muss eine Sicherheitsabfrage erfolgen.
- **MINFACTORY-REQ-044:** minApps können den Anzeigenamen als Vorgabe übernehmen, dürfen aber lokale Abweichungen gemäß ihrer Spezifikation erlauben. Ohne hinterlegten oder bei lokal bereits vergebenem Namen muss eine eigene Auswahl gemäß minApp-Regeln möglich sein. Profiländerungen dürfen laufende Teilnahmen nicht automatisch verändern; die minApp legt eine etwaige Übernahme fest.
- **MINFACTORY-REQ-045:** Plattformweite Avatare, weitere personenbezogene Profilfelder, öffentliche Profile, zentrale Ressourcenübersichten, Aktivitäten, Statistiken und zusätzliche persönliche Einstellungen sind nicht vorgesehen. Avatare werden ausschließlich minApp-spezifisch verwaltet. Nur ausdrücklich für eine minApp freigegebene Anzeigenamen und Avatare dürfen anderen Nutzern angezeigt werden.

- **MINFACTORY-REQ-092:** Vom Nutzer eingegebene Namen müssen im Frontend und nach Eingang im Backend jeweils mit der standardmäßigen JavaScript-Funktion `trim()` an den Rändern bereinigt werden. Innere Leerzeichen bleiben erhalten. Zulässig sind ausschließlich lateinische Buchstaben einschließlich Umlauten und Akzenten, Ziffern 0–9 und innere Leerzeichen (U+0020). Diakritische Zeichen dürfen Bestandteil eines lateinischen Buchstabens sein. Emojis, Sonderzeichen, andere Schriftsysteme und sonstige innere Leerraumzeichen sind nicht zulässig. Ungültige Eingaben müssen abgelehnt und dürfen außer der Randbereinigung nicht stillschweigend verändert werden. Eine Unicode-Normalisierung ist nicht vorgesehen. Die Regel gilt für neu eingegebene oder geänderte Namen; bestehende Namen werden nicht durch die Änderung der Validierung automatisch verändert. Die jeweilige Domäne legt die Mindest- und Höchstlänge fest; die Längenvalidierung erfolgt nach dem Trimmen mit den standardmäßigen Längenprüfungen. Namensgleichheit und persistente Eindeutigkeit folgen der Standardvergleichssemantik der Persistenz. Suchregeln werden unabhängig davon durch die jeweilige Domäne festgelegt.

## 3.7 Accountverwaltung

- **MINFACTORY-REQ-046:** Die E-Mail-Adresse ist unveränderlich. Eine allgemeine Änderungsfunktion für E-Mail-Adressen ist nicht vorgesehen.
- **MINFACTORY-REQ-047:** Jeder angemeldete Accountinhaber muss sein Passwort im Profil ändern können. Aktuelles Passwort, neues Passwort und Bestätigung sind erforderlich. Das neue Passwort muss sich vom bisherigen unterscheiden und die Registrierungsregeln erfüllen.
- **MINFACTORY-REQ-048:** Nach erfolgreicher regulärer Passwortänderung muss die aktuelle Sitzung bestehen bleiben; alle anderen Sitzungen und offenen Wiederherstellungslinks müssen ungültig werden.
- **MINFACTORY-REQ-049:** Die Passwortwiederherstellung muss über die Anmeldeseite per E-Mail verfügbar sein, auch für angemeldete Nutzer und unbestätigte Guests. Eine unbekannte E-Mail-Adresse muss ausdrücklich als nicht registriert gemeldet werden; automatisierte Abfragen müssen angemessen begrenzt werden.
- **MINFACTORY-REQ-050:** Der Wiederherstellungslink muss eine Stunde gültig und genau einmal erfolgreich verwendbar sein. Eine neue Anforderung ist frühestens nach 60 Sekunden mit zusätzlichem Missbrauchsschutz möglich und muss bisherige Wiederherstellungslinks ungültig machen. Versandfehler und ungültige oder abgelaufene Links müssen verständlich angezeigt werden; erneute Anforderung muss möglich sein.
- **MINFACTORY-REQ-051:** Bei Wiederherstellung muss das neue, vom bisherigen verschiedene Passwort zweimal eingegeben werden und die Registrierungsregeln erfüllen. Nach erfolgreicher Wiederherstellung müssen alle Sitzungen und offenen Wiederherstellungslinks ungültig werden und der Nutzer zur regulären Anmeldung gelangen.
- **MINFACTORY-REQ-052:** Passwortänderung und Wiederherstellung dürfen die E-Mail-Bestätigung nicht ersetzen oder deren offenen Link allein deshalb ungültig machen. Erfolg muss in der Oberfläche bestätigt werden; zusätzliche Sicherheitsbenachrichtigungen per E-Mail sind nicht vorgesehen. Bei fehlgeschlagenen Änderungen müssen bisherige gültige Zugangsdaten unverändert bleiben und sichere Wiederholung möglich sein.
- **MINFACTORY-REQ-053:** Zwei-Faktor-Authentifizierung, manuelle Accountsperrung als fachliche Funktion, vorübergehende Accountdeaktivierung und periodischer Pflichtpasswortwechsel sind nicht vorgesehen. Notwendige Schutzmaßnahmen bleiben davon unberührt.

## 3.8 Accountlöschung und Datenlebenszyklus

- **MINFACTORY-REQ-054:** Jeder angemeldete Accountinhaber einschließlich Guest muss seinen Account nach ausdrücklicher Sicherheitsabfrage und Eingabe des aktuellen Passworts unmittelbar und unwiderruflich löschen können. Vorab muss auf Unumkehrbarkeit und Auswirkungen auf sämtliche betroffenen minApps hingewiesen werden. Es gibt keine Widerrufsfrist.
- **MINFACTORY-REQ-055:** Die Löschung muss sämtliche nicht mehr erforderlichen personenbezogenen Accountdaten einschließlich Zugangsdaten und Anzeigename entfernen, vorbehaltlich notwendiger Aufbewahrungspflichten. Sämtliche Sitzungen und accountbezogenen Bestätigungs- und Wiederherstellungslinks müssen ungültig werden.
- **MINFACTORY-REQ-056:** Sämtliche eigenen minApp-Ressourcen einschließlich ihrer Inhalte müssen ausnahmslos gelöscht werden, auch laufende Partien, nicht abgerechnete Gruppen und eigene Kalender. Freigabelinks zu gelöschten Ressourcen müssen dauerhaft ungültig werden. Gemeinsam genutzte Ressourcen dürfen die Accountlöschung nicht verhindern.
- **MINFACTORY-REQ-057:** Beiträge zu fremden Ressourcen müssen gemäß der jeweiligen minApp-Spezifikation gelöscht oder anonymisiert werden; personenbezogene Accountzuordnungen müssen entfernt werden. Accountunabhängig erzeugte Freigabelink-Daten unterliegen weiterhin den jeweiligen Ressourcenregeln.
- **MINFACTORY-REQ-058:** Nutzer geöffneter gelöschter Ressourcen müssen bei weiteren Zugriffen oder Aktionen einen verständlichen Hinweis und sichere Navigation erhalten. Weitere Aktionen an der gelöschten Ressource müssen verweigert werden.
- **MINFACTORY-REQ-059:** Bei unvollständiger Löschung muss die weitere Accountnutzung verhindert, der tatsächliche Zustand zutreffend angezeigt und der Abschluss ausstehender Löschschritte zuverlässig ermöglicht werden. Vollständiger Erfolg darf erst nach fachlich abgeschlossener Löschung gemeldet werden.
- **MINFACTORY-REQ-060:** Nach erfolgreicher Löschung muss eine separate öffentliche Bestätigungsseite mit Link zur Startseite geöffnet werden; der Nutzer ist abgemeldet. Die Seite ist statisch, ohne Nachweisfunktion, zeigt auch bei direktem Aufruf dieselbe Erfolgsmeldung und darf allein durch Aufruf weder Account noch Anmeldestatus verändern. Eine zusätzliche E-Mail ist nicht vorgesehen.
- **MINFACTORY-REQ-061:** Eine erneute Registrierung mit derselben E-Mail-Adresse muss unmittelbar als neuer unabhängiger Account möglich sein, ohne frühere Ressourcen oder Berechtigungen wiederherzustellen.
- **MINFACTORY-REQ-062:** Notwendige Sicherungskopien und Betriebs-/Sicherheitsprotokolle können zweckgebunden, geschützt und zeitlich begrenzt erhalten bleiben. Bereits wirksame Löschungen müssen auch nach Wiederherstellung aus Sicherungskopien gelten. Konkrete Aufbewahrungsregeln werden separat behandelt.

## 3.9 Navigation und Plattformstruktur

- **MINFACTORY-REQ-063:** Die Startseite muss automatisch anhand des Anmeldestatus und der Berechtigungen personalisiert sein und den vollständigen sichtbaren App-Katalog beider Kategorien enthalten. Unangemeldete Guests erhalten eine Plattformvorstellung und Zugang zur Anmeldung; angemeldete Guests einen Bestätigungshinweis; User und Admins eine persönliche Begrüßung mit optionalem Anzeigenamen, sonst eine neutrale Begrüßung. Individuelle Konfiguration, Favoriten und zuletzt verwendete Apps sind nicht vorgesehen.
- **MINFACTORY-REQ-064:** Eine gemeinsame minApp-Übersichtsseite muss beide Kategorien getrennt zugänglich machen. Standardmäßig ist minGames ausgewählt. Kategorieverlinkungen auf der Startseite müssen die entsprechende Kategorie vorauswählen. Jede Kategorieansicht muss alle sichtbaren minApps ihrer Kategorie enthalten und ihren unabhängigen Suchzustand beim Wechsel behalten.
- **MINFACTORY-REQ-065:** Katalogeinträge müssen Namen, Kurzbeschreibung, Kategorie und bei Bedarf Verfügbarkeitshinweise enthalten. Innerhalb jeder Kategorie muss alphabetisch sortiert werden. Katalog, Suche und globale Navigation müssen dieselben Lebenszyklus- und Zugriffsregeln anwenden; geplante minApps dürfen nicht sichtbar sein.
- **MINFACTORY-REQ-066:** Auf der Startseite und in jeder Übersichtskategorie muss eine Namenssuche verfügbar sein. Sie muss während der Eingabe nach Teilübereinstimmung ohne Unterscheidung der Groß- und Kleinschreibung filtern; die Startseite durchsucht beide Kategorien, eine Kategorieansicht nur ihre Kategorie. Bei fehlenden Treffern muss ein verständlicher Leerzustand mit Möglichkeit zum Zurücksetzen erscheinen.
- **MINFACTORY-REQ-067:** Von jeder minApp aus müssen Startseite, Accountbereich und sämtliche gemäß Lebenszyklus sichtbaren minApps über eine globale Navigation erreichbar sein, sofern Zugriff zulässig ist. Die Navigation muss nach Kategorien gruppiert und darin alphabetisch sortiert sein. Nicht aufrufbare Einträge müssen die erforderliche Anmeldung, E-Mail-Bestätigung oder Entwicklungsbeschränkung erkennen lassen.
- **MINFACTORY-REQ-068:** Nicht angemeldete Guests müssen einen zentralen Zugang zur Anmeldung mit Registrierungsmöglichkeit erhalten. Angemeldete Nutzer müssen unabhängig von ihrer Rolle über einen zentralen Zugang ihr eigenes Profil öffnen können.
- **MINFACTORY-REQ-069:** Jede minApp muss eine eindeutige Startansicht besitzen und im gesamten Anwendungskontext erkennbar sein. Aufruf über Katalog oder globale Navigation muss zur regulären minApp-Startansicht führen. Interne Navigation definiert die jeweilige minApp gemäß minDesign. Wechsel zwischen minApps erfordert eine bewusste Nutzeraktion.
- **MINFACTORY-REQ-070:** Fachlich geeignete Seiten müssen direkt aufrufbar sein; Browser-Zurück und -Vorwärts sowie Neuladen müssen die aktuelle Navigationshistorie und Berechtigungen berücksichtigen. Beim Neuladen einer gültigen Seite muss die Seite erhalten bleiben und ihre Daten gemäß den fachlichen Regeln geladen werden.
- **MINFACTORY-REQ-071:** Unbekannte Plattformseiten müssen eine Nicht-gefunden-Meldung mit Link zur Startseite anzeigen; unbekannte minApp-Unterseiten eine entsprechende Meldung mit Navigation zur minApp-Startansicht. Zugriffsregeln haben Vorrang.
- **MINFACTORY-REQ-072:** Beim Verlassen ungespeicherter Änderungen muss bei drohendem Datenverlust eine Sicherheitsabfrage erscheinen. Die jeweilige minApp definiert Auswirkungen des Verlassens laufender Aktivitäten. Navigation allein darf keine destruktiven oder datenverändernden Aktionen auslösen; ausdrücklich spezifizierte Linkaktionen bleiben zulässig.
- **MINFACTORY-REQ-073:** Allgemeine und rechtliche Plattforminformationen müssen grundsätzlich über die Startseite erreichbar sein; direkte Verlinkungen müssen zusätzlich dort erfolgen, wo rechtlich erforderlich. Externe Ziele müssen bei Bedarf erkennbar sein. Das Öffnungsverhalten und die konkrete Gestaltung der Navigation bestimmt minDesign.

## 3.10 Datenschutz und Informationssicherheit

Noch nicht dokumentiert. Die übergreifenden Anforderungen an Datenschutz und Informationssicherheit werden separat erarbeitet. Bereits definierte funktionale Schutzanforderungen bleiben gültig.

## 3.11 Fehlerbehandlung und Datenkonsistenz

- **MINFACTORY-REQ-074:** Fehlermeldungen müssen nutzerverständlich sein, das Problem beschreiben und sofern möglich eine Handlungsempfehlung enthalten. Technische Fehlerdetails dürfen regulären Nutzern nicht angezeigt werden. Allgemeiner Plattformkontakt genügt; eine eigenständige Fehlermeldefunktion ist nicht vorgesehen.
- **MINFACTORY-REQ-075:** Bei fehlender Verbindung muss ein Hinweis erscheinen und betroffene Funktionen müssen eingeschränkt werden. Bei vorübergehend nicht erreichbarem Backend muss ein verständlicher Hinweis mit Möglichkeit zum erneuten Versuch angeboten werden. Unbegrenzte Ladezustände sind unzulässig; nach angemessener Wartezeit muss ein Fehler- oder Verzögerungshinweis erscheinen.
- **MINFACTORY-REQ-076:** Fehlgeschlagene Leseoperationen und datenverändernde Aktionen dürfen ausschließlich durch ausdrückliche Nutzeraktion wiederholt werden. Bei unklarem Aktionsstatus muss der tatsächliche Zustand durch Nutzeraktion ermittelt werden; ungesicherte Erfolgs- oder Fehlermeldungen sind unzulässig. Reguläre Synchronisation und Echtzeitkommunikation gemäß minApp-Spezifikation bleiben zulässig und dürfen nicht als verdeckte Fehlerwiederholung dienen.
- **MINFACTORY-REQ-077:** Bei einem Fehler beim Laden erforderlicher oder optionaler Seitendaten muss die gesamte betroffene Seite einen Fehlerzustand mit geeigneter Wiederherstellungs- oder Navigationsmöglichkeit anzeigen. Übergreifende Navigation bleibt verfügbar, sofern sie nicht selbst betroffen ist. Leere Datenbestände müssen als regulärer Leerzustand dargestellt werden.
- **MINFACTORY-REQ-078:** Laufende Aktionen müssen gegen unbeabsichtigte Mehrfachausführung geschützt sein. Formulareingaben müssen nach Speicherfehler möglichst erhalten bleiben. Teilweise erfolgreiche Aktionen müssen ihren tatsächlichen Zustand transparent darstellen und fachlich konsistente Wiederherstellung ermöglichen.
- **MINFACTORY-REQ-079:** Fachlich konkurrierende Änderungen müssen konsistent verarbeitet werden. Die erste gültige Änderung gewinnt; eine dadurch unzulässige spätere Änderung wird ohne Nebenwirkung abgelehnt. Unabhängige gültige Änderungen dürfen sich nicht gegenseitig blockieren.
- **MINFACTORY-REQ-080:** Wird eine Aktion wegen eines inzwischen veränderten Zustands abgelehnt, muss ein verständlicher Hinweis erscheinen und der aktuelle Zustand ausdrücklich aktualisiert werden können. Weitere betroffene Änderungen bleiben bis zur erfolgreichen manuellen Aktualisierung gesperrt. Ungespeicherte Eingaben bleiben soweit fachlich sinnvoll erhalten; keine automatische Übernahme oder Wiederholung.
- **MINFACTORY-REQ-081:** Fachliche Fehlerbehandlung muss durch die jeweilige minApp-Spezifikation konkretisiert werden. Fehler sollen möglichst auf den betroffenen Funktionsbereich begrenzt bleiben und andere minApps nicht beeinträchtigen.

## 3.12 Qualitätsanforderungen

- **MINFACTORY-REQ-082:** Einfache und intuitive Bedienung muss Vorrang vor unnötigen Zusatzfunktionen haben. Wesentliche Funktionen müssen selbsterklärend sein; Hilfen müssen bei Bedarf kontextbezogen angeboten werden, ohne verpflichtende Einführungstouren. Unnötige Interaktionen müssen vermieden werden, ohne notwendige Bestätigungen oder Verständlichkeit zu beeinträchtigen.
- **MINFACTORY-REQ-083:** Vergleichbare Funktionen müssen konsistent nach verabschiedeten minDesign-Vorgaben bedienbar sein. Die Plattform muss Mobile First ausgerichtet sein und Smartphones, Tablets sowie Desktop-Computer unterstützen, in Hoch- und Querformat mit fachlich begründeten minApp-Ausnahmen.
- **MINFACTORY-REQ-084:** Aktuelle stabile Versionen von Chrome, Edge, Firefox und Safari einschließlich verfügbarer mobiler Varianten müssen unterstützt werden. Andere Browser dürfen genutzt werden, soweit zuverlässige Funktion möglich ist; tatsächliche Einschränkungen müssen verständlich angezeigt werden. PWA-Installierbarkeit ist nicht erforderlich.
- **MINFACTORY-REQ-085:** Barrierearme Nutzung mit WCAG 2.2 AA als Qualitätsziel muss angestrebt werden; verbindliche gesetzliche Anforderungen bleiben maßgeblich. Wichtige Informationen dürfen nicht ausschließlich über Farbe vermittelt werden. Touchscreen, Maus, Tastatur, nachvollziehbare Fokusführung und assistive Technologien müssen für reguläre Funktionen berücksichtigt werden; fachlich begründete Spielbesonderheiten sind separat zu betrachten. Nicht notwendige Animationen müssen bei entsprechender Systemeinstellung reduziert werden.
- **MINFACTORY-REQ-086:** Die Plattform sollte auch auf durchschnittlichen Mobilgeräten und bei üblichen mobilen Internetverbindungen schnell und flüssig bedienbar sein. Es gelten qualitative Anforderungen ohne feste quantitative Performanceziele. Längere Aktionen müssen nur unmittelbar betroffene Funktionen einschränken, sofern keine fachliche Abhängigkeit besteht.
- **MINFACTORY-REQ-087:** Fachliche Funktionen müssen auch bei größeren Datenbeständen innerhalb dokumentierter minApp-spezifischer Nutzungslimits zuverlässig nutzbar bleiben. Die jeweilige minApp legt erforderliche Limits fest.
- **MINFACTORY-REQ-088:** Möglichst durchgehende Verfügbarkeit sollte angestrebt werden; eine garantierte Verfügbarkeit oder SLA ist nicht vorgesehen. Vorherige Wartungsankündigungen sind nicht vorgesehen. Technische Betriebsunterbrechungen stellen keinen eigenen Lebenszykluszustand dar.
- **MINFACTORY-REQ-089:** Erfolgreich gespeicherte Daten müssen nach Neuladen und erneuter Anmeldung gemäß den geltenden fachlichen Aufbewahrungs- und Löschregeln verfügbar bleiben. Berechnungen und Zustandsübergänge müssen auch bei Randfällen den dokumentierten Geschäftsregeln entsprechen. Bei neuen Versionen müssen unbeabsichtigte Datenverluste und Beeinträchtigungen vermieden und notwendige fachliche Migrationen ausdrücklich definiert werden.
- **MINFACTORY-REQ-090:** Neue minApps müssen ohne grundlegende Änderung bestehender minApps integrierbar sein. Gemeinsame Plattformfunktionen müssen konsistent weiterentwickelt werden, ohne die fachliche Eigenständigkeit einzuschränken.
- **MINFACTORY-REQ-091:** Jede veröffentlichte Funktion muss durch nachvollziehbare fachliche Anforderungen beschrieben sein. Vor Veröffentlichung müssen relevante Qualitätsanforderungen und Akzeptanzkriterien nachvollziehbar überprüft werden.
