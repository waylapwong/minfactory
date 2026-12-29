export const MINPOKER_GAME_REPOSITORY_MOCK = {
  getPublic: vi.fn().mockName('getPublic'),
  getMine: vi.fn().mockName('getMine'),
  create: vi.fn().mockName('create'),
  delete: vi.fn().mockName('delete').mockResolvedValue(undefined),
};
