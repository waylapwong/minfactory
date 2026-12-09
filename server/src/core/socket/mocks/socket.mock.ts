export const SOCKET_MOCK = {
  data: {} as Record<string, unknown>,
  disconnect: vi.fn(),
  emit: vi.fn(),
  handshake: {
    auth: {} as Record<string, unknown>,
  },
  id: 'socket-test',
  nsp: {
    name: '/minrps',
  },
  rooms: new Set<string>(),
};
