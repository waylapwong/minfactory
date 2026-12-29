import type { Mock } from 'vitest';

interface MinPokerSocketMock {
  connected: boolean;
  data: {
    accountId?: string;
    guestCredentialId?: string;
    guestPrincipalKey?: string;
    matchId?: string;
    participantId?: string;
    principalKey?: string;
  };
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
  const socket: MinPokerSocketMock = {
    connected: true,
    data: {},
    disconnect: vi.fn(),
    emit: vi.fn(),
    handshake: {
      auth: {},
      headers: { authorization: 'Bearer valid-token' },
    },
    id,
    join: vi.fn((roomName: string) => {
      socket.rooms.add(roomName);
    }),
    leave: vi.fn((roomName: string) => {
      socket.rooms.delete(roomName);
    }),
    nsp: { name: '/minpoker' },
    rooms: new Set<string>(),
  };
  return socket;
}

export const MINPOKER_SOCKET_MOCK = createMinPokerSocketMock();
