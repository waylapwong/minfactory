export const MINPOKER_SOCKET_REPOSITORY_MOCK = {
  connect: vi.fn().mockName('connect'),
  disconnect: vi.fn().mockName('disconnect'),
  emit: vi.fn().mockName('emit'),
  sendCommand: vi.fn().mockName('sendCommand').mockResolvedValue({ status: 'success', correlationId: 'test-id' }),
  off: vi.fn().mockName('off'),
  on: vi.fn().mockName('on'),
  ioSocket: { auth: {} as Record<string, unknown> },
};
