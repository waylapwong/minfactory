export class MinPokerMatchPlayer {
  public id: string = '';
  public name: string = '';
  public seat: number = -1;
  public stack: number = 0;
  public connected: boolean = false;
  public allIn: boolean = false;
  public folded: boolean = false;
  public bet: number = 0;
  public handContribution: number = 0;

  constructor(init?: Partial<MinPokerMatchPlayer>) {
    if (init) {
      Object.assign(this, init);
    }
  }
}
