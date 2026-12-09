import { ApiProperty } from '@nestjs/swagger';
import { IsString, Validate } from 'class-validator';
import { MinRpsNameValidator } from './minrps-name.validator.js';

export class MinRpsCreateGameDto {
  @ApiProperty({ example: 'Lorem ipsum', maxLength: 64, minLength: 2, required: true })
  @IsString()
  @Validate(MinRpsNameValidator)
  public name!: string;
}
