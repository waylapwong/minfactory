export const MINRPS_API_SERVICE_MOCK = {
  createMinRpsGame: vi.fn().mockName('createMinRpsGame'),
  deleteMinRpsGame: vi.fn().mockName('deleteMinRpsGame'),
  getMinRpsGame: vi.fn().mockName('getMinRpsGame'),
  getAllMinRpsGames: vi.fn().mockName('getAllMinRpsGames'),
  playMinRpsGame: vi.fn().mockName('playMinRpsGame'),
};
