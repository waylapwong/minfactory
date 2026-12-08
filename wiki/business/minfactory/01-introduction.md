# 1. Einleitung

## Inhaltsverzeichnis

- [Ziel und Geltungsbereich](#ziel-und-geltungsbereich)
- [Zielgruppen](#zielgruppen)
- [Rollen](#rollen)
- [Abgrenzung](#abgrenzung)

## Ziel und Geltungsbereich

minFactory ist eine browserbasierte Plattform für eigenständige Mini-Anwendungen (minApps). Unter dem Leitgedanken „Minimales Design, maximale Wirkung“ bietet sie nützliche Werkzeuge und Spiele mit geringem Einstiegsaufwand. minGames sind Spiele, minTools Werkzeuge. Die Plattform stellt gemeinsame Navigation, Katalog, Accounts, Zugriffsregeln und Standards bereit; fachliche Besonderheiten stehen in den jeweiligen minApp-Spezifikationen.

Die Spezifikation beschreibt den abgestimmten Soll-Zustand. Sie trifft keine Aussage über den vollständigen Lieferumfang einer einzelnen Version. Datenschutz und Informationssicherheit werden separat behandelt.

## Zielgruppen

Die Plattform richtet sich an ein allgemeines Publikum ohne vorausgesetzte Fachkenntnisse. Es gibt keine allgemeine fachliche Alters- oder geografische Beschränkung; rechtliche und minApp-spezifische Anforderungen bleiben maßgeblich.

## Rollen

| Rolle | Bedeutung |
| --- | --- |
| Guest | Nicht angemeldete Person oder angemeldeter Accountinhaber mit unbestätigter E-Mail-Adresse. |
| User | Angemeldeter Accountinhaber mit bestätigter E-Mail-Adresse. |
| Admin | Angemeldeter privilegierter Accountinhaber für Betrieb und Erprobung. |

Admin erbt User-Berechtigungen, User erbt Guest-Berechtigungen. Anmeldestatus und Plattformrolle sind getrennte Eigenschaften. minApp-Rollen und Ressourcenberechtigungen ergänzen die Plattformrolle, ersetzen sie aber nicht.

## Abgrenzung

Die verbindlichen Anforderungen stehen in [Kapitel 3](03-specific-requirements.md), die Prüfgrundlage in [Kapitel 4](04-verification.md). Gestaltung und technische Realisierung sind Gegenstand von minDesign beziehungsweise arc42.
