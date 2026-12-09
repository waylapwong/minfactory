const eventHandlers: Map<string, (...args: string[]) => void> = new Map<string, (...args: string[]) => void>();

export const SOCKET_CLIENT_MOCK = {
  connect: vi.fn(),
  disconnect: vi.fn(),
  ioSocket: {
    auth: {} as Record<string, unknown>,
    connected: true,
    emitWithAck: vi.fn().mockResolvedValue({ success: true }),
    timeout: vi.fn(),
  },
  off: vi.fn((event: string) => {
    eventHandlers.delete(event);
  }),
  on: vi.fn((event: string, handler: (...args: string[]) => void) => {
    eventHandlers.set(event, handler);
  }),
  trigger: (event: string, ...args: string[]): void => {
    eventHandlers.get(event)?.(...args);
  },
};

SOCKET_CLIENT_MOCK.ioSocket.timeout.mockReturnValue({
  emitWithAck: SOCKET_CLIENT_MOCK.ioSocket.emitWithAck,
});

export function resetSocketClientMock(): void {
  vi.clearAllMocks();
  eventHandlers.clear();
  SOCKET_CLIENT_MOCK.ioSocket.auth = {};
  SOCKET_CLIENT_MOCK.ioSocket.connected = true;
  SOCKET_CLIENT_MOCK.ioSocket.emitWithAck.mockResolvedValue({ success: true });
}
