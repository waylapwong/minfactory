import { IsIn, IsUUID } from 'class-validator';

export class MinRpsMatchSeatPayload {
  @IsIn([1, 2])
  public seat!: 1 | 2;

  @IsUUID()
  public correlationId!: string;
}
