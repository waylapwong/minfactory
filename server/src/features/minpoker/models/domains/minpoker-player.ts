export class MinPokerPlayer {
  public allIn: boolean = false;
  public bet: number = 0;
  public hand: string[] = [];
  public id: string = '';
  public name: string = '';
  public principalKey: string = '';
  public seat: number = -1;
  public stack: number = 0;

  constructor(init?: Partial<MinPokerPlayer>) {
    if (init) {
      Object.assign(this, init);
    }
  }
}
