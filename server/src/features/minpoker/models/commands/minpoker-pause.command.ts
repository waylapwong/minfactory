import { IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class MinPokerPauseCommand {
  @IsString()
  @IsNotEmpty()
  public matchId!: string;

  @IsUUID()
  public correlationId!: string;
}
