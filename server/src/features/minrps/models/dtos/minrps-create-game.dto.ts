import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class MinRpsCreateGameDto {
  @ApiProperty({ example: 'Lorem ipsum', maxLength: 64, minLength: 2, required: true })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(2)
  @MaxLength(64)
  public name!: string;
}
