export const MINPOKER_TOURNAMENT_SERVICE_MOCK = {
  handleConnectionCommand: vi.fn(),
  handleBetActionCommand: vi.fn(),
  handleDisconnectCommand: vi.fn(),
  handleJoinCommand: vi.fn(),
  handleLeaveCommand: vi.fn(),
  handleManageParticipantCommand: vi.fn(),
  handlePauseCommand: vi.fn(),
  handleResumeCommand: vi.fn(),
  handleSyncCommand: vi.fn(),
  handleSeatCommand: vi.fn(),
  handleStartCommand: vi.fn(),
  setRunoutUpdateHandler: vi.fn(),
  toUpdatedEventForSocket: vi
    .fn()
    .mockImplementation((_matchId: string, _socket: unknown) => Promise.resolve({ matchId: 'match-1' })),
};
