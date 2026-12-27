import { MinRpsMove, MinRpsResult } from '../../../../core/generated';
import { MinRpsMatchPhase } from '../enums/minrps-match-phase.enum';

export class MinRpsMultiplayerViewModel {
  public canTakeHeroSeat!: boolean;
  public canTakeVillainSeat!: boolean;
  public canReleaseSeat!: boolean;
  public encounterId!: string;
  public gameId!: string;
  public heroHasSelectedMove!: boolean;
  public heroIsWinning!: boolean;
  public heroMove!: MinRpsMove;
  public heroName!: string;
  public isObserver!: boolean;
  public observerCount!: number;
  public phase!: MinRpsMatchPhase;
  public roundNumber!: number;
  public result!: MinRpsResult;
  public resultHistory: MinRpsResult[] = [];
  public villainHasSelectedMove!: boolean;
  public villainIsWinning!: boolean;
  public villainMove!: MinRpsMove;
  public villainName!: string;
}
