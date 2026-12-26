export const MINRPS_REMOTE_SOCKET_EMIT_MOCK = vi.fn();
export const MINRPS_REMOTE_SOCKET_MOCK = {
  id: 'remote-socket',
  data: { playerId: 'remote-player' },
  emit: MINRPS_REMOTE_SOCKET_EMIT_MOCK,
  disconnect: vi.fn(),
};
export const MINRPS_SERVER_FETCH_SOCKETS_MOCK = vi.fn().mockResolvedValue([MINRPS_REMOTE_SOCKET_MOCK]);

export const MINRPS_SERVER_MOCK = {
  in: vi.fn().mockReturnValue({
    fetchSockets: MINRPS_SERVER_FETCH_SOCKETS_MOCK,
  }),
};
