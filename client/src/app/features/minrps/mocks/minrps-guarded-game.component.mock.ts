import { Component } from '@angular/core';
import { CanLeaveGame } from '../../../shared/guards/leave-game.guard';

@Component({
  standalone: true,
  template: '',
})
export class GuardedGameComponent implements CanLeaveGame {
  public canDeactivate = vi.fn().mockReturnValue(false);
}
