export const MINRPS_SOCKET_REPOSITORY_MOCK = {
  connect: vi.fn().mockName('connect'),
  disconnect: vi.fn().mockName('disconnect'),
  on: vi.fn().mockName('on'),
  off: vi.fn().mockName('off'),
  emit: vi.fn().mockName('emit'),
  sendCommand: vi.fn().mockName('sendCommand').mockResolvedValue({ status: 'success', correlationId: 'test-id' }),
};
