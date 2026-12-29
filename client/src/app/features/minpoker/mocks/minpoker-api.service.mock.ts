export const MINPOKER_API_SERVICE_MOCK = {
  getPublicMinPokerGames: vi.fn().mockName('getPublicMinPokerGames'),
  getMyMinPokerGames: vi.fn().mockName('getMyMinPokerGames'),
  createMinPokerGame: vi.fn().mockName('createMinPokerGame'),
  deleteMinPokerGame: vi.fn().mockName('deleteMinPokerGame'),
};
