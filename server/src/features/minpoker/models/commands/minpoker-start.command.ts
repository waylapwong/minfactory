import { IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class MinPokerStartCommand {
  @IsString()
  @IsNotEmpty()
  public matchId!: string;

  @IsString()
  @IsNotEmpty()
  public playerId!: string;

  @IsUUID()
  public correlationId!: string;
}
