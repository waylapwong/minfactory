import { IsInt, IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class MinPokerSeatCommand {
  @IsString()
  @IsNotEmpty()
  public matchId!: string;

  @IsString()
  @IsNotEmpty()
  public playerId!: string;

  @IsUUID()
  public correlationId!: string;

  @IsInt()
  public seat!: number;
}
