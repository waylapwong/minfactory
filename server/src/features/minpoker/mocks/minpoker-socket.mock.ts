export const MINPOKER_SOCKET_MOCK = {
  id: 'test-socket',
  data: {},
  disconnect: vi.fn(),
  emit: vi.fn(),
  join: vi.fn(),
  leave: vi.fn(),
  handshake: {
    auth: {},
    headers: {
      authorization: 'Bearer valid-token',
    },
  },
  nsp: {
    name: '/minpoker',
  },
  rooms: new Set<string>(),
};
