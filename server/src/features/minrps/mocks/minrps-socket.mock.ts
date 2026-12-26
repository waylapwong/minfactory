export const MINRPS_SOCKET_MOCK = {
  id: 'test-socket',
  connected: true,
  data: {},
  rooms: new Set(['test-socket']),
  emit: vi.fn(),
  disconnect: vi.fn(),
  join: vi.fn(),
  leave: vi.fn(),
};
