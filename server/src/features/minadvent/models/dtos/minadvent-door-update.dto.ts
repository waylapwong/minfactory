import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsString, Min } from 'class-validator';

export class MinAdventDoorUpdateDto {
  @ApiProperty({ maxLength: 512 })
  @IsString()
  public text!: string;

  @ApiProperty({ minimum: 1 })
  @IsInt()
  @Min(1)
  public expectedVersion!: number;
}
