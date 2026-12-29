export class MinPokerPlayer {
  public allIn: boolean = false;
  public acted: boolean = false;
  public bet: number = 0;
  public hasChecked: boolean = false;
  public folded: boolean = false;
  public handContribution: number = 0;
  public hand: string[] = [];
  public id: string = '';
  public lastActedBet: number = 0;
  public name: string = '';
  public principalKey: string = '';
  public seat: number = -1;
  public stack: number = 0;
  public exitReason: string | null = null;

  constructor(init?: Partial<MinPokerPlayer>) {
    if (init) {
      Object.assign(this, init);
    }
  }
}
