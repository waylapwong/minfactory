import type { Mock } from 'vitest';

interface MinPokerSocketMock {
  data: { playerId?: string };
  disconnect: Mock;
  emit: Mock;
  handshake: {
    auth: Record<string, unknown>;
    headers: Record<string, string>;
  };
  id: string;
  join: Mock;
  leave: Mock;
  nsp: { name: string };
  rooms: Set<string>;
}

export function createMinPokerSocketMock(id: string = 'test-socket'): MinPokerSocketMock {
  return {
    data: {},
    disconnect: vi.fn(),
    emit: vi.fn(),
    handshake: {
      auth: {},
      headers: { authorization: 'Bearer valid-token' },
    },
    id,
    join: vi.fn(),
    leave: vi.fn(),
    nsp: { name: '/minpoker' },
    rooms: new Set<string>(),
  };
}

export const MINPOKER_SOCKET_MOCK = createMinPokerSocketMock();
