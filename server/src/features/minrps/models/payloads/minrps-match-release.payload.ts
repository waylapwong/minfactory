import { IsUUID } from 'class-validator';

export class MinRpsMatchReleasePayload {
  @IsUUID()
  public correlationId!: string;
}
