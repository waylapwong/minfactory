export const MINPOKER_ROOM_SYSTEM_MOCK = {
  addPlayerToRoom: vi.fn(),
  getPlayerRoomName: vi.fn(),
  hasActiveConnection: vi.fn().mockReturnValue(false),
  removePlayerFromAllRooms: vi.fn(),
  disconnectPlayerById: vi.fn(),
  removePlayerFromRoom: vi.fn(),
  removeRoom: vi.fn(),
  setNamespace: vi.fn(),
};
