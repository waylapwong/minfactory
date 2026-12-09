import { SOCKET_ACK_FIXTURES } from './socket-ack.fixtures';
import {
  resetSocketAckTransportMock,
  SOCKET_ACK_EMIT_WITH_ACK_MOCK,
  SOCKET_ACK_TIMEOUT_MOCK,
  SOCKET_ACK_TRANSPORT_MOCK,
} from './mocks/socket-ack-transport.mock';
import { sendSocketCommand, SOCKET_ACK_TIMEOUT_MS } from './socket-ack';

describe('sendSocketCommand()', () => {
  const command: object = { matchId: 'match-1' };

  beforeEach(() => {
    resetSocketAckTransportMock();
  });

  it('should include a correlation id and classify successful acknowledgements', async () => {
    vi.mocked(SOCKET_ACK_EMIT_WITH_ACK_MOCK).mockResolvedValue(SOCKET_ACK_FIXTURES.success);
    const successData: unknown = 'data' in SOCKET_ACK_FIXTURES.success ? SOCKET_ACK_FIXTURES.success.data : undefined;

    const outcome = await sendSocketCommand(SOCKET_ACK_TRANSPORT_MOCK, 'minrps.match.join', command);

    expect(outcome).toMatchObject({ status: 'success', data: successData });
    expect(SOCKET_ACK_TIMEOUT_MOCK).toHaveBeenCalledWith(SOCKET_ACK_TIMEOUT_MS);
    expect(SOCKET_ACK_EMIT_WITH_ACK_MOCK).toHaveBeenCalledWith(
      'minrps.match.join',
      expect.objectContaining({ matchId: 'match-1', correlationId: expect.any(String) }),
    );
    expect('correlationId' in outcome && outcome.correlationId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
  });

  it('should reject only acknowledgements explicitly marked not executed', async () => {
    vi.mocked(SOCKET_ACK_EMIT_WITH_ACK_MOCK).mockResolvedValue(SOCKET_ACK_FIXTURES.rejected);

    const outcome = await sendSocketCommand(SOCKET_ACK_TRANSPORT_MOCK, 'minrps.match.play', command);

    expect(outcome).toMatchObject({ status: 'rejected', code: 'INVALID_ARGUMENT' });
  });

  it('should classify unknown server outcomes, malformed acknowledgements, timeouts, and transport loss as unknown', async () => {
    vi.mocked(SOCKET_ACK_EMIT_WITH_ACK_MOCK).mockResolvedValue(SOCKET_ACK_FIXTURES.unknown);
    await expect(sendSocketCommand(SOCKET_ACK_TRANSPORT_MOCK, 'minrps.match.play', command)).resolves.toMatchObject({
      status: 'unknown',
      reason: 'server',
    });

    vi.mocked(SOCKET_ACK_EMIT_WITH_ACK_MOCK).mockResolvedValue({ success: false });
    await expect(sendSocketCommand(SOCKET_ACK_TRANSPORT_MOCK, 'minrps.match.play', command)).resolves.toMatchObject({
      status: 'unknown',
      reason: 'invalid-ack',
    });

    vi.mocked(SOCKET_ACK_EMIT_WITH_ACK_MOCK).mockRejectedValue(new Error('operation has timed out'));
    await expect(sendSocketCommand(SOCKET_ACK_TRANSPORT_MOCK, 'minrps.match.play', command)).resolves.toMatchObject({
      status: 'unknown',
      reason: 'timeout',
    });

    SOCKET_ACK_TRANSPORT_MOCK.connected = false;
    await expect(sendSocketCommand(SOCKET_ACK_TRANSPORT_MOCK, 'minrps.match.play', command)).resolves.toMatchObject({
      status: 'unknown',
      reason: 'transport',
    });
  });
});
