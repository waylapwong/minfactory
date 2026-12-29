export class MinPokerMatchPlayer {
  public id: string = '';
  public name: string = '';
  public seat: number = -1;
  public stack: number = 0;
  public connected: boolean = false;

  constructor(init?: Partial<MinPokerMatchPlayer>) {
    if (init) {
      Object.assign(this, init);
    }
  }
}
