export const MINPOKER_GAME_REPOSITORY_MOCK = {
  getAll: vi.fn().mockName('getAll'),
  create: vi.fn().mockName('create'),
  delete: vi.fn().mockName('delete').mockResolvedValue(undefined),
};
