import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ROUTING_SERVICE_MOCK } from '../../../../core/routing/mocks/routing.service.mock';
import { RoutingService } from '../../../../core/routing/services/routing.service';
import { createMinAdventCalendar } from '../../mocks/minadvent-calendar.mock';
import {
  MINADVENT_CALENDARS_SIGNAL,
  MINADVENT_CALENDAR_SERVICE_MOCK,
} from '../../mocks/minadvent-calendar.service.mock';
import { MinAdventCalendarService } from '../../services/minadvent-calendar.service';
import { MinAdventOverviewComponent } from './minadvent-overview.component';

describe('MinAdventOverviewComponent', () => {
  let component: MinAdventOverviewComponent;
  let fixture: ComponentFixture<MinAdventOverviewComponent>;

  beforeEach(async () => {
    MINADVENT_CALENDARS_SIGNAL.set([]);
    MINADVENT_CALENDAR_SERVICE_MOCK.loadCalendars.calls.reset();
    MINADVENT_CALENDAR_SERVICE_MOCK.createCalendar.calls.reset();
    MINADVENT_CALENDAR_SERVICE_MOCK.deleteCalendar.calls.reset();
    MINADVENT_CALENDAR_SERVICE_MOCK.loadCalendars.and.resolveTo();
    ROUTING_SERVICE_MOCK.navigateToMinAdventCalendar.calls.reset();
    ROUTING_SERVICE_MOCK.navigateToApps.calls.reset();
    ROUTING_SERVICE_MOCK.navigateToMinAdventCreate.calls.reset();
    ROUTING_SERVICE_MOCK.navigateToMinAdventCalendar.calls.reset();

    await TestBed.configureTestingModule({
      imports: [MinAdventOverviewComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: MinAdventCalendarService, useValue: MINADVENT_CALENDAR_SERVICE_MOCK },
        { provide: RoutingService, useValue: ROUTING_SERVICE_MOCK },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MinAdventOverviewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  describe('ngOnInit()', () => {
    it('should load calendars on initialization and finish loading', () => {
      expect(MINADVENT_CALENDAR_SERVICE_MOCK.loadCalendars).toHaveBeenCalled();
      expect(component.isLoading()).toBeFalse();
    });
  });

  describe('groups()', () => {
    it('should group calendars by year with the current year first and remaining years descending', () => {
      const currentYear = new Date().getFullYear();
      MINADVENT_CALENDARS_SIGNAL.set([
        createMinAdventCalendar({ id: 'older', year: currentYear - 2 }),
        createMinAdventCalendar({ id: 'current', year: currentYear }),
        createMinAdventCalendar({ id: 'newer', year: currentYear - 1 }),
      ]);

      expect(component.groups().map((group) => group.year)).toEqual([currentYear, currentYear - 1, currentYear - 2]);
      expect(component.groups()[0].calendars[0].id).toBe('current');
    });

    it('keeps archived calendars separate from active years and sorts them by creation date descending', () => {
      const currentYear = new Date().getFullYear();
      MINADVENT_CALENDARS_SIGNAL.set([
        createMinAdventCalendar({
          id: 'old-archive',
          title: 'Old archive',
          status: 'ARCHIVED',
          year: currentYear - 1,
          createdAt: '2024-01-01T00:00:00.000Z',
        }),
        createMinAdventCalendar({ id: 'active', year: currentYear }),
        createMinAdventCalendar({
          id: 'new-archive',
          title: 'New archive',
          status: 'ARCHIVED',
          year: currentYear - 2,
          createdAt: '2025-01-01T00:00:00.000Z',
        }),
      ]);
      fixture.detectChanges();

      expect(component.groups().flatMap((group) => group.calendars.map((calendar) => calendar.id))).toEqual(['active']);
      expect(component.archivedCalendars().map((calendar) => calendar.id)).toEqual(['new-archive', 'old-archive']);
      const sections: HTMLElement[] = Array.from(
        fixture.nativeElement.querySelectorAll('main > div.flex.flex-col.gap-2 > section'),
      );
      expect(sections.map((section) => section.getAttribute('aria-labelledby'))).toEqual([
        `year-${currentYear}`,
        'archived-calendars',
      ]);
      const archivedSection: HTMLElement = fixture.nativeElement.querySelector(
        'section[aria-labelledby="archived-calendars"]',
      );
      expect(archivedSection.textContent?.indexOf('New archive')).toBeLessThan(
        archivedSection.textContent?.indexOf('Old archive') ?? -1,
      );
    });

    it('shows archived calendars when no active years exist', () => {
      MINADVENT_CALENDARS_SIGNAL.set([createMinAdventCalendar({ status: 'ARCHIVED' })]);
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('section[aria-labelledby="archived-calendars"]')).toBeTruthy();
      expect(fixture.nativeElement.textContent).not.toContain('Noch keine Kalender');
    });

    it('uses a gray badge for archived calendars', () => {
      MINADVENT_CALENDARS_SIGNAL.set([createMinAdventCalendar({ status: 'ARCHIVED' })]);
      fixture.detectChanges();

      const badge: HTMLElement = fixture.nativeElement.querySelector('min-badge span');
      expect(badge.textContent).toContain('Archiviert');
      expect(badge.classList).toContain('bg-gray-100');
    });

    it('uses green only for published calendars and gray for drafts', () => {
      MINADVENT_CALENDARS_SIGNAL.set([
        createMinAdventCalendar({ id: 'draft', status: 'DRAFT', title: 'Draft' }),
        createMinAdventCalendar({ id: 'published', status: 'PUBLISHED', title: 'Published' }),
      ]);
      fixture.detectChanges();

      const badges: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('min-badge span'));
      const draftBadge: HTMLElement | undefined = badges.find((badge) => badge.textContent?.includes('Entwurf'));
      const publishedBadge: HTMLElement | undefined = badges.find((badge) =>
        badge.textContent?.includes('Freigegeben'),
      );

      expect(draftBadge?.classList).toContain('bg-gray-100');
      expect(publishedBadge?.classList).toContain('bg-green-100');
    });
  });

  describe('loadCalendars()', () => {
    it('should expose a readable error and stop loading when calendar loading fails', async () => {
      MINADVENT_CALENDAR_SERVICE_MOCK.loadCalendars.and.rejectWith(new Error('Unavailable'));

      await component.loadCalendars();

      expect(component.error()).toBe('Deine Kalender konnten nicht geladen werden. Bitte versuche es erneut.');
      expect(component.isLoading()).toBeFalse();
    });

    it('should clear the previous loading error when a retry succeeds', async () => {
      MINADVENT_CALENDAR_SERVICE_MOCK.loadCalendars.and.rejectWith(new Error('Unavailable'));
      await component.loadCalendars();
      MINADVENT_CALENDAR_SERVICE_MOCK.loadCalendars.and.resolveTo();

      await component.loadCalendars();

      expect(component.error()).toBe('');
      expect(component.isLoading()).toBeFalse();
    });
  });

  describe('createCalendar()', () => {
    it('uses green for both calendar creation actions', () => {
      const createButton: HTMLButtonElement = fixture.nativeElement.querySelector('[aria-label="Kalender anlegen"]');
      expect(createButton.classList).toContain('bg-green-300');

      component.openCreateDialog();
      fixture.detectChanges();

      const confirmButton: HTMLButtonElement = fixture.nativeElement.querySelector('min-dialog button[type="submit"]');
      expect(confirmButton.classList).toContain('bg-green-300');
    });

    it('opens the shared dialog from the create button', () => {
      fixture.nativeElement.querySelector('[aria-label="Kalender anlegen"]').click();
      fixture.detectChanges();

      expect(component.isCreateDialogOpen()).toBeTrue();
      expect(fixture.nativeElement.querySelector('[aria-modal="true"]')).toBeTruthy();
    });

    it('creates a valid calendar and navigates to its detail page', async () => {
      const calendar = createMinAdventCalendar();
      MINADVENT_CALENDAR_SERVICE_MOCK.createCalendar.and.resolveTo(calendar);
      component.createForm.setValue({ recipientName: 'Alex', title: 'Adventskalender', year: 2026 });

      await component.createCalendar();

      expect(MINADVENT_CALENDAR_SERVICE_MOCK.createCalendar).toHaveBeenCalledWith({
        recipientName: 'Alex',
        title: 'Adventskalender',
        year: 2026,
      });
      expect(ROUTING_SERVICE_MOCK.navigateToMinAdventCalendar).toHaveBeenCalledWith(calendar.id);
      expect(component.isCreateDialogOpen()).toBeFalse();
    });

    it('does not create an invalid calendar', async () => {
      await component.createCalendar();

      expect(MINADVENT_CALENDAR_SERVICE_MOCK.createCalendar).not.toHaveBeenCalled();
      expect(component.createForm.controls.title.touched).toBeTrue();
      expect(component.createForm.controls.recipientName.touched).toBeTrue();
    });

    it('allows creating a calendar from a past year without an automatic-completion warning', () => {
      component.createForm.controls.year.setValue(1);
      component.openCreateDialog();
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent).not.toContain('sofort endgültig abgeschlossen');
    });
  });

  describe('createCalendar()', () => {
    it('opens the shared dialog from the create button', () => {
      fixture.nativeElement.querySelector('[aria-label="Kalender anlegen"]').click();
      fixture.detectChanges();

      expect(component.isCreateDialogOpen()).toBeTrue();
      expect(fixture.nativeElement.querySelector('[aria-modal="true"]')).toBeTruthy();
    });

    it('creates a valid calendar and navigates to its detail page', async () => {
      const calendar = createMinAdventCalendar();
      MINADVENT_CALENDAR_SERVICE_MOCK.createCalendar.and.resolveTo(calendar);
      component.createForm.setValue({ recipientName: 'Alex', title: 'Adventskalender', year: 2026 });

      await component.createCalendar();

      expect(MINADVENT_CALENDAR_SERVICE_MOCK.createCalendar).toHaveBeenCalledWith({
        recipientName: 'Alex',
        title: 'Adventskalender',
        year: 2026,
      });
      expect(ROUTING_SERVICE_MOCK.navigateToMinAdventCalendar).toHaveBeenCalledWith(calendar.id);
      expect(component.isCreateDialogOpen()).toBeFalse();
    });

    it('does not create an invalid calendar', async () => {
      await component.createCalendar();

      expect(MINADVENT_CALENDAR_SERVICE_MOCK.createCalendar).not.toHaveBeenCalled();
      expect(component.createForm.controls.title.touched).toBeTrue();
      expect(component.createForm.controls.recipientName.touched).toBeTrue();
    });
  });

  describe('deleteCalendar()', () => {
    it('opens delete confirmation without navigating when the card delete button is clicked', () => {
      const calendar = createMinAdventCalendar({ id: 'calendar-to-delete' });
      MINADVENT_CALENDARS_SIGNAL.set([calendar]);
      fixture.detectChanges();
      const deleteButton = fixture.nativeElement.querySelector(
        'min-card-button button[aria-label="Kalender endgültig löschen"]',
      ) as HTMLButtonElement;

      deleteButton.click();
      fixture.detectChanges();

      expect(component.calendarToDelete()).toBe(calendar);
      expect(component.isCreateDialogOpen()).toBeFalse();
      expect(ROUTING_SERVICE_MOCK.navigateToMinAdventCalendar).not.toHaveBeenCalled();

      const dialog: HTMLDialogElement = fixture.nativeElement.querySelector('[aria-modal="true"]');
      const dialogButtons: string[] = Array.from(dialog.querySelectorAll('button') as NodeListOf<HTMLButtonElement>)
        .map((button) => button.textContent?.trim() ?? '')
        .filter((text) => text.length > 0);
      expect(dialogButtons).toEqual(['Endgültig löschen', 'Abbrechen']);
    });

    it('confirms deletion with the calendar version and closes the dialog after success', async () => {
      const calendar = createMinAdventCalendar({ id: 'calendar-to-delete', version: 7 });
      component.openDeleteDialog(calendar, new MouseEvent('click'));
      MINADVENT_CALENDAR_SERVICE_MOCK.deleteCalendar.and.resolveTo();

      await component.confirmDeleteCalendar();

      expect(MINADVENT_CALENDAR_SERVICE_MOCK.deleteCalendar).toHaveBeenCalledWith(calendar.id, 7);
      expect(component.calendarToDelete()).toBeNull();
    });

    it('keeps the confirmation open and shows an error when deletion fails', async () => {
      const calendar = createMinAdventCalendar({ id: 'calendar-to-delete' });
      component.openDeleteDialog(calendar, new MouseEvent('click'));
      MINADVENT_CALENDAR_SERVICE_MOCK.deleteCalendar.and.rejectWith(new Error('Version conflict'));

      await component.confirmDeleteCalendar();

      expect(component.calendarToDelete()).toBe(calendar);
      expect(component.deleteError()).toContain('Der Kalender konnte nicht gelöscht werden');
    });
  });
});
