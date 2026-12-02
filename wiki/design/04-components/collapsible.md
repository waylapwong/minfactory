# Collapsible

`min-collapsible` zeigt Inhalte in einem einklappbaren Bereich. Verwende es, wenn optionale Inhalte die Seite übersichtlicher machen oder eine versehentliche Auswahl vermieden werden soll.

## Verwendung

Die Komponente verwendet benannte Content Projection für den Titel und projiziert beliebige Inhalte:

```html
<min-collapsible>
  <span collapsible-title>Gefahrenzone</span>
  <p>Optionale Hinweise oder Aktionen</p>
</min-collapsible>
```

Über `backgroundColor` lässt sich die Hintergrundfarbe festlegen. Unterstützt werden die minDesign-Farben `Color.White` (Standard), `Color.Blue`, `Color.Red`, `Color.Yellow` und `Color.Green`. Die Komponente verwendet dafür helle Flächenfarben, damit der Inhalt lesbar bleibt.

Der Bereich ist initial geschlossen. Die native `<details>`- und `<summary>`-Semantik unterstützt Tastaturbedienung und Assistenztechnologien; geschlossene Inhalte sind nicht sichtbar und nicht fokussierbar. Der Titel und der Aufklappindikator bleiben sichtbar.

Die Komponente verwendet die gemeinsame Card-Gestaltung und die Überschriftenkomponente. Inhalte und Aktionen bleiben in der verwendenden Komponente und enthalten keine Collapsible-spezifische Geschäftslogik.
