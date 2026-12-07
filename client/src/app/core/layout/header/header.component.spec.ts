import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { User as FirebaseUser } from '@angular/fire/auth';
import { provideRouter } from '@angular/router';
import { AppName } from '../../../shared/enums/app-name.enum';
import { AUTHENTICATION_SERVICE_MOCK } from '../../authentication/mocks/authentication.service.mock';
import { AuthenticationService } from '../../authentication/services/authentication.service';
import { CONTEXT_SERVICE_MOCK } from '../../context/mocks/context.service.mock';
import { ContextService } from '../../context/services/context.service';
import { HeaderComponent } from './header.component';

describe('HeaderComponent', () => {
  let component: HeaderComponent;
  let fixture: ComponentFixture<HeaderComponent>;
  let contextService: typeof CONTEXT_SERVICE_MOCK;

  beforeEach(async () => {
    AUTHENTICATION_SERVICE_MOCK.setCurrentUser(null);
    CONTEXT_SERVICE_MOCK.app.set(AppName.MinFactory);

    await TestBed.configureTestingModule({
      imports: [HeaderComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        { provide: AuthenticationService, useValue: AUTHENTICATION_SERVICE_MOCK },
        { provide: ContextService, useValue: CONTEXT_SERVICE_MOCK },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(HeaderComponent);
    component = fixture.componentInstance;
    contextService = TestBed.inject(ContextService) as typeof CONTEXT_SERVICE_MOCK;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('isInFactory computed signal', () => {
    it('should return true when app is MinFactory', () => {
      contextService.app.set(AppName.MinFactory);
      expect(component.isInFactory()).toBe(true);
    });

    it('should return false when app is MinRps', () => {
      contextService.app.set(AppName.MinRps);
      expect(component.isInFactory()).toBe(false);
    });
  });

  describe('isInMinRps computed signal', () => {
    it('should return true when app is MinRps', () => {
      contextService.app.set(AppName.MinRps);
      expect(component.isInMinRps()).toBe(true);
    });

    it('should return false when app is MinFactory', () => {
      contextService.app.set(AppName.MinFactory);
      expect(component.isInMinRps()).toBe(false);
    });
  });

  describe('isInMinPoker computed signal', () => {
    it('should return true when app is MinPoker', () => {
      contextService.app.set(AppName.MinPoker);
      expect(component.isInMinPoker()).toBe(true);
    });

    it('should return false when app is MinFactory', () => {
      contextService.app.set(AppName.MinFactory);
      expect(component.isInMinPoker()).toBe(false);
    });
  });

  describe('isInMinAdvent computed signal', () => {
    it('should return true when app is MinAdvent', () => {
      contextService.app.set(AppName.MinAdvent);
      expect(component.isInMinAdvent()).toBe(true);
    });
  });

  describe('Breadcrumb links routing', () => {
    it('should expose AppPath constant', () => {
      expect(component.AppPath).toBeDefined();
      expect(component.AppPath.Root).toBe('');
      expect(component.AppPath.MinPoker).toBe('minpoker');
      expect(component.AppPath.MinRps).toBe('minrps');
    });

    it('should render Factory link with correct routing', () => {
      const links = fixture.nativeElement.querySelectorAll('a');
      const factoryLink = links[0];
      expect(factoryLink).toBeTruthy();
      expect(factoryLink.href).toContain('');
    });

    it('should render RPS link with correct routing when in minRps', () => {
      contextService.app.set(AppName.MinRps);
      fixture.detectChanges();
      const links = fixture.nativeElement.querySelectorAll('a');
      expect(links.length).toBeGreaterThanOrEqual(2);
      const rpsLink = links[1];
      expect(rpsLink).toBeTruthy();
    });

    it('should render Poker link with correct routing when in minPoker', () => {
      contextService.app.set(AppName.MinPoker);
      fixture.detectChanges();
      const links = fixture.nativeElement.querySelectorAll('a');
      expect(links.length).toBeGreaterThanOrEqual(2);
      const pokerLink = links[1];
      expect(pokerLink).toBeTruthy();
      expect((pokerLink as HTMLAnchorElement).textContent?.toLowerCase()).toContain('poker');
    });

    it('should render MinAdvent link with correct routing when in MinAdvent', () => {
      contextService.app.set(AppName.MinAdvent);
      fixture.detectChanges();
      const links = fixture.nativeElement.querySelectorAll('a');
      const adventLink = links[1];
      expect(adventLink).toBeTruthy();
      expect(adventLink.textContent?.toLowerCase()).toContain('advent');
      expect(adventLink.getAttribute('aria-current')).toBe('page');
    });

    it('should have aria-current="page" on Factory link when in factory', () => {
      contextService.app.set(AppName.MinFactory);
      fixture.detectChanges();
      const links = fixture.nativeElement.querySelectorAll('a');
      const factoryLink = links[0];
      expect(factoryLink.getAttribute('aria-current')).toBe('page');
    });

    it('should have aria-current="page" on RPS link when in minRps', () => {
      contextService.app.set(AppName.MinRps);
      fixture.detectChanges();
      const links = fixture.nativeElement.querySelectorAll('a');
      const rpsLink = links[1];
      expect(rpsLink.getAttribute('aria-current')).toBe('page');
    });

    it('should have aria-current="page" on Poker link when in minPoker', () => {
      contextService.app.set(AppName.MinPoker);
      fixture.detectChanges();
      const links = fixture.nativeElement.querySelectorAll('a');
      const pokerLink = links[1];
      expect(pokerLink.getAttribute('aria-current')).toBe('page');
    });

    it('should have semantic link styling with hover:text-black', () => {
      const links = fixture.nativeElement.querySelectorAll('a');
      const factoryLink = links[0];
      const classes = factoryLink.getAttribute('class');
      expect(classes).toContain('hover:text-black');
    });

    it('should render login icon when user is not authenticated', () => {
      fixture.detectChanges();

      const links = fixture.nativeElement.querySelectorAll('a');
      const accountLink: HTMLAnchorElement = links[links.length - 1];
      const icon: HTMLImageElement | null = accountLink.querySelector('img');

      expect(icon).not.toBeNull();
      expect(icon?.getAttribute('src')).toContain('assets/svgs/minfactory/login.svg');
    });

    it('should render account icon after authentication changes without manual change detection', async () => {
      AUTHENTICATION_SERVICE_MOCK.setCurrentUser({
        getIdToken: vi.fn().mockName('getIdToken').mockResolvedValue('firebase-token'),
      } as unknown as FirebaseUser);
      await fixture.whenStable();

      const links = fixture.nativeElement.querySelectorAll('a');
      const accountLink: HTMLAnchorElement = links[links.length - 1];
      const icon: HTMLImageElement | null = accountLink.querySelector('img');

      expect(icon).not.toBeNull();
      expect(icon?.getAttribute('src')).toContain('assets/svgs/minfactory/account.svg');
    });
  });

  describe('accountRouterLink', () => {
    it('should return login route when user is not authenticated', () => {
      AUTHENTICATION_SERVICE_MOCK.setCurrentUser(null);
      fixture.detectChanges();
      expect(component.accountRouterLink()).toEqual(['', 'login']);
    });

    it('should return profile route when user is authenticated', () => {
      AUTHENTICATION_SERVICE_MOCK.setCurrentUser({
        getIdToken: vi.fn().mockName('getIdToken').mockResolvedValue('token'),
      } as unknown as FirebaseUser);
      fixture.detectChanges();
      expect(component.accountRouterLink()).toEqual(['', 'profile']);
    });
  });

  describe('appVersion', () => {
    it('should reflect MinFactory version', () => {
      contextService.app.set(AppName.MinFactory);
      expect(component.appVersion()).toContain(AppName.MinFactory);
    });
  });

  describe('isInProfile', () => {
    it('should return false when not on profile route', () => {
      expect(component.isInProfile()).toBe(false);
    });
  });

  describe('isInRegister', () => {
    it('should return false when not on register route', () => {
      expect(component.isInRegister()).toBe(false);
    });
  });

  describe('isInLogin', () => {
    it('should return false when not on login route', () => {
      expect(component.isInLogin()).toBe(false);
    });
  });
});
