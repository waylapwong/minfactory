import { IsEnum, IsInt, IsNotEmpty, IsString, IsUUID, Min } from 'class-validator';
import { MinPokerBetAction } from '../enums/minpoker-bet-action.enum.js';

export class MinPokerBetActionCommand {
  @IsEnum(MinPokerBetAction)
  public action!: MinPokerBetAction;

  @IsUUID()
  public correlationId!: string;

  @IsString()
  @IsNotEmpty()
  public handId!: string;

  @IsString()
  @IsNotEmpty()
  public matchId!: string;

  @IsInt()
  @Min(0)
  public totalBet!: number;

  @IsInt()
  @Min(1)
  public turnId!: number;
}
