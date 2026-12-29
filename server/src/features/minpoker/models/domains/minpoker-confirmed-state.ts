export class MinPokerConfirmedState {
  public activeTimeMs: number = 0;
  public blindLevel: number = 1;
  public completedHands: number = 0;
  public dealerSeat: number | null = null;
  public dealerDraw: Array<{
    participantId: string;
    seat: number;
    card: string;
    round: number;
    isDealer: boolean;
  }> = [];
  public players: Array<{
    participantId: string;
    seat: number;
    stack: number;
    placement: number | null;
    exitReason: string | null;
  }> = [];
  public removedChips: number = 0;
  public schemaVersion: number = 1;

  constructor(init?: Partial<MinPokerConfirmedState>) {
    if (init) {
      Object.assign(this, init);
    }
  }
}
