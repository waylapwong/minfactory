import { MinRpsMove } from '../../../../core/generated';

export class MinRpsMatchPlayPayload {
  public matchId!: string;
  public playerMove!: MinRpsMove;
  public encounterId!: string;
  public roundNumber!: number;
}
