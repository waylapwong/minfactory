import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ROUTING_SERVICE_MOCK } from '../../../../core/routing/mocks/routing.service.mock';
import { RoutingService } from '../../../../core/routing/services/routing.service';
import { MINFACTORY_AUTHENTICATION_SERVICE_MOCK } from '../../mocks/minfactory-authentication.service.mock';
import { MinFactoryAuthenticationService } from '../../services/minfactory-authentication.service';
import { MinFactoryRegisterComponent } from './minfactory-register.component';

describe('MinFactoryRegisterComponent', () => {
  let component: MinFactoryRegisterComponent;
  let fixture: ComponentFixture<MinFactoryRegisterComponent>;

  const flushMicrotasks = async (): Promise<void> => {
    await Promise.resolve();
    await Promise.resolve();
  };

  const settleRegistration = async (): Promise<void> => {
    const registerPromise: Promise<unknown> | undefined = vi
      .mocked(MINFACTORY_AUTHENTICATION_SERVICE_MOCK.registerUser)
      .mock.results.at(-1)?.value as Promise<unknown> | undefined;

    try {
      await registerPromise;
    } catch {
      // Intentionally ignored for tests that assert failure behavior.
    }

    await flushMicrotasks();
  };

  beforeEach(async () => {
    MINFACTORY_AUTHENTICATION_SERVICE_MOCK.registerUser.mockClear();
    MINFACTORY_AUTHENTICATION_SERVICE_MOCK.registerUser.mockImplementation(
      async () => ({ email: 'user@example.com', createdAt: new Date() }) as any,
    );
    ROUTING_SERVICE_MOCK.navigateToHomePage.mockClear();
    ROUTING_SERVICE_MOCK.navigateToLogin.mockClear();

    await TestBed.configureTestingModule({
      imports: [MinFactoryRegisterComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: RoutingService, useValue: ROUTING_SERVICE_MOCK },
        { provide: MinFactoryAuthenticationService, useValue: MINFACTORY_AUTHENTICATION_SERVICE_MOCK },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MinFactoryRegisterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should not submit invalid form', () => {
    component.submitRegistration();

    expect(component.registerForm.invalid).toBe(true);
    expect(MINFACTORY_AUTHENTICATION_SERVICE_MOCK.registerUser).not.toHaveBeenCalled();
    expect(ROUTING_SERVICE_MOCK.navigateToHomePage).not.toHaveBeenCalled();
  });

  it('should not submit when passwords do not match', () => {
    component.emailControl.setValue('user@example.com');
    component.passwordControl.setValue('password123');
    component.confirmPasswordControl.setValue('different');
    component.registerForm.markAllAsTouched();

    component.submitRegistration();

    expect(component.registerForm.invalid).toBe(true);
    expect(MINFACTORY_AUTHENTICATION_SERVICE_MOCK.registerUser).not.toHaveBeenCalled();
    expect(ROUTING_SERVICE_MOCK.navigateToHomePage).not.toHaveBeenCalled();
  });

  it('should submit valid form and call register service', async () => {
    MINFACTORY_AUTHENTICATION_SERVICE_MOCK.registerUser.mockResolvedValue(undefined);

    component.emailControl.setValue('user@example.com');
    component.passwordControl.setValue('password123');
    component.confirmPasswordControl.setValue('password123');

    component.submitRegistration();
    await settleRegistration();

    expect(MINFACTORY_AUTHENTICATION_SERVICE_MOCK.registerUser).toHaveBeenCalledWith('user@example.com', 'password123');
    expect(component.isSubmitting()).toBe(true);
  });

  it('should display error message when register service fails', async () => {
    const errorMessage = 'Diese E-Mail-Adresse wird bereits verwendet.';
    MINFACTORY_AUTHENTICATION_SERVICE_MOCK.registerUser.mockRejectedValue(new Error(errorMessage));

    component.emailControl.setValue('user@example.com');
    component.passwordControl.setValue('password123');
    component.confirmPasswordControl.setValue('password123');

    component.submitRegistration();
    await settleRegistration();

    expect(component.isSubmitting()).toBe(false);
    expect(component.isSnackbarOpen()).toBe(true);
    expect(component.snackbarMessage()).toBe(errorMessage);
    expect(ROUTING_SERVICE_MOCK.navigateToHomePage).not.toHaveBeenCalled();
  });

  it('should navigate to login when navigateToLogin is called', () => {
    component.navigateToLogin();

    expect(ROUTING_SERVICE_MOCK.navigateToLogin).toHaveBeenCalled();
  });

  describe('canSubmit()', () => {
    it('should return true when form is valid and not submitting', () => {
      component.emailControl.setValue('user@example.com');
      component.passwordControl.setValue('password123');
      component.confirmPasswordControl.setValue('password123');
      expect(component.canSubmit()).toBe(true);
    });

    it('should return false when form is invalid', () => {
      expect(component.canSubmit()).toBe(false);
    });

    it('should return false when already submitting', () => {
      component.emailControl.setValue('user@example.com');
      component.passwordControl.setValue('password123');
      component.confirmPasswordControl.setValue('password123');
      component.isSubmitting.set(true);
      expect(component.canSubmit()).toBe(false);
    });
  });

  describe('closeSnackbar()', () => {
    it('should close snackbar and clear message', () => {
      component.isSnackbarOpen.set(true);
      component.snackbarMessage.set('Some message');

      component.closeSnackbar();

      expect(component.isSnackbarOpen()).toBe(false);
      expect(component.snackbarMessage()).toBe('');
    });
  });

  describe('hasConfirmPasswordRequiredError()', () => {
    it('should return true when confirmPassword is empty and touched', () => {
      component.confirmPasswordControl.markAsTouched();
      expect(component.hasConfirmPasswordRequiredError()).toBe(true);
    });

    it('should return false when confirmPassword has value', () => {
      component.confirmPasswordControl.setValue('abc');
      component.confirmPasswordControl.markAsTouched();
      expect(component.hasConfirmPasswordRequiredError()).toBe(false);
    });
  });

  describe('hasEmailFormatError()', () => {
    it('should return true when email is invalid and touched', () => {
      component.emailControl.setValue('not-an-email');
      component.emailControl.markAsTouched();
      expect(component.hasEmailFormatError()).toBe(true);
    });

    it('should return false when not touched', () => {
      component.emailControl.setValue('not-an-email');
      expect(component.hasEmailFormatError()).toBe(false);
    });
  });

  describe('hasEmailRequiredError()', () => {
    it('should return true when email is empty and dirty', () => {
      component.emailControl.markAsDirty();
      expect(component.hasEmailRequiredError()).toBe(true);
    });

    it('should return false when email has value', () => {
      component.emailControl.setValue('user@example.com');
      component.emailControl.markAsTouched();
      expect(component.hasEmailRequiredError()).toBe(false);
    });
  });

  describe('hasPasswordMinLengthError()', () => {
    it('should return true when password is too short and dirty', () => {
      component.passwordControl.setValue('short');
      component.passwordControl.markAsDirty();
      expect(component.hasPasswordMinLengthError()).toBe(true);
    });

    it('should return false when password meets min length', () => {
      component.passwordControl.setValue('longpass');
      component.passwordControl.markAsDirty();
      expect(component.hasPasswordMinLengthError()).toBe(false);
    });
  });

  describe('hasPasswordMismatchError()', () => {
    it('should return true when passwords do not match and confirmPassword is touched', () => {
      component.passwordControl.setValue('password123');
      component.confirmPasswordControl.setValue('different');
      component.confirmPasswordControl.markAsTouched();
      expect(component.hasPasswordMismatchError()).toBe(true);
    });

    it('should return false when passwords match', () => {
      component.passwordControl.setValue('password123');
      component.confirmPasswordControl.setValue('password123');
      component.confirmPasswordControl.markAsTouched();
      expect(component.hasPasswordMismatchError()).toBe(false);
    });
  });

  describe('hasPasswordRequiredError()', () => {
    it('should return true when password is empty and touched', () => {
      component.passwordControl.markAsTouched();
      expect(component.hasPasswordRequiredError()).toBe(true);
    });

    it('should return false when password has value', () => {
      component.passwordControl.setValue('abc');
      component.passwordControl.markAsTouched();
      expect(component.hasPasswordRequiredError()).toBe(false);
    });
  });

  describe('ngOnDestroy()', () => {
    it('should not throw when redirectTimeoutId is null', () => {
      expect(() => component.ngOnDestroy()).not.toThrow();
    });

    it('should clear redirect timeout on destroy', async () => {
      vi.useFakeTimers();
      MINFACTORY_AUTHENTICATION_SERVICE_MOCK.registerUser.mockResolvedValue(undefined);

      component.emailControl.setValue('user@example.com');
      component.passwordControl.setValue('password123');
      component.confirmPasswordControl.setValue('password123');
      component.submitRegistration();
      await settleRegistration();

      component.ngOnDestroy();
      vi.advanceTimersByTime(1000);
      vi.useRealTimers();
    });
  });

  it('should not double-submit when already submitting', async () => {
    component.emailControl.setValue('user@example.com');
    component.passwordControl.setValue('password123');
    component.confirmPasswordControl.setValue('password123');

    component.submitRegistration();
    component.submitRegistration();

    expect(MINFACTORY_AUTHENTICATION_SERVICE_MOCK.registerUser).toHaveBeenCalledTimes(1);
    await settleRegistration();
  });

  it('should show fallback error message when registration rejects with non-Error', async () => {
    MINFACTORY_AUTHENTICATION_SERVICE_MOCK.registerUser.mockRejectedValue('unexpected');

    component.emailControl.setValue('user@example.com');
    component.passwordControl.setValue('password123');
    component.confirmPasswordControl.setValue('password123');
    component.submitRegistration();
    await settleRegistration();

    expect(component.snackbarMessage()).toBe('Ein Fehler ist aufgetreten. Bitte versuche es erneut.');
  });
});
