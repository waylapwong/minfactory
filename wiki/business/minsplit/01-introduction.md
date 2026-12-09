# 1. Einleitung

## Inhaltsverzeichnis

- [1.1 Ziel und Geltungsbereich](#11-ziel-und-geltungsbereich)
- [1.2 Zielgruppen](#12-zielgruppen)
- [1.3 Rollen](#13-rollen)
- [1.4 Abgrenzung](#14-abgrenzung)

## 1.1 Ziel und Geltungsbereich

minSplit verwaltet gemeinsame Euro-Ausgaben einer Gruppe und verteilt den verrechenbaren Anteil der gültigen Ausgaben ohne individuelle Beteiligungen oder Gewichtungen gleichmäßig. Nicht gleichmäßig teilbare Rest-Cent verbleiben beim jeweiligen Zahler. Beim unwiderruflichen Start der Abrechnung erstellt minSplit einen festen Zahlungsplan. Ausgleichszahlungen werden außerhalb von minSplit tatsächlich ausgeführt und anschließend innerhalb der Gruppe einzeln als erledigt markiert. minSplit überweist kein Geld.

Die Spezifikation beschreibt den abgestimmten Soll-Zustand. Sie trifft keine Aussage über den vollständigen Lieferumfang einer einzelnen Version oder den aktuellen Implementierungsstand. Der dokumentierte fachliche Geltungsbereich ist v1.0.0. Beträge werden fachlich in ganzen Cent betrachtet und in Euro angezeigt. Maßgeblich sind [Kapitel 3](03-specific-requirements.md) und die [Referenzen](02-references.md).

## 1.2 Zielgruppen

minSplit richtet sich an Personen, die gemeinsame Ausgaben einer Gruppe erfassen und abrechnen.

## 1.3 Rollen

| Rolle                    | Zugang                                        | Berechtigungen                                                                                                                                                                          |
| ------------------------ | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ersteller                | minFactory-User oder Admin                    | Eigene Gruppen erstellen/verwalten, Teilnehmer pflegen, Links erneuern, Status wechseln und Gruppen löschen; ist stets aktiver Teilnehmer                                         |
| Teilnehmer               | Gemeinsamer geheimer Gruppenlink ohne Account | Aktive Person in der Übersicht wählen; in `AKTIV` jede Ausgabe erfassen/stornieren; in `IN ABRECHNUNG` jede vorgeschlagene Zahlung bestätigen/stornieren; Chronik/Übersicht lesen |
| Nicht berechtigte Person | Kein gültiger Link und kein Eigentümerrecht   | Kein Zugriff                                                                                                                                                                      |

Die ausgewählte handelnde Person ist eine Selbstauskunft, kein Identitätsbeweis und keine Berechtigung zur Gruppenadministration. Ein Linkinhaber darf grundsätzlich unter jeder auswählbaren aktiven Person handeln. Administrative Vorgänge erfordern stets den authentifizierten Ersteller.

## 1.4 Abgrenzung

Die Anwendung ist minimalistisch und mobile-first gestaltet und bietet verständliche Leer-, Fehler- und Ladezustände. Innerhalb einer Gruppe stehen Übersicht, Chronik und Teilnehmer zur Verfügung; ausschließlich dem Ersteller zusätzlich Einstellungen. Die öffentliche Übersicht beginnt mit der lokal gemerkten, jederzeit wechselbaren Auswahl einer aktiven handelnden Person.

Kein Ausgaben-Editor (stattdessen Storno/Neuanlage), keine Teilzahlungen, keine Gewichte, Kategorien, Belegfotos, Bank- oder Zahlungsanbindung, kein PDF-/CSV-Export und keine Echtzeitverbindung. Änderungen anderer Personen werden beim erneuten Laden sichtbar.

Die Gruppenphasen sind produktspezifisch und in [Kapitel 3](03-specific-requirements.md#314-zustände-und-erlaubte-aktionen) definiert. Die verbindlichen Anforderungen stehen in [Kapitel 3](03-specific-requirements.md), die Prüfgrundlage in [Kapitel 4](04-verification.md). Gestaltung und technische Realisierung sind Gegenstand von minDesign beziehungsweise arc42.
