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

- [Issue #175 – fachliche Ausarbeitung](https://github.com/waylapwong/minfactory/issues/175)

## 2.3 Technische Referenzen

- [Issue #176 – technische Ausarbeitung](https://github.com/waylapwong/minfactory/issues/176)
- [minAdvent – arc42](../../technical/minadvent/README.md)
- [Technische Teststrategie](../../technical/minadvent/08-crosscutting-concepts.md): Verifikation für v1.0.0 ausschließlich durch Unit-Tests mit Mocks.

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
