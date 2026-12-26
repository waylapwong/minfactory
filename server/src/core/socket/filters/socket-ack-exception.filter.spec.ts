import { BadRequestException, ConflictException, ForbiddenException, HttpException, HttpStatus } from '@nestjs/common';
import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host';
import { SOCKET_ACK_FIXTURES } from '../socket-ack.fixtures.js';
import { SocketAckExceptionFilter } from './socket-ack-exception.filter.js';

describe('SocketAckExceptionFilter', () => {
  let filter: SocketAckExceptionFilter;

  beforeEach(() => {
    filter = new SocketAckExceptionFilter();
  });

  it('should return stable validation errors as explicit rejections', () => {
    const acknowledgements: unknown[] = [];
    const host: ExecutionContextHost = new ExecutionContextHost([
      {},
      { correlationId: '00000000-0000-4000-8000-000000000001' },
      (response: unknown) => acknowledgements.push(response),
    ]);

    filter.catch(
      new BadRequestException({
        statusCode: HttpStatus.BAD_REQUEST,
        message: ['property is invalid'],
        error: 'Bad Request',
      }),
      host,
    );

    expect(acknowledgements).toEqual([SOCKET_ACK_FIXTURES.rejected]);
  });

  it('should mark authorization failures as not executed', () => {
    const acknowledgements: unknown[] = [];
    const host: ExecutionContextHost = new ExecutionContextHost([
      {},
      { correlationId: '00000000-0000-4000-8000-000000000001' },
      (response: unknown) => acknowledgements.push(response),
    ]);

    filter.catch(new ForbiddenException(), host);

    expect(acknowledgements).toEqual([{ success: false, error: { code: 'FORBIDDEN', execution: 'not-executed' } }]);
  });

  it('should preserve safe minRPS domain error codes in the acknowledgement', () => {
    const acknowledgements: unknown[] = [];
    const host: ExecutionContextHost = new ExecutionContextHost([
      {},
      { correlationId: '00000000-0000-4000-8000-000000000001' },
      (response: unknown) => acknowledgements.push(response),
    ]);

    filter.catch(new ConflictException('MINRPS_SEAT_OCCUPIED'), host);

    expect(acknowledgements).toEqual([
      { success: false, error: { code: 'MINRPS_SEAT_OCCUPIED', execution: 'not-executed' } },
    ]);
  });

  it('should keep unclassified server errors unknown and omit exception details', () => {
    const acknowledgements: unknown[] = [];
    const host: ExecutionContextHost = new ExecutionContextHost([
      {},
      { correlationId: '00000000-0000-4000-8000-000000000001' },
      (response: unknown) => acknowledgements.push(response),
    ]);

    filter.catch(new HttpException('sensitive detail', HttpStatus.BAD_GATEWAY), host);

    expect(acknowledgements).toEqual([SOCKET_ACK_FIXTURES.unknown]);
  });
});
