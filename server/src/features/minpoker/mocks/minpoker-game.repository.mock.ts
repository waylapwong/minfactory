export const MINPOKER_GAME_REPOSITORY_MOCK = {
  save: vi.fn(),
  saveConfirmedState: vi.fn(),
  startTournament: vi.fn(),
  updateStatus: vi.fn(),
  delete: vi.fn(),
  deleteWaiting: vi.fn(),
  findOne: vi.fn(),
  findAll: vi.fn(),
  findAllByCreator: vi.fn(),
  findAllPublic: vi.fn(),
};
