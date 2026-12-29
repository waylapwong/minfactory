import { AppPath, APP_ROUTES } from './app.routes';

describe('APP_ROUTES', () => {
  it('keeps the minPoker entry route available without authentication or role guards', () => {
    const minPokerRoute = APP_ROUTES.find((route) => route.path === AppPath.MinPoker);

    expect(minPokerRoute?.canActivate ?? []).toHaveLength(0);
  });
});
