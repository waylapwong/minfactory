import {
  ArgumentsHost,
  BadRequestException,
  Catch,
  ConflictException,
  ExceptionFilter,
  ForbiddenException,
  HttpException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { isUUID } from 'class-validator';
import { Socket } from 'socket.io';
import { LoggerService } from '../../logging/services/logger.service.js';
import type { SocketAck } from '../models/socket-ack.js';

@Catch()
export class SocketAckExceptionFilter implements ExceptionFilter {
  private readonly logger: LoggerService = new LoggerService(SocketAckExceptionFilter.name);

  public catch(exception: unknown, host: ArgumentsHost): void {
    const client: Socket = host.switchToWs().getClient<Socket>();
    const payload: unknown = host.getArgByIndex(1);
    const correlationId: string =
      typeof payload === 'object' &&
      payload !== null &&
      'correlationId' in payload &&
      typeof payload.correlationId === 'string' &&
      isUUID(payload.correlationId)
        ? payload.correlationId
        : '';
    const error: { code: string; execution: 'not-executed' | 'unknown' } = this.toSocketError(exception);
    const response: SocketAck<never> = { success: false, error };
    const acknowledgement: ((ack: SocketAck<never>) => void) | undefined = host.getArgByIndex(2);

    this.logger.error(`Socket command failed with ${error.code}`, correlationId);

    if (acknowledgement) {
      acknowledgement(response);
      return;
    }

    client.emit('exception', response);
  }

  private toSocketError(exception: unknown): { code: string; execution: 'not-executed' | 'unknown' } {
    const minRpsErrorCode: string | null = this.getMinRpsErrorCode(exception);
    if (minRpsErrorCode) {
      return {
        code: minRpsErrorCode,
        execution: 'not-executed',
      };
    }
    if (exception instanceof UnauthorizedException) {
      return { code: 'UNAUTHENTICATED', execution: 'not-executed' };
    }
    if (exception instanceof ForbiddenException) {
      return { code: 'FORBIDDEN', execution: 'not-executed' };
    }
    if (exception instanceof BadRequestException && this.isValidationFailure(exception)) {
      return { code: 'INVALID_ARGUMENT', execution: 'not-executed' };
    }
    if (exception instanceof NotFoundException) {
      return { code: 'NOT_FOUND', execution: 'unknown' };
    }
    if (exception instanceof ConflictException) {
      return { code: 'CONFLICT', execution: 'unknown' };
    }
    if (exception instanceof HttpException) {
      return { code: 'COMMAND_FAILED', execution: 'unknown' };
    }

    return { code: 'INTERNAL_ERROR', execution: 'unknown' };
  }

  private isValidationFailure(exception: BadRequestException): boolean {
    const response: string | object = exception.getResponse();
    return (
      typeof response === 'object' && response !== null && 'message' in response && Array.isArray(response.message)
    );
  }

  private getMinRpsErrorCode(exception: unknown): string | null {
    if (!(exception instanceof HttpException)) {
      return null;
    }

    const response: string | object = exception.getResponse();
    if (typeof response !== 'object' || response === null || !('message' in response)) {
      return null;
    }

    const message: unknown = response.message;
    return typeof message === 'string' && /^MINRPS_[A-Z0-9_]+$/.test(message) ? message : null;
  }
}
