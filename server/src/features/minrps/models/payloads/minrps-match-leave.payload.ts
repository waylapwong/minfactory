import { IsNotEmpty, IsString } from 'class-validator';

export class MinRpsMatchLeavePayload {
  @IsString()
  @IsNotEmpty()
  public matchId: string;

  @IsString()
  @IsNotEmpty()
  public playerId: string;
}
