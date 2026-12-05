# Tabs

`min-tabs` teilt zusammengehörige Inhalte in auswählbare Bereiche auf. Die Auswahl bleibt lokaler Komponentenstatus und verändert die URL nicht. Alle Panel-Templates bleiben instanziiert; inaktive Panels sind verborgen und aus der Fokusreihenfolge entfernt.

## Verwendung

`TabsComponent` und `TabDirective` importieren. Jedes `ng-template[minTab]` definiert ein Tab-Panel:

```html
<min-tabs ariaLabel="Profile settings">
  <ng-template minTab label="Profile">Profile content</ng-template>
  <ng-template minTab label="Security" icon="🔒">Security content</ng-template>
  <ng-template minTab label="Billing" [disabled]="isBillingDisabled">Billing content</ng-template>
</min-tabs>
```

## API und Verhalten

- `ariaLabel` benennt die Tab-Navigation und ist standardmäßig `Tabs`.
- `label` ist die sichtbare Beschriftung des Tabs.
- `icon` ist ein optionales Textsymbol und wird für assistive Technologien verborgen.
- `disabled` verhindert die Auswahl des Tabs; standardmäßig ist der Tab aktiviert.
- Der erste aktivierte Tab ist anfangs ausgewählt. Sind alle Tabs deaktiviert, wird kein Panel angezeigt.
- Pfeiltasten wechseln zwischen aktivierten Tabs; `Home` und `End` wählen den ersten beziehungsweise letzten aktivierten Tab.
- Panels verwenden `role="tabpanel"`, bleiben für den Zustandserhalt instanziiert und sind inaktiv verborgen sowie inert.
- Tabs haben gleiche Mindestbreite, umbrechen nicht und können bei Platzmangel horizontal gescrollt werden.
