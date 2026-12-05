# Alert

`min-alert` zeigt dauerhafte Informationen, Erfolgsmeldungen, Warnungen und Fehler direkt im Inhalt einer Seite. Verwende es für relevante Hinweise, die sichtbar bleiben sollen, bis die umgebende minApp sie entfernt.

## Verwendung

```html
<min-alert variant="warning" title="Änderungen noch nicht gespeichert">
  <p>Speichere deine Eingaben, bevor du die Seite verlässt.</p>
  <a href="/help">Weitere Informationen</a>
</min-alert>
```

`variant` ist ein Signal-Input mit den Werten `info` (Standard), `success`, `warning` und `error`. Der optionale Signal-Input `title` ergänzt den projizierten Inhalt. Content Projection erlaubt Text, Links, Buttons und andere passende Inhalte.

## Darstellung und Barrierefreiheit

Jede Variante hat ein eigenes Status-Icon sowie eine dezente Hintergrundfarbe und einen passenden Rahmen. Text und interaktive Inhalte bleiben auch bei langen Zeilen responsiv lesbar. Das Icon ist dekorativ und wird vor Screenreadern verborgen; die Variante `error` verwendet die dringliche `alert`-Rolle, die übrigen Varianten die höfliche `status`-Rolle.

Die Komponente blendet sich nicht selbst aus und bietet keinen Schließen-Button. Ihre Sichtbarkeit und alle fachlichen Aktionen verwaltet die verwendende minApp. `min-alert` enthält keine minApp-spezifische Logik und ersetzt nicht `min-snackbar`, das für kurzlebige Meldungen mit eigenem Schließverhalten gedacht ist.
