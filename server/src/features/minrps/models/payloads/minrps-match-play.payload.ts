import { IsIn, IsUUID } from 'class-validator';
import { MinRpsMove } from '../enums/minrps-move.enum.js';

export class MinRpsMatchPlayPayload {
  @IsUUID()
  public matchId: string;

  @IsIn([MinRpsMove.Rock, MinRpsMove.Paper, MinRpsMove.Scissors])
  public playerMove: MinRpsMove;

  @IsUUID()
  public correlationId!: string;
}
