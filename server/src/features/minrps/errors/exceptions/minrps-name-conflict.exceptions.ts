import { HttpStatus } from '@nestjs/common';
import { MinRpsErrorDto } from '../../models/dtos/minrps-error.dto.js';
import { MinRpsErrorCode } from '../error-codes/minrps-error-codes.js';

export class MinRpsNameConflictException extends MinRpsErrorDto {
  constructor(requestId: string) {
    super(
      {
        errorCode: MinRpsErrorCode.Game.NameConflict,
        requestId,
        statusCode: HttpStatus.CONFLICT,
      },
      HttpStatus.CONFLICT,
    );
  }
}
