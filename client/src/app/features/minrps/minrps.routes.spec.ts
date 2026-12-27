import { TestBed } from '@angular/core/testing';
import { Route, Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { leaveGameGuard } from '../../shared/guards/leave-game.guard';
import { GuardedGameComponent } from './mocks/minrps-guarded-game.component.mock';
import { MINRPS_ROUTES, MinRpsPath } from './minrps.routes';

describe('MINRPS_ROUTES', () => {
  it('should run the leave guard when a multiplayer game ID changes', async () => {
    const multiplayerRoute = MINRPS_ROUTES.find((route) => route.path === `${MinRpsPath.Multiplayer}/:id`);
    if (!multiplayerRoute || !multiplayerRoute.path) {
      throw new Error('The minRPS multiplayer route is not configured.');
    }

    const route: Route = {
      path: multiplayerRoute.path,
      component: GuardedGameComponent,
      canDeactivate: [leaveGameGuard],
      runGuardsAndResolvers: multiplayerRoute.runGuardsAndResolvers,
    };
    TestBed.configureTestingModule({
      providers: [provideRouter([route])],
    });

    const harness = await RouterTestingHarness.create();
    const component = await harness.navigateByUrl('/multiplayer/first-game', GuardedGameComponent);

    await harness.navigateByUrl('/multiplayer/second-game');

    expect(component.canDeactivate).toHaveBeenCalledOnce();
    expect(TestBed.inject(Router).url).toBe('/multiplayer/first-game');
  });
});
