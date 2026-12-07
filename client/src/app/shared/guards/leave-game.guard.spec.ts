import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CanLeaveGame, leaveGameGuard } from './leave-game.guard';

describe('leaveGameGuard', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection()],
    });
  });

  it('should call canDeactivate on the component', async () => {
    const mockComponent: CanLeaveGame = {
      canDeactivate: vi.fn().mockName('canDeactivate').mockResolvedValue(true),
    };

    const result = leaveGameGuard(mockComponent as any, null as any, null as any, null as any);

    expect(mockComponent.canDeactivate).toHaveBeenCalled();
    await expect(result as Promise<boolean>).resolves.toEqual(true);
  });

  it('should return false when canDeactivate resolves to false', async () => {
    const mockComponent: CanLeaveGame = {
      canDeactivate: vi.fn().mockName('canDeactivate').mockResolvedValue(false),
    };

    const result = leaveGameGuard(mockComponent as any, null as any, null as any, null as any);

    await expect(result as Promise<boolean>).resolves.toEqual(false);
  });
});
