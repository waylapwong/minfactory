import { IsUUID } from 'class-validator';

export class MinRpsMatchJoinPayload {
  @IsUUID()
  public matchId!: string;

  @IsUUID()
  public correlationId!: string;
}
