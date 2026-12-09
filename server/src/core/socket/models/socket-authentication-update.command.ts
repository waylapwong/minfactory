import { IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

export class SocketAuthenticationUpdateCommand {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  public idToken!: string | null;

  @IsUUID()
  public correlationId!: string;
}
