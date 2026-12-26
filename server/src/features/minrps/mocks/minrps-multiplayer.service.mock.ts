export const MINRPS_MULTIPLAYER_SERVICE_MOCK = {
  handleConnection: vi.fn(),
  handleDisconnect: vi.fn(),
  joinMatch: vi.fn(),
  seatPlayer: vi.fn(),
  playMatch: vi.fn(),
  resetMatch: vi.fn(),
  syncMatch: vi.fn(),
  projectMatchUpdatedPayload: vi.fn((payload) => payload),
};
