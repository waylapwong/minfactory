export const SOCKET_ACK_TIMEOUT_MS: number = 10_000;

export type SocketAck<T = unknown> =
  | { success: true; data?: T }
  | {
      success: false;
      error: {
        code: string;
        execution: 'not-executed' | 'unknown';
      };
    };

export type SocketCommandOutcome =
  | { status: 'success'; correlationId: string; data?: unknown }
  | { status: 'rejected'; correlationId: string; code: string }
  | {
      status: 'unknown';
      correlationId: string;
      reason: 'timeout' | 'transport' | 'invalid-ack' | 'server';
      code?: string;
    };

export interface SocketAckTransport {
  connected: boolean;
  timeout(timeoutMs: number): {
    emitWithAck(event: string, command: object): Promise<unknown>;
  };
}

export async function sendSocketCommand(
  socket: SocketAckTransport,
  event: string,
  command: object,
): Promise<SocketCommandOutcome> {
  const correlationId: string = globalThis.crypto.randomUUID();

  if (!socket.connected) {
    return { status: 'unknown', correlationId, reason: 'transport' };
  }

  try {
    const response: unknown = await socket.timeout(SOCKET_ACK_TIMEOUT_MS).emitWithAck(event, {
      ...command,
      correlationId,
    });

    if (!isSocketAck(response)) {
      return { status: 'unknown', correlationId, reason: 'invalid-ack' };
    }

    if (response.success) {
      return { status: 'success', correlationId, data: response.data };
    }

    if (response.error.execution === 'not-executed') {
      return { status: 'rejected', correlationId, code: response.error.code };
    }

    return { status: 'unknown', correlationId, reason: 'server', code: response.error.code };
  } catch (error: unknown) {
    const reason: 'timeout' | 'transport' =
      error instanceof Error && error.message === 'operation has timed out' ? 'timeout' : 'transport';
    return { status: 'unknown', correlationId, reason };
  }
}

function isSocketAck(value: unknown): value is SocketAck {
  if (typeof value !== 'object' || value === null || !('success' in value)) {
    return false;
  }

  if (value.success === true) {
    return !('data' in value) || value.data !== undefined;
  }

  if (value.success !== false || !('error' in value) || typeof value.error !== 'object' || value.error === null) {
    return false;
  }

  return (
    'code' in value.error &&
    typeof value.error.code === 'string' &&
    value.error.code.length > 0 &&
    'execution' in value.error &&
    (value.error.execution === 'not-executed' || value.error.execution === 'unknown')
  );
}
