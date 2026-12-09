import type { SocketAck } from './models/socket-ack.js';

export const SOCKET_ACK_FIXTURES = {
  success: { success: true, data: { snapshot: 'current' } },
  rejected: { success: false, error: { code: 'INVALID_ARGUMENT', execution: 'not-executed' } },
  unknown: { success: false, error: { code: 'COMMAND_FAILED', execution: 'unknown' } },
} satisfies Record<string, SocketAck<unknown>>;
