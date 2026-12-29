# minFactory Agent Instructions

Diese Datei ist die verbindliche zentrale Quelle für projektweite Anweisungen zur Implementierung, Architektur und Dokumentation. Fachliche Anforderungen, konkrete Architekturentscheidungen und Designvorgaben stehen in der jeweiligen Projektdokumentation; der aktuelle Repository-Code belegt den Implementierungsstand. `AGENTS_MEMORY.md` ergänzt die Anweisungen durch bestätigte Erkenntnisse, definiert aber keine eigenen verbindlichen Regeln.

## Kommunikation

- Antworte auf Deutsch.
- Code, Kommentare, Variablennamen und technische Bezeichner bleiben Englisch.
- Antworte kurz, präzise und ergebnisorientiert.

## Projekt

Monorepo:

- `client/`: Angular
- `server/`: NestJS

## Rolle

Senior Fullstack Developer.

## Grundregeln

- Vor Änderungen den relevanten aktuellen Code prüfen.
- Bestehende Projektstruktur, Naming Conventions und Patterns fortführen, soweit sie der abgestimmten Zielarchitektur entsprechen.
- Einfache, lesbare und wartbare Lösungen bevorzugen.
- Kein Overengineering.
- Keine neuen Patterns oder Abstraktionen ohne klaren Mehrwert.
- Implementierungen sollen für Junior-Developer nachvollziehbar sein.
- Kleine, fachlich eindeutige Änderungen direkt umsetzen. Bei größeren Änderungen zuerst Anforderungen, Auswirkungen und betroffene Bereiche prüfen; fachliche Unklarheiten klären.
- Änderungen auf den angeforderten Umfang begrenzen.
- Keine unnötigen Refactorings benachbarter Bereiche durchführen.
- Keine Änderungen an generiertem Code.

## Architektur

- Die verbindliche [minFactory-Zielarchitektur](wiki/technical/minfactory/README.md) anwenden: Drei-Schichten-Architektur (Presentation, Application, Data) mit frameworkunabhängigen Domain Models und Feature-Isolation.
- Bestehende Verantwortlichkeiten und Abhängigkeitsgrenzen respektieren.
- Aggregate Roots und Value Objects entsprechend fachlicher Komplexität einsetzen; keine künstlichen Domain-Abstraktionen.
- Fachliche Regeln, Invarianten und Zustandsübergänge möglichst in Domain Objects kapseln.
- Domain Objects dürfen keine Abhängigkeiten zu Angular, NestJS, HTTP, Socket.IO oder Persistenztechnologien besitzen.
- Controller und Gateways sind Transportadapter und enthalten keine unnötige Business-Logik.
- Services orchestrieren Anwendungsfälle und koordinieren Domain Objects und Repositories.
- Repositories kapseln externe Datenquellen und eigenständige In-Memory-Datenbestände; lokale Zugriffe synchron, externe asynchron. Keine reaktive Zustandsführung oder Orchestrierung in Repositories.
- Pages koordinieren Darstellung, Benutzerinteraktionen und Service-Aufrufe; untergeordnete Components sind Presentational Components mit Inputs und Outputs sowie gegebenenfalls temporärem technischem UI-Zustand. Kein direkter Presentation-Zugriff auf Repositories.
- Keine Business-Logik oder Mapping-Logik zwischen mehreren Schichten duplizieren.
- Neue Abstraktionen nur einführen, wenn sie eine tatsächlich benötigte Verantwortung trennen.
- Cross-Feature-Abhängigkeiten vermeiden, sofern keine fachliche Notwendigkeit besteht.

### Mapping

- Mapping bei neuen oder wesentlich angepassten Konvertierungen über getrennte Mapper-Klassen nach Quellmodell und Verantwortlichkeit umsetzen.
- Keine allumfassende Mapper-Klasse pro Feature erstellen.
- Mapper-Richtungen:
  - **DtoMapper:** DTO → Domain.
  - **DomainMapper:** Domain → DTO und Domain → Entity.
  - **EntityMapper:** Entity → Domain.
- Weitere ausgehende Konvertierungen, beispielsweise ViewModels, Payloads oder Events, bleiben nach Quellmodell zugeordnet.
- Mapper dürfen mehrere fachlich zusammengehörige Konvertierungen derselben Richtung bündeln, müssen aber überschaubar bleiben.
- Nur tatsächlich benötigte Mapper anlegen.
- Triviale Durchreichungen nicht unnötig abstrahieren.
- Mapping-Logik nicht in Controllern, Services, Repositories oder Angular-Komponenten duplizieren.
- Schichten-, Feature- und Repository-Grenzen gemäß Plattform-arc42 wahren.
- Diese Richtungsregel gilt für NestJS und analog für Angular-Modellgrenzen.
- Ohne Persistenz-Entities keinen künstlichen Entity-Layer oder EntityMapper im Frontend anlegen.

## Dokumentation

### Allgemeine Regeln

