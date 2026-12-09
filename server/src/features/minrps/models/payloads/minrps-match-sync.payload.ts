import { IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class MinRpsMatchSyncPayload {
  @IsString()
  @IsNotEmpty()
  public matchId!: string;

  @IsUUID()
  public correlationId!: string;
}
