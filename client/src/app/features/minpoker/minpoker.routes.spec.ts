import { authenticationGuard } from '../../core/authentication/guards/authentication.guard';
import { MINPOKER_ROUTES, MinPokerPath } from './minpoker.routes';

describe('MINPOKER_ROUTES', () => {
  it('protects the owner management page while keeping the public lobby accessible', () => {
    const myGamesRoute = MINPOKER_ROUTES.find((route) => route.path === MinPokerPath.MyGames);
    const publicGamesRoute = MINPOKER_ROUTES.find((route) => route.path === MinPokerPath.PublicGames);

    expect(myGamesRoute?.canActivate).toContain(authenticationGuard);
    expect(publicGamesRoute?.canActivate ?? []).toHaveLength(0);
  });
});