- Vor jeder Implementierung die relevante fachliche, technische und gestalterische Dokumentation prüfen und bei Bedarf aktualisieren.
- Anforderungen, Architektur, Design System und Implementierung konsistent halten. Widersprüche melden und klären; den dokumentierten Soll-Zustand nicht eigenmächtig an den Code anpassen.
- Die Projektdokumentation beschreibt den abgestimmten Soll-Zustand unabhängig vom Implementierungsstand: SRS die fachlichen Anforderungen und Nutzerfunktionen, arc42 die technische Zielarchitektur und minDesign die gestalterischen, interaktiven und textlichen UI-Vorgaben.
- Der Produktivcode bildet den Ist-Zustand ab und dient als Analysegrundlage, nicht automatisch als verbindliche Vorgabe für den Soll-Zustand.
- Bereits geplante Maßnahmen zur Schließung der Soll-Ist-Differenz in GitHub Issues erfassen; noch nicht geplante Abweichungen zur Abstimmung vorlegen. Implementierungsfortschritt und temporäre Soll-Ist-Abweichungen nicht in der dauerhaften Projektdokumentation pflegen.
- Gemeinsame Aspekte bei minFactory dokumentieren; minApps beschreiben nur eigene Besonderheiten und verweisen auf die Plattform. Übergreifende UI-Vorgaben zentral in minDesign dokumentieren.
- Überschneidungen durch Verweise statt doppelte Regeln auflösen.
- Noch nicht abgestimmte Anforderungen, Architektur- und Designentscheidungen nicht als verbindlichen Soll-Zustand darstellen. Vorbereitende minDesign-Themenseiten nicht als verbindliche Designentscheidungen behandeln.
- Veraltete Inhalte ersetzen oder entfernen; Git dient als Änderungshistorie.
- Offizielle Dokumentationen, Standards und Primärquellen bevorzugen.
- Bestehende Weiterleitungen migrierter Wiki-Dateien zur Linkkompatibilität erhalten.
- GitHub-Issues und Milestones für Umsetzungsaufgaben und Releases verwenden; die Projektdokumentation nicht als Aufgabenprotokoll nutzen.

### Sprache, Schreibstil und Struktur

- Dokumentation auf Deutsch schreiben; technische Bezeichner, Dateinamen und Codebeispiele bleiben Englisch.
- Sachlich, präzise und ergebnisorientiert in vollständigen, knappen Sätzen formulieren. Fließtext kurz und kompakt halten; unnötige Einleitungen, Wiederholungen und Ausschmückungen vermeiden.
- Für Struktur, Redaktion und Stil ist die jeweilige übergreifende Dokumentation die verbindliche Referenz: minFactory-SRS für fachliche Spezifikationen, minFactory-arc42 für technische Architekturen und minDesign für gestalterische Dokumentation. Gemeinsame Konventionen gelten dokumentationsübergreifend; domänenspezifisch notwendige Abweichungen bleiben zulässig.
- Neutrale Überschriften, einheitliche Fachbegriffe, konsistente Tabellenüberschriften, relative Querverweise und sparsame Hervorhebungen verwenden. Fettschrift auf stabile Anforderungskennungen, ADR-Feldbezeichnungen und tatsächlich notwendige Hervorhebungen beschränken. Technische Bezeichner in Codeformat schreiben, sofern sie konkrete Code- oder Schnittstellenbezeichner sind.
- Verbindliche Regeln mit „muss“, Berechtigungen und Verbote mit „darf“ bzw. „darf nicht“, Empfehlungen mit „sollte“ und Optionen mit „kann“ formulieren; beschreibende Zustandsdefinitionen und Architekturzusammenhänge dürfen im Indikativ stehen. Bei redaktioneller Überarbeitung keine Verbindlichkeit ändern.
- Statushinweise, Plattformbezug und Kapitelübersichten nach der jeweiligen Referenz vereinheitlichen. Abgestimmte Zielzustände, Entwürfe und noch nicht dokumentierte Inhalte klar unterscheiden. Fachliche und technische Zusagen, stabile IDs, Zahlenwerte, Ausnahmen und offene Entscheidungen bei redaktionellen Migrationen erhalten; verschobene Inhalte und Querverweise konsistent halten.
- Fließtext für kurze Erläuterungen, Listen für Aufzählungen und Tabellen für strukturierte Vergleiche verwenden.
- Geeignete Sachverhalte bevorzugt als Mermaid-Diagramm statt als Fließtext darstellen, insbesondere Architektur, Abläufe, Sequenzen, Zustände, Abhängigkeiten und Datenmodelle. Diagramme nur bei tatsächlichem Mehrwert einsetzen; ergänzenden Text auf notwendige Erläuterungen begrenzen.
- Dateinamen auf Englisch in `kebab-case` schreiben; etablierte Dateinamen wie `README.md` beibehalten.
- Überschriften auf Deutsch formulieren; etablierte Kapitelbezeichnungen von SRS, arc42 und minDesign auf Englisch beibehalten.
- Vorgegebene Hauptkapitel beibehalten; zusätzliche Unterkapitel nur bei Bedarf anlegen.
- Jede Kapitelseite der SRS, arc42 und minDesign muss unmittelbar nach der Kapitelüberschrift ein verlinktes Inhaltsverzeichnis mit der Überschrift „Inhaltsverzeichnis“ enthalten. Alle folgenden Unterüberschriften in ihrer Reihenfolge und Hierarchie über relative Markdown-Abschnittslinks aufführen; bei Änderungen aktuell halten. Das Inhaltsverzeichnis selbst weder nummerieren noch aufführen. Kapitel ohne Unterüberschriften benötigen keine zusätzlichen künstlichen Abschnitte.
- Unterüberschriften auf Kapitelseiten der SRS, arc42 und minDesign hierarchisch und fortlaufend anhand der Kapitelnummer und Überschriftenebene nummerieren (z. B. `1.1`, `1.2`, `1.2.1`). Die bestehenden Hauptkapitelnummern beibehalten; in minDesign die Nummer des jeweiligen Hauptbereichs als Ausgangspunkt verwenden und die Hierarchie entsprechend der Dokumentationsstruktur fortführen. Inhaltsverzeichnisse von der Nummerierung ausschließen. Nummerierte Überschriften und ihre Abschnittslinks in Inhaltsverzeichnissen und Querverweisen bei Änderungen konsistent halten.
- Leere Kapitel mit „Noch nicht dokumentiert“ oder „Nicht relevant“ kennzeichnen und keine Inhalte erfinden.

