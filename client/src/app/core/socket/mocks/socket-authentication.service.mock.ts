export const SOCKET_AUTHENTICATION_SERVICE_MOCK = {
  connect: vi.fn().mockName('connect').mockResolvedValue(undefined),
  disconnect: vi.fn().mockName('disconnect'),
};
