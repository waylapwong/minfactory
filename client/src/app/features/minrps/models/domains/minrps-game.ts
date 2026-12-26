import { MinRpsResult } from '../../../../core/generated';
import { MinRpsPlayer } from './minrps-player';
import { MinRpsMatchPhase } from '../enums/minrps-match-phase.enum';

export class MinRpsGame {
  public createdAt: Date = new Date();
  public id: string = '';
  public encounterId: string = '';
  public phase: MinRpsMatchPhase = MinRpsMatchPhase.Waiting;
  public roundNumber: number = 0;
  public name: string = '';
  public observers: Map<string, MinRpsPlayer> = new Map<string, MinRpsPlayer>();
  public spectatorCount: number = 0;
  public player1: MinRpsPlayer = new MinRpsPlayer();
  public player2: MinRpsPlayer = new MinRpsPlayer();
  public playerCount: number = 0;
  public result: MinRpsResult = MinRpsResult.None;
  public resultHistory: MinRpsResult[] = [];

  constructor(init?: Partial<MinRpsGame>) {
    if (init) {
      Object.assign(this, init);
    }
  }

  public get observerCount(): number {
    return Math.max(this.observers.size, this.spectatorCount);
  }
}
