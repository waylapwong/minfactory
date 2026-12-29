import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { MinFactoryNameValidator } from '../../../../shared/validators/minfactory-name.validator.js';

export class MinPokerCreateGameDto {
  @ApiProperty({ example: 'Test Name', maxLength: 64, minLength: 1, required: true })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1)
  @MaxLength(64)
  @Matches(MinFactoryNameValidator.pattern)
  public name!: string;
}
