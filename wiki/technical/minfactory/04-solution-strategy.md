# 4. Lösungsstrategie

## Inhaltsverzeichnis

- [4.1 Architekturstil und Domänengrenzen](#41-architekturstil-und-domänengrenzen)
- [4.2 Schichten und Verantwortlichkeiten](#42-schichten-und-verantwortlichkeiten)
- [4.3 Zustand und Konsistenz](#43-zustand-und-konsistenz)
- [4.4 Einfachheit, Sicherheit und Evolution](#44-einfachheit-sicherheit-und-evolution)

## 4.1 Architekturstil und Domänengrenzen

Modularer Monolith mit gemeinsamem Frontend und Backend, Feature-First-Struktur und logisch isolierten minApps. minFactory und jede minApp bilden grundsätzlich einen Bounded Context; weitere Unterteilung nur bei fachlichem Bedarf. Strategisches und taktisches DDD sind verbindliche Prinzipien, konkrete Patterns werden bedarfsgerecht angewandt.

## 4.2 Schichten und Verantwortlichkeiten

Pragmatische Clean-Architecture-Prinzipien in drei logischen Schichten (Presentation, Application, Data) mit frameworkunabhängigen Domain Models. Native Framework-Funktionen in den zuständigen Schichten direkt nutzen; keine obligatorischen Interface- oder Use-Case-Abstraktionen. Gemeinsame Bausteine erst bei tatsächlichem featureübergreifendem Bedarf und klarer Verantwortung zentralisieren. Details: [Kapitel 5 – Bausteinsicht](05-building-block-view.md).

## 4.3 Zustand und Konsistenz

Das Backend entscheidet autoritativ über gemeinsame oder persistente fachliche Zustände. Frontend verantwortet Darstellung, Eingaben und rein lokalen Zustand; Signals und Services sind Standard, RxJS für asynchrone Datenströme. Kein zusätzlicher globaler Store ohne Bedarf. Fachliche Konsistenzgrenzen und atomare Änderungen, Transaktionen und Versionsprüfungen nach Konfliktpotenzial. Nur fachlich erforderliche dauerhafte Daten persistieren. Flüchtige Zustände werden bei Prozessneustart verworfen und nicht rekonstruiert.

## 4.4 Einfachheit, Sicherheit und Evolution

Direkte Methodenaufrufe und native Framework-Mechanismen bevorzugen; Events gezielt einsetzen. Fehler möglichst auf das betroffene Feature begrenzen. Security by Design, minimale Berechtigungen und serverseitiger Zugriffsschutz sind verbindlich. Architektur inkrementell weiterentwickeln. Öffentliche Methoden isoliert per Unit-Test prüfen; private Methoden ausschließlich indirekt über öffentliches Verhalten. Wesentliche Entscheidungen und Konsequenzen: [Kapitel 9 – Architekturentscheidungen](09-architecture-decisions.md).
