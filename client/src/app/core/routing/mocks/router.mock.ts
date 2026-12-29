export const ROUTER_MOCK = {
  getCurrentNavigation: vi.fn().mockName('getCurrentNavigation').mockReturnValue(null),
  navigate: vi.fn().mockName('navigate'),
};
