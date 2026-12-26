import { IsIn, IsInt, IsUUID, Min } from 'class-validator';
import { MinRpsMove } from '../enums/minrps-move.enum.js';

export class MinRpsMatchPlayPayload {
  @IsUUID()
  public matchId: string;

  @IsIn([MinRpsMove.Rock, MinRpsMove.Paper, MinRpsMove.Scissors])
  public playerMove: MinRpsMove;

  @IsUUID()
  public encounterId!: string;

  @IsInt()
  @Min(1)
  public roundNumber!: number;

  @IsUUID()
  public correlationId!: string;
}
