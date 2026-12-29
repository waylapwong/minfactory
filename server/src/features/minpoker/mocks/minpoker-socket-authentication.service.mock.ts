export const MINPOKER_SOCKET_AUTHENTICATION_SERVICE_MOCK = {
  authorizeSocket: vi.fn().mockResolvedValue(null),
  initializeSocket: vi.fn().mockResolvedValue(null),
  updateContext: vi.fn().mockResolvedValue(undefined),
};