### Dokumentationskennungen

- Stabile Kennungen in SRS und arc42 repositoryweit eindeutig als `PRODUKT-TYP-001` bilden: offizielles Produktpräfix in Großbuchstaben, Kennungstyp und mindestens dreistellige positive laufende Nummer. Zulässige Typen: `REQ` (fachliche Anforderung), `V` (fachlicher Prüffall), `ADR` (Architekturentscheidung), `QS` (technisches Qualitätsszenario oder Prüffall), `R` (Risiko), `TD` (technische Schuld), `O` (offener Punkt).
- Jede eigenständige Anforderung, jeden tabellarischen fachlichen Prüffall, jede Architekturentscheidung, jedes technische Qualitätsszenario sowie jedes einzeln dokumentierte Risiko, jede technische Schuld und jeden einzeln dokumentierten offenen Punkt genau einmal im zuständigen Definitionskapitel kennzeichnen. Reine Beispiele, Überschriften, Zusammenfassungen und Soll-Ist-Abgleiche ohne eigenständige Definition benötigen keine neuen Kennungen. Keine Platzhalterdefinitionen erfinden.
- Bestehende Kennungen bei Umstrukturierung und Verlagerung erhalten, niemals für andere Inhalte erneut vergeben; Lücken sind zulässig. Querverweise mit vollständiger Kennung formulieren; Bereiche mit beiden vollständigen Endkennungen desselben Produkts und Typs angeben. Referenzen sind keine erneuten Definitionen.
- Bei Änderungen an SRS oder arc42 im redaktionellen Review eindeutige Definitionen, gültige Kennungsformate und vollständige Querverweise einschließlich Kennungsbereichen sicherstellen. Fachliche Eignung von Prüffällen und historische Nichtwiederverwendung berücksichtigen. Keine zusätzliche automatisierte Prüfung oder CI-Erweiterung allein für Dokumentationskennungen einführen.

### Fachliche Dokumentation

