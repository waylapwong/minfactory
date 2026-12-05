# Tabs

`min-tabs` teilt zusammengehörige Inhalte in auswählbare Bereiche auf. Die Auswahl bleibt lokaler Komponentenstatus und verändert die URL nicht. Alle Panel-Templates bleiben instanziiert; inaktive Panels sind verborgen und aus der Fokusreihenfolge entfernt.

## Verwendung

`TabsComponent` und `TabDirective` importieren. Jedes `ng-template[minTab]` definiert ein Tab-Panel:

```html
<min-tabs ariaLabel="Profile settings">
  <ng-template minTab label="Profile">Profile content</ng-template>
  <ng-template minTab label="Security" icon="🔒">Security content</ng-template>
  <ng-template minTab label="Billing" [disabled]="isBillingDisabled"
    >Billing content</ng-template
  >
</min-tabs>
```

Für ein individuelles Tab-Label wird eine Template-Referenz übergeben. Das erforderliche `label` bleibt der zugängliche Name:

```html
<ng-template #profileLabel><min-logo>Profile</min-logo></ng-template>

<min-tabs ariaLabel="Profile settings">
  <ng-template minTab label="Profile" [labelTemplate]="profileLabel"
    >Profile content</ng-template
  >
</min-tabs>
```

Für `<min-logo>` muss zusätzlich `LogoComponent` importiert werden.

## API und Verhalten

- `ariaLabel` benennt die Tab-Navigation und ist standardmäßig `Tabs`.
- `label` ist die zugängliche Beschriftung und der sichtbare Fallback-Text des Tabs.
- `labelTemplate` ersetzt den sichtbaren Fallback-Text und ein optionales `icon` durch eine individuelle Template-Vorlage.
- `icon` ist ein optionales Textsymbol und wird für assistive Technologien verborgen.
- `disabled` verhindert die Auswahl des Tabs; standardmäßig ist der Tab aktiviert.
- Der erste aktivierte Tab ist anfangs ausgewählt. Sind alle Tabs deaktiviert, wird kein Panel angezeigt.
- Pfeiltasten wechseln zwischen aktivierten Tabs; `Home` und `End` wählen den ersten beziehungsweise letzten aktivierten Tab.
- Panels verwenden `role="tabpanel"`, bleiben für den Zustandserhalt instanziiert und sind inaktiv verborgen sowie inert.
- Tabs sind gleich breit, haben eine schwarze Kontur und abgerundete obere Ecken. Inaktive Tabs sind grau hinterlegt.
- Der aktive Tab ist hell hinterlegt und hat eine offene Unterkante, die optisch in das Panel übergeht.
- Tabs umbrechen nicht und können bei Platzmangel horizontal gescrollt werden.
