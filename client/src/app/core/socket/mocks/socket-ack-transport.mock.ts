import type { SocketAckTransport } from '../socket-ack';

export const SOCKET_ACK_EMIT_WITH_ACK_MOCK = vi.fn().mockResolvedValue(undefined);
export const SOCKET_ACK_TIMEOUT_MOCK = vi.fn(() => ({
  emitWithAck: SOCKET_ACK_EMIT_WITH_ACK_MOCK,
}));

export const SOCKET_ACK_TRANSPORT_MOCK: SocketAckTransport = {
  connected: true,
  timeout: SOCKET_ACK_TIMEOUT_MOCK,
};

export function resetSocketAckTransportMock(): void {
  SOCKET_ACK_TRANSPORT_MOCK.connected = true;
  vi.clearAllMocks();
  vi.mocked(SOCKET_ACK_TIMEOUT_MOCK).mockReturnValue({
    emitWithAck: SOCKET_ACK_EMIT_WITH_ACK_MOCK,
  });
  vi.mocked(SOCKET_ACK_EMIT_WITH_ACK_MOCK).mockResolvedValue(undefined);
}
