import { HttpErrorResponse } from '@angular/common/http';
import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ROUTING_SERVICE_MOCK } from '../../../../core/routing/mocks/routing.service.mock';
import { RoutingService } from '../../../../core/routing/services/routing.service';
import { MinFactoryRole } from '../../../../shared/enums/minfactory-role.enum';
import { RequestState } from '../../../../shared/enums/request-state.enum';
import { MINFACTORY_AUTHENTICATION_SERVICE_MOCK } from '../../mocks/minfactory-authentication.service.mock';
import { MINFACTORY_USER_SERVICE_MOCK } from '../../mocks/minfactory-user.service.mock';
import { MinFactoryAuthenticationService } from '../../services/minfactory-authentication.service';
import { MinFactoryUserService } from '../../services/minfactory-user.service';
import { MinFactoryProfileComponent } from './minfactory-profile.component';

describe('MinFactoryProfileComponent', () => {
  let component: MinFactoryProfileComponent;
  let fixture: ComponentFixture<MinFactoryProfileComponent>;

  const flushMicrotasks = async (): Promise<void> => {
    await Promise.resolve();
    await Promise.resolve();
  };

  const settleLogout = async (): Promise<void> => {
    const logoutPromise: Promise<unknown> | undefined = vi
      .mocked(MINFACTORY_AUTHENTICATION_SERVICE_MOCK.logoutUser)
      .mock.results.at(-1)?.value as Promise<unknown> | undefined;

    try {
      await logoutPromise;
    } catch {
      // Intentionally ignored for tests that assert failure behavior.
    }

    await flushMicrotasks();
  };

  beforeEach(async () => {
    MINFACTORY_USER_SERVICE_MOCK.setProfile.mockClear();
    MINFACTORY_USER_SERVICE_MOCK.clearUserCache.mockClear();
    MINFACTORY_USER_SERVICE_MOCK.clearUserCache();
    MINFACTORY_USER_SERVICE_MOCK.loadProfile.mockClear();
    MINFACTORY_USER_SERVICE_MOCK.loadProfile.mockImplementation(async (): Promise<void> => {
      MINFACTORY_USER_SERVICE_MOCK.setProfile({
        createdAt: '19. März 2026',
        email: 'user@example.com',
        role: MinFactoryRole.User,
      });
    });
    MINFACTORY_AUTHENTICATION_SERVICE_MOCK.deleteAccount.mockClear();
    MINFACTORY_AUTHENTICATION_SERVICE_MOCK.deleteAccount.mockResolvedValue(undefined);
    MINFACTORY_AUTHENTICATION_SERVICE_MOCK.logoutUser.mockClear();
    MINFACTORY_AUTHENTICATION_SERVICE_MOCK.logoutUser.mockResolvedValue(undefined);
    ROUTING_SERVICE_MOCK.navigateToLogin.mockClear();
    ROUTING_SERVICE_MOCK.navigateToHomePage.mockClear();
    ROUTING_SERVICE_MOCK.navigateToApps.mockClear();

    await TestBed.configureTestingModule({
      imports: [MinFactoryProfileComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: MinFactoryUserService, useValue: MINFACTORY_USER_SERVICE_MOCK },
        { provide: MinFactoryAuthenticationService, useValue: MINFACTORY_AUTHENTICATION_SERVICE_MOCK },
        { provide: RoutingService, useValue: ROUTING_SERVICE_MOCK },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MinFactoryProfileComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load profile on init', async () => {
    fixture.detectChanges();
    await fixture.whenStable();

    expect(MINFACTORY_USER_SERVICE_MOCK.loadProfile).toHaveBeenCalled();
    expect(component.profileRequestState()).toBe(RequestState.Success);
    expect(component.profileRequestError()).toBe('');
  });

  it('should show the account role and date without a time', async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    let values: NodeListOf<HTMLElement> = fixture.nativeElement.querySelectorAll('dl dd');

    expect(values[1].textContent?.trim()).toBe('User');
    expect(values[2].textContent?.trim()).toBe('19. März 2026');

    MINFACTORY_USER_SERVICE_MOCK.setProfile({
      createdAt: '19. März 2026',
      email: 'admin@example.com',
      role: MinFactoryRole.Admin,
    });
    fixture.detectChanges();

    values = fixture.nativeElement.querySelectorAll('dl dd');
    expect(values[1].textContent?.trim()).toBe('Admin');
    expect(values[2].textContent?.trim()).toBe('19. März 2026');
  });

  it('should keep the danger zone collapsed until expanded without opening the delete dialog', async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const details: HTMLDetailsElement = fixture.nativeElement.querySelector('min-collapsible details');
    const summary: HTMLElement = fixture.nativeElement.querySelector('min-collapsible summary');
    const card: HTMLDivElement = fixture.nativeElement.querySelector('min-collapsible min-card > div');

    expect(details.open).toBe(false);
    expect(summary.textContent).toContain('Gefahrenzone');
    expect(card.classList.contains('bg-red-100')).toBe(true);
    expect(component.isDeleteDialogOpen()).toBe(false);

    summary.click();
    fixture.detectChanges();

    expect(details.open).toBe(true);
    expect(component.isDeleteDialogOpen()).toBe(false);
    expect(MINFACTORY_AUTHENTICATION_SERVICE_MOCK.deleteAccount).not.toHaveBeenCalled();
  });

  it('should open the existing confirmation dialog when the delete button is selected', async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const summary: HTMLElement = fixture.nativeElement.querySelector('min-collapsible summary');
    summary.click();
    fixture.detectChanges();

    const deleteButton: HTMLButtonElement = fixture.nativeElement.querySelector('min-collapsible min-button button');
    deleteButton.click();
    fixture.detectChanges();

    expect(component.isDeleteDialogOpen()).toBe(true);
    expect(MINFACTORY_AUTHENTICATION_SERVICE_MOCK.deleteAccount).not.toHaveBeenCalled();
  });

  it('should navigate to login when profile loading fails with unauthorized error', async () => {
    MINFACTORY_USER_SERVICE_MOCK.loadProfile.mockRejectedValue(new Error('401 Unauthorized'));

    fixture.detectChanges();
    await fixture.whenStable();

    expect(ROUTING_SERVICE_MOCK.navigateToLogin).toHaveBeenCalled();
  });

  it('should navigate to login when profile loading fails with HttpErrorResponse 401', async () => {
    MINFACTORY_USER_SERVICE_MOCK.loadProfile.mockImplementation(async () => {
      throw new HttpErrorResponse({ status: 401 });
    });

    fixture.detectChanges();
    await fixture.whenStable();

    expect(ROUTING_SERVICE_MOCK.navigateToLogin).toHaveBeenCalled();
  });

  it('should navigate to login when profile loading fails with HttpErrorResponse non-401', async () => {
    MINFACTORY_USER_SERVICE_MOCK.loadProfile.mockImplementation(async () => {
      throw new HttpErrorResponse({ status: 500 });
    });

    fixture.detectChanges();
    await fixture.whenStable();

    expect(component.profileRequestState()).toBe(RequestState.Error);
    expect(ROUTING_SERVICE_MOCK.navigateToLogin).not.toHaveBeenCalled();
  });

  it('should navigate to login when profile loading fails with "unauthorized" message', async () => {
    MINFACTORY_USER_SERVICE_MOCK.loadProfile.mockImplementation(async () => {
      throw new Error('unauthorized access');
    });

    fixture.detectChanges();
    await fixture.whenStable();

    expect(ROUTING_SERVICE_MOCK.navigateToLogin).toHaveBeenCalled();
  });

  it('should navigate to login when profile loading fails with "unauthenticated" message', async () => {
    MINFACTORY_USER_SERVICE_MOCK.loadProfile.mockImplementation(async () => {
      throw new Error('unauthenticated user');
    });

    fixture.detectChanges();
    await fixture.whenStable();

    expect(ROUTING_SERVICE_MOCK.navigateToLogin).toHaveBeenCalled();
  });

  it('should set profile error request state when profile loading fails', async () => {
    MINFACTORY_USER_SERVICE_MOCK.loadProfile.mockRejectedValue(new Error('Server down'));

    fixture.detectChanges();
    await fixture.whenStable();

    expect(component.profileRequestState()).toBe(RequestState.Error);
    expect(component.profileRequestError()).toBe(
      'Accountdaten konnten nicht geladen werden. Bitte versuche es erneut.',
    );
    expect(MINFACTORY_USER_SERVICE_MOCK.clearUserCache).toHaveBeenCalled();
  });

  it('should reload profile when reloadProfile is called', async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    MINFACTORY_USER_SERVICE_MOCK.loadProfile.mockClear();

    component.reloadProfile();
    await fixture.whenStable();

    expect(MINFACTORY_USER_SERVICE_MOCK.loadProfile).toHaveBeenCalled();
  });

  describe('logout()', () => {
    it('should logout and navigate to home page on success', async () => {
      component.logout();
      await settleLogout();

      expect(MINFACTORY_AUTHENTICATION_SERVICE_MOCK.logoutUser).toHaveBeenCalled();
      expect(ROUTING_SERVICE_MOCK.navigateToHomePage).toHaveBeenCalled();
    });

    it('should set logout request state to loading while logout is in progress', () => {
      component.logout();

      expect(component.logoutRequestState()).toBe(RequestState.Loading);
    });

    it('should not call logoutUser when already submitting', () => {
      component.logout();
      component.logout();

      expect(MINFACTORY_AUTHENTICATION_SERVICE_MOCK.logoutUser).toHaveBeenCalledTimes(1);
    });

    it('should set error state when logout fails', async () => {
      const errorMessage = 'Logout fehlgeschlagen.';
      MINFACTORY_AUTHENTICATION_SERVICE_MOCK.logoutUser.mockRejectedValue(new Error(errorMessage));

      component.logout();
      await settleLogout();

      expect(component.logoutRequestState()).toBe(RequestState.Error);
      expect(component.logoutRequestError()).toBe('Logout fehlgeschlagen. Bitte versuche es erneut.');
      expect(ROUTING_SERVICE_MOCK.navigateToHomePage).not.toHaveBeenCalled();
    });

    it('should return empty string for logoutRequestError when not in error state', () => {
      expect(component.logoutRequestError()).toBe('');
    });
  });

  describe('deleteAccount()', () => {
    const settleDeleteAccount = async (): Promise<void> => {
      const deletePromise: Promise<unknown> | undefined = vi
        .mocked(MINFACTORY_AUTHENTICATION_SERVICE_MOCK.deleteAccount)
        .mock.results.at(-1)?.value as Promise<unknown> | undefined;

      try {
        await deletePromise;
      } catch {
        // Intentionally ignored for tests that assert failure behavior.
      }

      await flushMicrotasks();
    };

    it('should open delete dialog when openDeleteDialog is called', () => {
      component.openDeleteDialog();

      expect(component.isDeleteDialogOpen()).toBe(true);
    });

    it('should close delete dialog when closeDeleteDialog is called', () => {
      component.openDeleteDialog();
      component.closeDeleteDialog();

      expect(component.isDeleteDialogOpen()).toBe(false);
    });

    it('should delete account and navigate to home page on success', async () => {
      component.deleteAccount();
      await settleDeleteAccount();

      expect(MINFACTORY_AUTHENTICATION_SERVICE_MOCK.deleteAccount).toHaveBeenCalled();
      expect(component.deleteRequestState()).toBe(RequestState.Success);
      expect(ROUTING_SERVICE_MOCK.navigateToHomePage).toHaveBeenCalled();
    });

    it('should close dialog after successful account deletion', async () => {
      component.openDeleteDialog();
      component.deleteAccount();
      await settleDeleteAccount();

      expect(component.isDeleteDialogOpen()).toBe(false);
    });

    it('should set delete request state to loading while deletion is in progress', () => {
      component.deleteAccount();

      expect(component.deleteRequestState()).toBe(RequestState.Loading);
    });

    it('should call authentication delete only once when already deleting', async () => {
      component.deleteAccount();
      component.deleteAccount();

      expect(MINFACTORY_AUTHENTICATION_SERVICE_MOCK.deleteAccount).toHaveBeenCalledTimes(1);
    });

    it('should set delete request state to error when deletion fails', async () => {
      const errorMessage = 'Löschen fehlgeschlagen.';
      MINFACTORY_AUTHENTICATION_SERVICE_MOCK.deleteAccount.mockRejectedValue(new Error(errorMessage));

      component.deleteAccount();
      await settleDeleteAccount();

      expect(component.deleteRequestState()).toBe(RequestState.Error);
      expect(component.deleteRequestError()).toBe('Account konnte nicht gelöscht werden. Bitte versuche es erneut.');
      expect(ROUTING_SERVICE_MOCK.navigateToHomePage).not.toHaveBeenCalled();
    });

    it('should return empty string for deleteRequestError when not in error state', () => {
      expect(component.deleteRequestError()).toBe('');
    });
  });
});
