# 1. Einleitung

## Inhaltsverzeichnis

- [1.1 Ziel und Geltungsbereich](#11-ziel-und-geltungsbereich)
- [1.2 Zielgruppen](#12-zielgruppen)
- [1.3 Rollen](#13-rollen)
- [1.4 Abgrenzung](#14-abgrenzung)

## 1.1 Ziel und Geltungsbereich

minFactory ist eine browserbasierte Plattform für eigenständige Mini-Anwendungen (minApps). Unter dem Leitgedanken „Minimales Design, maximale Wirkung“ bietet sie nützliche Werkzeuge und Spiele mit geringem Einstiegsaufwand. minGames sind Spiele, minTools Werkzeuge. Die Plattform stellt gemeinsame Navigation, Katalog, Accounts, Zugriffsregeln und Standards bereit.

Diese SRS ist die übergreifende fachliche Spezifikation der minFactory-Plattform. Sie definiert die gemeinsamen fachlichen Anforderungen und verbindlichen Geschäftsregeln für alle minApps. Die jeweilige minApp-SRS ergänzt diese ausschließlich um ihre eigenen fachlichen Anforderungen und verweist auf gemeinsame Plattformanforderungen, statt sie erneut zu definieren. Plattformanforderungen gelten im jeweiligen fachlichen Geltungsbereich; ausdrücklich gekennzeichnete minApp-spezifische Abweichungen haben im jeweiligen Geltungsbereich Vorrang.

Die Spezifikation beschreibt den abgestimmten Soll-Zustand. Sie trifft keine Aussage über den vollständigen Lieferumfang einer einzelnen Version. Datenschutz und Informationssicherheit werden separat behandelt.

## 1.2 Zielgruppen

Die Plattform richtet sich an ein allgemeines Publikum ohne vorausgesetzte Fachkenntnisse. Es gibt keine allgemeine fachliche Alters- oder geografische Beschränkung; rechtliche und minApp-spezifische Anforderungen bleiben maßgeblich.

## 1.3 Rollen

| Rolle | Bedeutung                                                                                   |
| ----- | ------------------------------------------------------------------------------------------- |
| Guest | Nicht angemeldete Person oder angemeldeter Accountinhaber mit unbestätigter E-Mail-Adresse. |
| User  | Angemeldeter Accountinhaber mit bestätigter E-Mail-Adresse.                                 |
| Admin | Angemeldeter privilegierter Accountinhaber für Betrieb und Erprobung.                       |

Admin erbt User-Berechtigungen, User erbt Guest-Berechtigungen. Anmeldestatus und Plattformrolle sind getrennte Eigenschaften. minApp-Rollen und Ressourcenberechtigungen ergänzen die Plattformrolle, ersetzen sie aber nicht.

## 1.4 Abgrenzung

Die verbindlichen Anforderungen stehen in [Kapitel 3](03-specific-requirements.md), die Prüfgrundlage in [Kapitel 4](04-verification.md). Gestaltung und technische Realisierung sind Gegenstand von minDesign beziehungsweise arc42.
