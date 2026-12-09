import { IsIn, IsNotEmpty, IsString, IsUUID, MaxLength } from 'class-validator';

export class MinRpsMatchSeatPayload {
  @IsString()
  @IsNotEmpty()
  public matchId: string;

  @IsString()
  @IsNotEmpty()
  public playerId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(16)
  public playerName: string;

  @IsIn([1, 2])
  public seat: 1 | 2;

  @IsUUID()
  public correlationId!: string;
}
