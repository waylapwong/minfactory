import { NgClass } from '@angular/common';
import { Component, InputSignal, input } from '@angular/core';
import { MinRpsResult } from '../../../../core/generated';

@Component({
  selector: 'minrps-result-history',
  templateUrl: './minrps-result-history.component.html',
  imports: [NgClass],
})
export class MinRpsResultHistoryComponent {
  public resultHistory: InputSignal<MinRpsResult[]> = input<MinRpsResult[]>([]);
  public isObserver: InputSignal<boolean> = input(false);

  public getAriaLabel(state: MinRpsResult, index: number): string {
    const resultNumber: number = index + 1;

    switch (state) {
      case MinRpsResult.Player1:
        return `Ergebnis ${resultNumber}: ${this.isObserver() ? 'Sieg Spieler 1' : 'Sieg'}`;
      case MinRpsResult.Draw:
        return `Ergebnis ${resultNumber}: Unentschieden`;
      case MinRpsResult.Player2:
        return `Ergebnis ${resultNumber}: ${this.isObserver() ? 'Sieg Spieler 2' : 'Niederlage'}`;
      default:
        return `Ergebnis ${resultNumber}: Unbekannt`;
    }
  }

  public getResultText(state: MinRpsResult): string {
    if (!this.isObserver()) {
      return '';
    }

    switch (state) {
      case MinRpsResult.Player1:
        return '1';
      case MinRpsResult.Draw:
        return '-';
      case MinRpsResult.Player2:
        return '2';
      default:
        return '';
    }
  }

  public getStateCssClass(state: MinRpsResult): string {
    switch (state) {
      case MinRpsResult.Player1:
        return this.isObserver() ? 'bg-blue-300' : 'bg-green-300';
      case MinRpsResult.Draw:
        return 'bg-yellow-300';
      case MinRpsResult.Player2:
        return 'bg-red-300';
      default:
        return 'bg-gray-300';
    }
  }
}
