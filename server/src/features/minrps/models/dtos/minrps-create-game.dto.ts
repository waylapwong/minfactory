import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class MinRpsCreateGameDto {
  @ApiProperty({ example: 'Lorem ipsum', maxLength: 64, minLength: 2, required: true })
  @IsString()
  @MinLength(2)
  @MaxLength(64)
  public name!: string;
}
