import { IsIn, IsNotEmpty, IsString, IsUUID } from 'class-validator';
import { MinRpsMove } from '../enums/minrps-move.enum.js';

export class MinRpsMatchPlayPayload {
  @IsString()
  @IsNotEmpty()
  public matchId: string;

  @IsString()
  @IsNotEmpty()
  public playerId: string;

  @IsIn([MinRpsMove.Rock, MinRpsMove.Paper, MinRpsMove.Scissors])
  public playerMove: MinRpsMove;

  @IsUUID()
  public correlationId!: string;
}
