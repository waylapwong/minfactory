import { HttpStatus } from '@nestjs/common';
import { MinRpsErrorDto } from '../../models/dtos/minrps-error.dto.js';
import { MinRpsErrorCode } from '../error-codes/minrps-error-codes.js';

export class MinRpsGameNotEmptyException extends MinRpsErrorDto {
  constructor(gameId: string, requestId: string) {
    super(
      {
        errorCode: MinRpsErrorCode.Game.NotEmpty,
        requestId,
        statusCode: HttpStatus.CONFLICT,
        properties: { gameId },
      },
      HttpStatus.CONFLICT,
    );
  }
}