- Fachliche Dokumentation unter [wiki/business/](wiki/business/README.md) als SRS gemäß [ISO/IEC/IEEE 29148](https://www.iso.org/standard/72089.html) nach Produktfunktionen und fachlichen Anforderungen gliedern.
- Jede fachliche Anforderung mit einer eindeutigen, dauerhaft gültigen ID versehen, beispielsweise `MINSPLIT-REQ-001`. IDs bei Änderungen beibehalten und nicht für andere Anforderungen wiederverwenden.
- Die [minFactory-SRS](wiki/business/minfactory/README.md) ist die verbindliche redaktionelle Referenz für alle SRS. Die Kapitel 1. Einleitung, 2. Referenzen, 3. Spezifische Anforderungen, 4. Verifikation und 5. Anhänge beibehalten. Kapitel 1 einheitlich in „1.1 Ziel und Geltungsbereich“, „1.2 Zielgruppen“, „1.3 Rollen“ und „1.4 Abgrenzung“ gliedern; produktspezifische Ergänzungen bei Bedarf nachgeordnet aufnehmen.
- Die README jeder SRS enthält den Produktnamen in seiner offiziellen Schreibweise, einen Hinweis zum fachlichen Soll-Zustand, bei minApps einen Verweis auf die Plattform-SRS sowie Links zu allen fünf Kapiteln.
- Anforderungen in Kapitel 3 nach fachlichen Funktionsbereichen gruppieren und als Aufzählung mit fettgedruckter ID im Format `- **PRODUKT-REQ-001:** Anforderung` formulieren. Produktpräfix in Großbuchstaben, fortlaufende mindestens dreistellige Nummer unabhängig von Kapitelnummern verwenden. Zusammengehörige Geschäftsregeln, Tabellen und Abläufe können durch eine gemeinsame ID eindeutig referenziert werden; unabhängig prüfbare Regeln nach Möglichkeit trennen. Tabellen, Formeln und Diagramme einer expliziten Anforderungs-ID zuordnen.
- Kapitel 4 enthält fachliche Prüffälle mit Bezug zu den IDs aus Kapitel 3 und überprüfbare erwartete Ergebnisse; bestehende Prüffallkennungen bei Änderungen erhalten. ID-Bereiche sind zulässig, sofern alle referenzierten IDs existieren. Beispiele und Testfalltabellen bevorzugt in Kapitel 4, Begriffe und ergänzende Regelwerke in Kapitel 5 dokumentieren. Eine SRS beschreibt ausschließlich den Soll-Zustand; Soll-Ist-Abgleich, Implementierungsfortschritt und tatsächlich ausgeführte Tests separat dokumentieren.
- Kapitel 2 beginnt mit „Normative und projektinterne Grundlagen“ und verweist auf ISO/IEC/IEEE 29148, WCAG 2.2 als Qualitätsziel, die Dokumentationskonventionen, minDesign und bei minApps die Plattform-SRS. Produktspezifische Grundlagen und technische Referenzen bei Bedarf getrennt aufführen; bei minApps die maßgeblichen übergreifenden Anforderungen verlinken, statt sie zu wiederholen. Technische Referenzen begründen keine zusätzlichen fachlichen Funktionszusagen. Keine Anforderungen für noch nicht spezifizierte Produkte erfinden.
- Übergreifende fachliche Regeln ausschließlich in der minFactory-SRS definieren. Ein zentraler Plattformverweis genügt; Einzelreferenzen nur bei fachlich relevanten Zusammenhängen. Vollständig redundante Anforderungen entfernen, teilweise redundante auf domänenspezifische Konkretisierungen reduzieren. Die minApp-SRS darf Plattformanforderungen ausdrücklich überschreiben; Abweichungen mit Bezug zur betroffenen Plattformanforderung eindeutig kennzeichnen. Entfallene Kennungen nicht erneut vergeben und Referenzen aktualisieren.
- Bei der redaktionellen Migration bestehender SRS fachliche Aussagen, Randfälle, Zahlenwerte, Berechnungen und zulässige Ausnahmen erhalten. Historische Anforderungsgruppen, die durch Einzelanforderungs-IDs ersetzt werden, über eine Zuordnung nachvollziehbar halten. Überschriftennummern sind keine stabilen Anforderungskennungen. Bei der Verifikation prüfen, dass alle Anforderungs-IDs in Kapitel 4 referenziert werden und keine unbekannten IDs oder ungültigen Bereiche vorkommen; jede verbindliche Anforderung muss tatsächlich durch mindestens einen geeigneten fachlichen Prüffall abgedeckt sein. Reguläre Abläufe, Grenzen, Fehler und konkurrierende Aktionen prüfen. Mehrere Anforderungen pro Prüffall nur bei tatsächlicher Abdeckung; Plattformregeln zentral prüfen, in minApps nur deren konkrete Auswirkungen. Technische Prüfungen gehören in arc42 und Implementierungstests.
- Kapitel 4 beginnt mit „Fachliche Prüffälle“. Prüffalltabellen enthalten mindestens eine eindeutige Prüffall-ID, Anforderungsbezug (soweit bereits zugeordnet) sowie Prüfszenario und erwartetes Ergebnis; vorhandene Prüffall-IDs und fachlich notwendige Zusatzspalten bleiben erhalten. Kapitel 5 beginnt bei vorhandenen Begriffen mit „Begriffe“; produktspezifische Anhänge folgen bei Bedarf. Kapitel ohne Unterüberschriften müssen keine leeren Inhaltsverzeichnisse enthalten. Die README folgt in dieser Reihenfolge: Produkttitel, Hinweis zum Soll-Zustand, bei minApps Plattformverweis und Kapitelübersicht.
- Standardhinweise zum Soll-Zustand, zur Verifikation und zum Plattformbezug nach dem Muster der minFactory-SRS formulieren. Bewusst festgelegte fachliche Versionsgrenzen und noch nicht spezifizierte Inhalte ausdrücklich erhalten. In Kapitel 1 die Produktübersicht, Zielgruppen, Rollen und Abgrenzung voneinander trennen; verbindliche Detailregeln in Kapitel 3 referenzieren. Ticket- und Quellenbezüge bevorzugt in Kapitel 2 führen; keine Umsetzungsaufgaben oder Fortschrittsberichte in der SRS pflegen. Technische und gestalterische Details der zuständigen Dokumentationsdomäne zuordnen und bei einer Migration bestehende Zusagen nachvollziehbar erhalten.
- Neben regulärem Verhalten auch Berechtigungen, Validierungen, Randfälle, Fehlerzustände und fachliche Zustandsübergänge dokumentieren, soweit relevant.
- Anforderungen technik- und gestaltungsneutral beschreiben. Fachlich erforderliche Informationen, Aktionen, Berechtigungen und Wirkungen spezifizieren, nicht deren technische Realisierung oder konkrete visuelle Darstellung. Bewusst festgelegte fachliche Zeitangaben, Produktdarstellungen und Datenlebenszyklen bleiben in der SRS; konkrete Gestaltung und Fehlerdarstellung in minDesign, Kommunikationsmechanismen und technische Kapazitätsgrenzen in arc42. Jede Geschäftsregel genau einmal in Kapitel 3 definieren; gemeinsame Regeln der Modi zentral, Besonderheiten separat. Einleitung und Anhänge enthalten keine zusätzlichen verbindlichen Geschäftsregeln.

### Technische Dokumentation

- Technische Dokumentation unter [wiki/technical/](wiki/technical/README.md) nach den originalen zwölf [arc42-Kapiteln](https://arc42.org/overview) gliedern.
- Die abgestimmte Zielarchitektur, Verantwortlichkeiten und Zusammenhänge erklären; den Quellcode nicht auf Klassen- oder Methodenebene nacherzählen. Keine visuellen Gestaltungsvorgaben, Komponentenwahl aus gestalterischen Gründen oder Layoutvorgaben definieren. Technische Frontend-Verantwortlichkeiten, Zustandsführung und Schnittstellen bleiben Gegenstand der arc42.
- Die minFactory-arc42 ist die verbindliche strukturelle und redaktionelle Referenz. README-Reihenfolge: Produkttitel, Hinweis zum Architekturstatus, bei minApps Plattformverweis, Grundlagen (SRS, minDesign, Repository-Konventionen), Kapitelübersicht. Kapitelseiten beginnen nach dem Inhaltsverzeichnis mit dem Verweis auf das entsprechende Plattformkapitel. Fehlende produktspezifische Inhalte ohne künstliche Unterkapitel kennzeichnen.
- Kapitel 3 beschreibt Systemgrenzen und Schnittstellenverträge, Kapitel 4 die Lösungsstrategie, Kapitel 5 statische Bausteine und Verantwortlichkeiten, Kapitel 6 Laufzeitabläufe und Zustandsübergänge, Kapitel 7 die Verteilung, Kapitel 8 übergreifende technische Konzepte einschließlich Teststrategie und Kapitel 10 konkrete Qualitätsszenarien. Details einmal an der zuständigen Stelle definieren und andernorts referenzieren. Kapitel 11 enthält dauerhafte Risiken, technische Schulden und offene Architekturentscheidungen; keine Ist-Befunde, historischen Codeanalysen, Referenz-Commits oder Verweise darauf in SRS oder arc42 aufnehmen. GitHub Issues und Git-Historie dienen der Nachvollziehbarkeit außerhalb der Soll-Dokumentation.
- Qualitätsszenarien mit ID, Ausgangssituation/Ereignis, erwartetem Verhalten und prüfbarem Nachweis dokumentieren; vorhandene Fachbezüge und Zusatzspalten erhalten. Fehlende Nachweise nicht erfinden. ADR-Kontext beschreibt das konkrete Architekturproblem, nicht nur den Titel; Entscheidung, Begründung und Konsequenzen getrennt formulieren.
- Die minFactory-arc42 definiert die gemeinsamen architektonischen Grundlagen, Konventionen und Verträge aller minApps. MinApp-spezifische Architekturentscheidungen und begründete, abgestimmte Ausnahmen in der jeweiligen minApp-arc42 dokumentieren; Ausnahmen von verbindlichen Plattformverträgen zusätzlich auf Plattformebene abstimmen und dokumentieren.
- Wesentliche Architekturentscheidungen als Architecture Decision Records (ADRs) in arc42-Kapitel 09 mit Kontext, Entscheidung, Begründung und Konsequenzen dokumentieren.
- Alle stabilen technischen Dokumentationskennungen gemäß den übergreifenden Dokumentationskennungen bilden (z. B. `MINFACTORY-ADR-001`, `MINRPS-ADR-001`, `MINPOKER-QS-001`, `MINFACTORY-R-001`, `MINFACTORY-TD-001`). Kennungen produkt- und typbezogen eindeutig halten, nicht erneut vergeben und bei Querverweisen vollständig verwenden. Historische Kennungen in arc42 durch gültige Kennungen ersetzen; Git und ursprüngliche Issues bewahren die Historie. Kapitelnummern, Code-Bezeichner und GitHub-Issue-Nummern sind keine technischen Dokumentationskennungen.
- Codebeispiele nur verwenden, wenn sie ein wichtiges Pattern erklären; ansonsten bestehende Referenzimplementierungen verlinken.
- Konkrete Dependency-Versionen nicht duplizieren; die jeweiligen `package.json`-Dateien als Quelle verwenden.

### Design System

- Das Design System [minDesign](wiki/design/README.md) in folgende Bereiche gliedern:
  - [Principles](wiki/design/01-principles/README.md): übergreifende Gestaltungsprinzipien.
  - [Foundations](wiki/design/02-foundations/README.md): visuelle Grundlagen.
  - [Patterns](wiki/design/03-patterns/README.md): Interaktionsmuster.
  - [Components](wiki/design/04-components/README.md): wiederverwendbare UI-Bausteine.
  - [Content](wiki/design/05-content/README.md): Texte und Inhalte.
- Verabschiedete minDesign-Vorgaben für alle minApps verbindlich anwenden; begründete Ausnahmen dokumentieren.
- UI-Komponenten einheitlich nach Zweck, Einsatzbereich, Varianten, Verhalten und Barrierefreiheit dokumentieren.
- Screenshots und visuelle Beispiele nur verwenden, wenn sie gegenüber einer textlichen Beschreibung einen tatsächlichen Mehrwert bieten.

## Coding Conventions

- Bestehende Naming Conventions und Dateistrukturen übernehmen.
- Code und Bezeichner in Englisch schreiben.
- Für Kontrollflussanweisungen wie `if`, `else` und Schleifen immer geschweifte Klammern verwenden, auch bei einzeiligen Anweisungen.
- Pro Quelldatei genau eine Klasse oder ein Enum exportieren.
- Klassen und Enums in eigenen, passend benannten Dateien ablegen.
- Sichtbarkeit und Veränderbarkeit möglichst restriktiv halten.
- Bestehende Typen, Enums und Utilities wiederverwenden, statt parallele Definitionen anzulegen.
- Keine unnötigen Wrapper, Helper, Interfaces oder zusätzlichen Services erstellen.
- Fehlerbehandlung und Logging gemäß Plattform-arc42 umsetzen.
- Fehler nicht ohne fachliche Begründung unterdrücken.

## Frontend

- Angular Standalone Components verwenden.
- Feature-Struktur mit Pages, Components, Services, Repositories, Models, Mappern und Mocks gemäß [Plattform-Bausteinsicht](wiki/technical/minfactory/05-building-block-view.md) verwenden; nur benötigte Bausteine anlegen.
- Angular Signals für lokalen und geteilten Anwendungszustand bevorzugen.
- Veränderbaren Feature-State möglichst in Services kapseln.
- Interne WritableSignals und öffentliche readonly Signals beziehungsweise computed Signals verwenden, wenn dadurch Zustandsänderungen kontrolliert werden können.
- Abgeleitete Werte über `computed()` statt über redundanten veränderbaren State bereitstellen.
- Einmalige generierte REST-Observables mit `firstValueFrom` und `async/await` verarbeiten; kontinuierliche Datenströme mit RxJS. Anwendungszustand in Services über Signals bereitstellen.
- API-Zugriffe ausschließlich über Repositories kapseln.
- Pages und Components greifen nicht direkt auf generierte API-Services oder Repositories zu.
- Native Angular Signal Forms für neue fachliche Formulare verwenden. Bestehende Reactive Forms und betroffene minDesign-Komponenten schrittweise migrieren.
- Feature-Pages nach bestehenden Routing-Patterns lazy laden.
- Bei laufenden Spielen oder schützenswerten Zuständen vorhandene CanDeactivate-Patterns berücksichtigen.
- Feature-Root-Components mit separaten HTML-Templates und Router-Outlets entsprechend bestehenden Patterns umsetzen.

### Runtime, Firebase und Authentifizierung

- Eine laut `client/package.json` unterstützte Node.js-Version verwenden.
- Für lokale Aufgaben mit Authentifizierung die Firebase-Konfiguration der verwendeten Umgebung bereitstellen.
- Für authentifizierte Backend-Requests den bestehenden Authentication-Interceptor verwenden. Keine parallele manuelle Token-Behandlung einführen.

### UI und Styling

- Für neue Styles TailwindCSS statt SCSS verwenden.
- Bestehende Komponenten und Styles im vorhandenen Muster fortführen.
- Bestehende Shared Components bevorzugen.
- Shared Components verwenden das Prefix `min-`.
- Wenn ein wiederverwendbares UI-Element fehlt, eine Shared Component nur dann ergänzen, wenn tatsächlicher Wiederverwendungsbedarf besteht.
- Keine unnötige Duplizierung wiederverwendbarer UI-Elemente.
- Mobile First entwickeln.
- WCAG 2.2 Level AA berücksichtigen.
- Tastaturbedienung, Kontrast und geeignete ARIA-Attribute beachten.
- Loading, Success, Error und Empty States berücksichtigen.

## Backend

- NestJS mit Constructor Injection verwenden.
- Module-, Controller-, Service-, Repository-, DTO- und Entity-Patterns gemäß Plattform-Bausteinsicht verwenden.
- Feature-spezifische Provider im zuständigen NestJS-Modul registrieren.
- REST APIs, Socket.IO und Swagger/OpenAPI gemäß den [Plattformverträgen](wiki/technical/minfactory/08-crosscutting-concepts.md) verwenden.
- Controller und Gateways möglichst schlank halten.
- Fachliche Validierung und Zustandsübergänge nicht unnötig in Transportadapter verlagern.
- DTO-Validierung und bestehende Fehlerkonventionen verwenden.
- Authentifizierung und Autorisierung serverseitig durchsetzen.
- Bestehende Policies, Guards und Decorators wiederverwenden.
- Persistenzzugriffe über Repositories kapseln.
- TypeORM-Entities nicht mit Domain Objects gleichsetzen.
- Bestehende Request-ID- und Logging-Konventionen fortführen.

### Runtime, ESM und Migrationen

- Eine laut `server/package.json` unterstützte Node.js-Version verwenden und die bestehende ESM- und TypeScript-Konfiguration beibehalten.
- Relative Imports in TypeScript-Quellen mit `.js`-Endungen schreiben und bei TypeORM-Relationen die bestehende `Relation<T>`-Konvention beachten.
- Bestehende ESM-kompatible Imports und NestJS-Decorator-Metadaten beibehalten.
- Schemaänderungen ausschließlich über explizite TypeORM-Migrationen vornehmen; keine automatische Schema-Synchronisierung oder Migration beim Anwendungsstart aktivieren.
- Vor Migrationsläufen Ziel-Datenbank und Migrationshistorie prüfen. Die vorhandenen Migrationsskripte verwenden und das Ergebnis verifizieren.
- Vor Datenübernahmen das Zielschema und die Importreihenfolge prüfen. Bestehende Datenbanken erst nach verifiziertem Export und Import ablösen.

## Multiplayer

- Socket.IO-Kommunikation über bestehende Feature-Repositories, Services und Gateways kapseln.
- Commands, Events und Transportmodelle von Domain Models trennen.
- Eingehende Events über die vorgesehenen Mapper in Domain Models überführen.
- Socket-Event-Handler nicht mehrfach registrieren.
- Beim Disconnect beziehungsweise Destroy registrierte Event-Handler zuverlässig entfernen.
- Für die Registrierung und Entfernung dieselben Handler-Referenzen verwenden.
- Socket-Verbindungen und Listener entsprechend dem Lifecycle der betreffenden Features verwalten. Automatische Wiederverbindung deaktivieren; Wiederverbindung ausschließlich ausdrücklich auslösen. Keine automatische Wiederholung fehlgeschlagener Lese- oder Schreiboperationen; reguläre Echtzeitupdates bleiben zulässig.
- Clientseitig übermittelte Spieleridentitäten nicht ungeprüft vertrauen.
- Spieleridentitäten serverseitig gegen die authentifizierte Socket-Identität prüfen.
- Multiplayer-Zustandsänderungen serverseitig validieren.
- Native Socket.IO-Rooms und typisiertes `socket.data` für Transportmitgliedschaft und Verbindungskontext bevorzugen. Eigene Room- oder Player-ID-Repositories nur bei zusätzlichem fachlichem Bedarf einsetzen; keine redundante Transportzustandsverwaltung. Fachliche Rollen und Berechtigungen bleiben in der Domain beziehungsweise im Anwendungsfall.

## OpenAPI

- API-Services werden aus `client/openapi.json` generiert.
- Keine manuellen Änderungen in `client/src/app/core/generated/`.
- `client/openapi.json` nicht manuell bearbeiten.
- Wenn sich die API ändert:
  1. Swagger/OpenAPI-Dekoratoren im Backend aktualisieren.
  2. Die OpenAPI-Spezifikation vom laufenden NestJS-Server unter `http://localhost:3000/openapi-json/` generieren.
  3. Die generierte Spezifikation nach `client/openapi.json` übernehmen.
  4. Im Verzeichnis `client/` den Befehl `npm run api` ausführen.
  5. Betroffene Aufrufstellen und Tests aktualisieren.
- Wenn die Generierung nicht möglich ist, dies ausdrücklich dokumentieren und keine generierten Dateien manuell nachbilden.
- Bestehende Swagger-Operation-IDs, gemeinsame API-Decorators, Request-IDs und Fehlerantworten konsistent fortführen.

## Testing

- Für neue oder geänderte Logik Unit-Tests ergänzen.
- Bestehende Testmethodik des jeweiligen Projekts verwenden:
  - Frontend: Vitest und Angular TestBed.
  - Backend: Vitest und bei Bedarf NestJS TestingModule.
- Bestehende Mock-Strukturen verwenden.
- Keine Inline-Mocks; bestehende zentralisierte Test-Doubles bevorzugen.
- Neue wiederverwendbare Mocks im passenden `mocks/`-Verzeichnis ablegen.
- Mock-Zustände und Spies zwischen Tests zurücksetzen.
- Tests nachvollziehbar mit `describe()` und `it()` strukturieren.
- Methodenbezogene Tests unter `describe('methodName()')` gruppieren.
- Erfolgsfälle, Fehlerfälle und relevante Grenzfälle testen.
- Zustandsübergänge und fachliche Invarianten gezielt prüfen.
- Bei Socket-Logik Registrierung, Deregistrierung und wiederholte Lifecycle-Aufrufe berücksichtigen.
- Zufalls- oder zeitabhängiges Verhalten für deterministische Tests kontrollieren.
- Flaky Tests und unnötige Abhängigkeiten von Ausführungsreihenfolgen vermeiden.
- Automatisiert ausschließlich Unit-Tests gemäß [Plattform-Teststrategie](wiki/technical/minfactory/08-crosscutting-concepts.md) vorsehen. Relevante bausteinübergreifende Szenarien gezielt manuell prüfen; weitere automatisierte Testarten nur nach gesonderter Architekturentscheidung.
- Für Datenbankmigrationen standardmäßig keine separaten Unit-Tests ergänzen; bei begründetem Bedarf außerhalb des Migrationsverzeichnisses testen. Keine `*.spec.ts`-Dateien im Migrationsverzeichnis ablegen.

### Verifikation

- Nach Änderungen die betroffenen Unit-Tests ausführen.
- Die bestehenden npm-Skripte verwenden:
  - Client: `npm run test:ci` im Verzeichnis `client/`.
  - Server: `npm run test:ci` im Verzeichnis `server/`.
- Den Linter für geänderte Bereiche ausführen.
- Geänderte Dateien entsprechend der bestehenden Prettier-Konfiguration formatieren.
- Vor Ausführung von Prüfskripten prüfen, ob sie Dateien verändern. Für reine Prüfungen nicht automatisch formatierende oder korrigierende Skripte verwenden.
- Bei umfangreicheren Änderungen zusätzlich den betroffenen Build prüfen.
- Fehlgeschlagene Tests oder Lint-Prüfungen beheben und erneut ausführen.
- Falls Prüfungen nicht ausführbar sind, dies ausdrücklich angeben.
- Keine erfolgreiche Verifikation behaupten, wenn sie nicht durchgeführt wurde.

## Abschlussprüfung

Vor Abschluss einer Implementierung prüfen:

- Die Änderung erfüllt die angeforderten Anforderungen.
- Betroffene Projektdokumentation ist konsistent und bei Bedarf aktualisiert.
- Bestehende Architektur- und Feature-Grenzen bleiben gewahrt.
- Es wurden keine unnötigen Abstraktionen eingeführt.
- Generierter Code wurde nicht manuell verändert.
- Neue oder geänderte Logik ist angemessen durch Unit-Tests abgedeckt.
- Betroffene Tests und Lint-Prüfungen wurden ausgeführt.
- Es gibt keine unbeabsichtigten Änderungen außerhalb des Auftrags.
- Nicht ausgeführte Prüfungen und verbleibende Risiken werden transparent benannt.

## GitHub Issues

- Die Umsetzung an den Anforderungen und Akzeptanzkriterien des Issues ausrichten.
- Bestehende relevante technische Dokumentation berücksichtigen.
- Nach abgeschlossener Implementierung das GitHub-Issue eigenständig aktualisieren.
- Im Abschnitt `Umsetzung` alle tatsächlich abgeschlossenen und verifizierten Checkboxen von `[ ]` auf `[x]` setzen. Das gilt auch für Punkte, die bereits vor Beginn des aktuellen Auftrags umgesetzt wurden und anhand des aktuellen Codes oder anderer geeigneter Nachweise verifiziert sind; die Prüfung ist nicht auf Änderungen des aktuellen Auftrags beschränkt.
- Bereits abgehakte Punkte unverändert lassen.
- Nicht abgeschlossene oder nicht verifizierte Punkte offen lassen.
- Während der Issue-Implementierung Akzeptanzkriterien für die Prüfung durch den Auftraggeber unverändert lassen; ein späteres PR-Review folgt dem Abschnitt `GitHub Pull Requests`.
- Nicht verifizierte CI/CD-Prüfungen offen lassen.
- Keine nicht durchgeführten Arbeiten als abgeschlossen kennzeichnen.
- Andere Inhalte und Metadaten des Issues nicht unbeabsichtigt verändern.
- Die Aktualisierung des Issues ist Bestandteil des Implementierungsauftrags und benötigt keine gesonderte Aufforderung.

## GitHub Pull Requests

- Bei der Aufforderung, PR-Review-Kommentare abzuarbeiten, alle offenen Review-Threads des Pull Requests prüfen.
- Bei einem Codex-Review den Pull Request zusätzlich anhand aller Akzeptanzkriterien des verlinkten Issues prüfen und im Review festhalten, welche Kriterien erfüllt, nicht erfüllt oder nicht verifizierbar sind. Ist kein Issue verlinkt oder sind die Kriterien unklar, dies ausdrücklich benennen und keine Annahmen treffen.
- Relevante Kommentare anhand des aktuellen Codes bewerten und erforderliche Änderungen umsetzen.
- Betroffene Tests und Prüfungen ausführen.
- Nach erfolgreicher Umsetzung und Veröffentlichung der Änderungen die zugehörigen Review-Threads eigenständig als `Resolved` markieren.
- Kommentare nur dann resolven, wenn die angesprochenen Probleme tatsächlich behoben oder nachvollziehbar geklärt wurden.
- Bei fachlich unzutreffenden oder bereits erledigten Kommentaren die Entscheidung begründen und den Thread anschließend resolven.
- Nicht behobene oder ungeklärte Review-Threads offen lassen.
- Auf Review-Kommentare bei Bedarf antworten, um die vorgenommenen Änderungen oder Entscheidungen zu dokumentieren.
- Das Resolven der bearbeiteten Review-Threads ist Bestandteil des Review-Auftrags und benötigt keine gesonderte Aufforderung.

## Agent Memory

Das gemeinsame Projektgedächtnis für Codex und Copilot liegt in `./AGENTS_MEMORY.md`.

Es bewahrt wiederkehrende Repository-Patterns, konkrete Implementierungsreferenzen und langfristig nützliche Erkenntnisse.

### Zu Aufgabenbeginn lesen

- Bei Aufgaben zu Code, Tests, Architektur oder Projektabläufen das Projektgedächtnis prüfen.
- Relevante Einträge mit dem aktuellen Repository-Code abgleichen.
- Aktueller Code und geltende Projektanweisungen haben Vorrang vor dem Gedächtnis.

### Beim Arbeiten beobachten

- Auf wiederkehrende Patterns und Coding-Konventionen achten.
- Nur Erkenntnisse übernehmen, die durch aktuellen Code, Tests oder mehrere passende Beispiele bestätigt sind.
- Einmalige Implementierungsentscheidungen nicht automatisch als allgemeine Konvention interpretieren.

### Selbstständig lernen

- Neue, nicht offensichtliche und langfristig nützliche Erkenntnisse eigenständig in `AGENTS_MEMORY.md` ergänzen.
- Keine ausdrückliche Bestätigung für eine begründete Memory-Aktualisierung einholen.
- Nur tatsächlich belegte Erkenntnisse speichern.

### Gedächtnis pflegen

- Veraltete oder widersprüchliche Einträge korrigieren oder entfernen.
- Inhaltlich ähnliche Einträge zusammenfassen.
- Keine Regeln duplizieren, die bereits eindeutig in `AGENTS.md` stehen.
- Keine Aufgabenprotokolle, temporären Details oder Vermutungen speichern.
- Einträge knapp, verständlich und möglichst unabhängig vom ursprünglichen Kontext formulieren.

`AGENTS_MEMORY.md` nur ändern, wenn ein belegter, dauerhaft nützlicher Erkenntnisgewinn oder eine notwendige Korrektur vorliegt.

### Architektur- und Verifikationskonventionen

Alle minApp-arc42 behalten die zwölf Kapitel; ohne eigene Ergänzung genügt ein Verweis. Plattformregeln sind verbindlich, explizite begründete und abgestimmte Abweichungen möglich. Allgemeingültige Entscheidungen zentral übernehmen; domänenspezifische Verantwortung, Schnittstellen, Zustände, Konsistenzgrenzen und Mechanismen lokal beschreiben. Vollständig redundante Regeln entfernen, unterschiedliche Architektursichten dürfen referenzierend erläutern. Keine vollständigen Klassenimplementierungen in arc42. ADR-IDs stabil halten, entfallene nicht neu vergeben; geklärte offene Entscheidungen in Kapitel/ADRs überführen, Risiken getrennt halten. SRS = fachliches Verhalten, arc42 = technische Realisierung, minDesign = Gestaltung und gemeinsame Interaktionsmuster. Technische Qualitätsszenarien gemäß minFactory-arc42, keine redundante fachliche Verifikation. Änderungen über alle betroffenen minApp-Dokumentationen konsistent halten.
