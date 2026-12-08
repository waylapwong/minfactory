import { IsNotEmpty, IsString } from 'class-validator';

export class MinRpsMatchJoinPayload {
  @IsString()
  @IsNotEmpty()
  public matchId!: string;

  @IsString()
  @IsNotEmpty()
  public playerId!: string;
}
