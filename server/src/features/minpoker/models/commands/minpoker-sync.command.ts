import { IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class MinPokerSyncCommand {
  @IsString()
  @IsNotEmpty()
  public matchId!: string;

  @IsUUID()
  public correlationId!: string;
}
