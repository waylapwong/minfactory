import { MinPokerBetAction } from '../enums/minpoker-bet-action.enum';

export class MinPokerMatchBetActionCommand {
  public action: MinPokerBetAction = MinPokerBetAction.Fold;
  public handId: string = '';
  public matchId: string = '';
  public totalBet: number = 0;
  public turnId: number = 0;
}
