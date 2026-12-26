import { IsUUID } from 'class-validator';

export class MinRpsMatchSyncPayload {
  @IsUUID()
  public correlationId!: string;
}
