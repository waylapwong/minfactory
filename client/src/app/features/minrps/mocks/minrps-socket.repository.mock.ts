export const MINRPS_SOCKET_REPOSITORY_MOCK = {
  ioSocket: {
    on: vi.fn().mockName('socket.on'),
    off: vi.fn().mockName('socket.off'),
  },
  sendCommand: vi.fn().mockName('sendCommand').mockResolvedValue({
    status: 'unknown',
    correlationId: 'test-id',
    reason: 'transport',
  }),
};
