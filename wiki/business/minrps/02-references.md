# 2. Referenzen

## Inhaltsverzeichnis

- [2.1 Normative und projektinterne Grundlagen](#21-normative-und-projektinterne-grundlagen)
- [2.2 Produktspezifische Grundlagen](#22-produktspezifische-grundlagen)
- [2.3 Technische Referenzen](#23-technische-referenzen)
- [2.4 Übergreifende Anforderungen](#24-übergreifende-anforderungen)

## 2.1 Normative und projektinterne Grundlagen

- [ISO/IEC/IEEE 29148 – Requirements engineering](https://www.iso.org/standard/72089.html): Bezugsrahmen der SRS-Struktur.
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/): Qualitätsziel gemäß Plattform-SRS.
- [Dokumentationskonventionen](../../../AGENTS.md#dokumentation)
- [minDesign](../../design/README.md): gemeinsame Gestaltungsgrundlagen.
- [minFactory – übergreifende SRS](../minfactory/README.md): gemeinsame fachliche Anforderungen.

## 2.2 Produktspezifische Grundlagen

- [Issue #328 – fachliche Ausarbeitung des Soll-Zustands](https://github.com/waylapwong/minfactory/issues/328)
- [Issue #174 – frühere Dokumentation des Ist-Zustands](https://github.com/waylapwong/minfactory/issues/174) (historische Referenz, nicht verbindlich für den Soll-Zustand)

## 2.3 Technische Referenzen

- [minRPS – arc42](../../technical/minrps/README.md)
- [minFactory – arc42](../../technical/minfactory/README.md)
- [minRPS – Frontend](../../../client/src/app/features/minrps)
- [minRPS – Backend](../../../server/src/features/minrps)

Technische Referenzen beschreiben keine zusätzlichen fachlichen Funktionszusagen.

## 2.4 Übergreifende Anforderungen

Die [Plattformanforderungen](../minfactory/03-specific-requirements.md) gelten zusätzlich zu dieser minApp-SRS. Insbesondere:

- [Rollen und Zugriff](../minfactory/03-specific-requirements.md#32-rollen-und-zugriff)
- [minApp-Lebenszyklus und Versionierung](../minfactory/03-specific-requirements.md#33-minapp-lebenszyklus-und-versionierung)
- [Anmeldung und Abmeldung](../minfactory/03-specific-requirements.md#35-anmeldung-und-abmeldung)
- [Benutzerprofil](../minfactory/03-specific-requirements.md#36-benutzerprofil)
- [Accountlöschung und Datenlebenszyklus](../minfactory/03-specific-requirements.md#38-accountlöschung-und-datenlebenszyklus)
- [Navigation und Plattformstruktur](../minfactory/03-specific-requirements.md#39-navigation-und-plattformstruktur)
- [Fehlerbehandlung und Datenkonsistenz](../minfactory/03-specific-requirements.md#311-fehlerbehandlung-und-datenkonsistenz)
- [Qualitätsanforderungen](../minfactory/03-specific-requirements.md#312-qualitätsanforderungen)

Diese Spezifikation konkretisiert ausschließlich minApp-spezifische Regeln. Datenschutz und Informationssicherheit werden in der Plattform-SRS separat behandelt.
