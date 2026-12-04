import { HttpErrorResponse } from '@angular/common/http';
import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { MinAdventSharedDoorOpenResponseDto } from '../../../../core/generated/model/min-advent-shared-door-open-response-dto';
import { MINADVENT_ACTIVATED_ROUTE_MOCK } from '../../mocks/minadvent-calendar.component.mock';
import { createMinAdventSharedCalendarDto } from '../../mocks/minadvent-calendar.mock';
import { MINADVENT_CALENDAR_SERVICE_MOCK } from '../../mocks/minadvent-calendar.service.mock';
import { MinAdventCalendarService } from '../../services/minadvent-calendar.service';
import { MinAdventSharedCalendarComponent } from './minadvent-shared-calendar.component';

describe('MinAdventSharedCalendarComponent', () => {
  let component: MinAdventSharedCalendarComponent;
  let fixture: ComponentFixture<MinAdventSharedCalendarComponent>;

  beforeEach(async () => {
    MINADVENT_ACTIVATED_ROUTE_MOCK.snapshot.paramMap = convertToParamMap({ token: 'shared-token' });
    MINADVENT_CALENDAR_SERVICE_MOCK.getSharedCalendar.calls.reset();
    MINADVENT_CALENDAR_SERVICE_MOCK.getSharedDoor.calls.reset();
    MINADVENT_CALENDAR_SERVICE_MOCK.openSharedDoor.calls.reset();
    MINADVENT_CALENDAR_SERVICE_MOCK.updateSharedDoorReaction.calls.reset();

    await TestBed.configureTestingModule({
      imports: [MinAdventSharedCalendarComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: ActivatedRoute, useValue: MINADVENT_ACTIVATED_ROUTE_MOCK },
        { provide: MinAdventCalendarService, useValue: MINADVENT_CALENDAR_SERVICE_MOCK },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MinAdventSharedCalendarComponent);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    fixture.destroy();
    MINADVENT_ACTIVATED_ROUTE_MOCK.snapshot.paramMap = convertToParamMap({});
  });

  describe('ngOnInit()', () => {
    it('shows a loading state while the shared calendar is being fetched', () => {
      MINADVENT_CALENDAR_SERVICE_MOCK.getSharedCalendar.and.returnValue(new Promise(() => {}));

      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('output')?.textContent).toContain('wird geladen');
      expect(MINADVENT_CALENDAR_SERVICE_MOCK.getSharedCalendar).toHaveBeenCalledWith('shared-token');
    });

    it('shows only the title and countdown before December in Europe/Berlin', async () => {
      MINADVENT_CALENDAR_SERVICE_MOCK.getSharedCalendar.and.resolveTo(createMinAdventSharedCalendarDto());
      fixture.detectChanges();
      await fixture.whenStable();
      component.now.set(Date.UTC(2026, 10, 30, 22, 59, 59));
      fixture.detectChanges();

      expect(component.isBeforeDecember()).toBeTrue();
      expect(component.countdown()).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 1 });
      expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('Adventskalender');
      expect(fixture.nativeElement.querySelector('[aria-label="Countdown bis zum 1. Dezember"]')).toBeTruthy();
      expect(fixture.nativeElement.querySelector('ol')).toBeNull();
      expect(fixture.nativeElement.textContent).not.toContain('Alex');
    });

    it('shows a non-empty dedication above the countdown as plain text with line breaks', async () => {
      MINADVENT_CALENDAR_SERVICE_MOCK.getSharedCalendar.and.resolveTo(
        createMinAdventSharedCalendarDto({ dedication: '<b>For Alex</b>\n\nEnjoy!' }),
      );
      fixture.detectChanges();
      await fixture.whenStable();
      component.now.set(Date.UTC(2026, 10, 30, 22, 59, 59));
      fixture.detectChanges();

      const dedication = fixture.nativeElement.querySelector('[aria-label="Persönliche Widmung"]') as HTMLElement;
      const countdown = fixture.nativeElement.querySelector('[aria-label="Countdown bis zum 1. Dezember"]');

      expect(dedication.tagName).toBe('P');
      expect(dedication.textContent).toBe('<b>For Alex</b>\n\nEnjoy!');
      expect(dedication.querySelector('b')).toBeNull();
      expect(dedication.className).toContain('whitespace-pre-wrap');
      expect(dedication.className).toContain('text-gray-700');
      expect(dedication.className).not.toContain('border-');
      expect(dedication.className).not.toContain('bg-');
      expect(dedication.compareDocumentPosition(countdown) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('does not render a dedication section when no dedication exists', async () => {
      MINADVENT_CALENDAR_SERVICE_MOCK.getSharedCalendar.and.resolveTo(createMinAdventSharedCalendarDto());
      fixture.detectChanges();
      await fixture.whenStable();

      expect(fixture.nativeElement.querySelector('[aria-label="Persönliche Widmung"]')).toBeNull();
    });

    it('shows all 24 status-only doors from December 1 at midnight in Europe/Berlin', async () => {
      MINADVENT_CALENDAR_SERVICE_MOCK.getSharedCalendar.and.resolveTo(createMinAdventSharedCalendarDto());
      fixture.detectChanges();
      await fixture.whenStable();
      component.now.set(Date.UTC(2026, 10, 30, 23, 0, 0));
      fixture.detectChanges();

      expect(component.isBeforeDecember()).toBeFalse();
      expect(fixture.nativeElement.querySelectorAll('[aria-label="T\u00fcrchen\u00fcbersicht"] > button')).toHaveSize(
        24,
      );
      expect(fixture.nativeElement.querySelectorAll('min-badge')).toHaveSize(24);
      expect(fixture.nativeElement.querySelector('button[aria-label^="T\u00fcrchen 1"]')?.className).toContain(
        'hover:translate-y-0.5',
      );
      expect(fixture.nativeElement.textContent).toContain('Ungeöffnet');
      expect(fixture.nativeElement.textContent).not.toContain('Geschlossen');
      expect(fixture.nativeElement.textContent).not.toContain('Befüllt');
      expect(fixture.nativeElement.textContent).not.toContain('Leer');
      expect(fixture.nativeElement.textContent).not.toContain('Alex');
    });

    it('renders EMPTY and FILLED doors identically as unopened when both are available', async () => {
      MINADVENT_CALENDAR_SERVICE_MOCK.getSharedCalendar.and.resolveTo(createMinAdventSharedCalendarDto());
      fixture.detectChanges();
      await fixture.whenStable();
      component.now.set(Date.UTC(2026, 11, 24, 0, 0));
      fixture.detectChanges();

      const filledDoor = fixture.nativeElement.querySelector(
        'button[aria-label="T\u00fcrchen 1, Status Ungeöffnet"]',
      ) as HTMLButtonElement;
      const emptyDoor = fixture.nativeElement.querySelector(
        'button[aria-label="T\u00fcrchen 2, Status Ungeöffnet"]',
      ) as HTMLButtonElement;

      expect(filledDoor.disabled).toBeFalse();
      expect(emptyDoor.disabled).toBeFalse();
      expect(filledDoor.className).toBe(emptyDoor.className);
      expect(filledDoor.querySelector('min-badge span')?.className).toBe(
        emptyDoor.querySelector('min-badge span')?.className,
      );
      expect(filledDoor.textContent).toContain('Ungeöffnet');
      expect(emptyDoor.textContent).toContain('Ungeöffnet');
    });

    it('keeps doors locked until their calendar day', async () => {
      MINADVENT_CALENDAR_SERVICE_MOCK.getSharedCalendar.and.resolveTo(createMinAdventSharedCalendarDto());
      fixture.detectChanges();
      await fixture.whenStable();
      component.now.set(Date.UTC(2026, 11, 1, 0, 0));
      fixture.detectChanges();

      const lockedDoor = fixture.nativeElement.querySelector(
        'button[aria-label="T\u00fcrchen 2, Status Ungeöffnet"]',
      ) as HTMLButtonElement;
      await component.selectDoor(2);

      expect(lockedDoor.disabled).toBeTrue();
      expect(component.doorError()).toBe('');
      expect(MINADVENT_CALENDAR_SERVICE_MOCK.openSharedDoor).not.toHaveBeenCalled();
    });

    it('shows only already opened doors for a closed calendar regardless of year or date', async () => {
      MINADVENT_CALENDAR_SERVICE_MOCK.getSharedCalendar.and.resolveTo(
        createMinAdventSharedCalendarDto({
          status: 'CLOSED',
          year: 1901,
          doors: Array.from({ length: 24 }, (_, index) => ({
            day: index + 1,
            status: index === 0 ? 'OPENED' : 'FILLED',
            reaction: null,
          })),
        }),
      );
      MINADVENT_CALENDAR_SERVICE_MOCK.getSharedDoor.and.resolveTo({
        day: 1,
        status: 'OPENED',
        text: 'Previously opened text',
        reaction: null,
      });
      fixture.detectChanges();
      await fixture.whenStable();
      component.now.set(Date.UTC(2026, 10, 1, 0, 0));
      fixture.detectChanges();

      const openedDoor = fixture.nativeElement.querySelector(
        'button[aria-label="T\u00fcrchen 1, Status Geöffnet"]',
      ) as HTMLButtonElement;
      const unopenedDoor = fixture.nativeElement.querySelector(
        'button[aria-label="T\u00fcrchen 2, Status Ungeöffnet"]',
      ) as HTMLButtonElement;
      await component.selectDoor(1);

      expect(component.isBeforeDecember()).toBeFalse();
      expect(openedDoor.disabled).toBeFalse();
      expect(unopenedDoor.disabled).toBeTrue();
      expect(MINADVENT_CALENDAR_SERVICE_MOCK.getSharedDoor).toHaveBeenCalledWith('shared-token', 1);
      expect(MINADVENT_CALENDAR_SERVICE_MOCK.openSharedDoor).not.toHaveBeenCalled();
      expect(component.selectedDoor()?.text).toBe('Previously opened text');
    });
  });

  describe('loadCalendar()', () => {
    it('shows a neutral message for an unavailable shared token', async () => {
      MINADVENT_CALENDAR_SERVICE_MOCK.getSharedCalendar.and.rejectWith(new HttpErrorResponse({ status: 404 }));
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent).toContain('Dieser Adventskalender ist nicht verfügbar.');
      expect(fixture.nativeElement.textContent).not.toContain('Alex');
    });

    it('shows a retryable message for other request errors', async () => {
      MINADVENT_CALENDAR_SERVICE_MOCK.getSharedCalendar.and.rejectWith(new HttpErrorResponse({ status: 500 }));
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent).toContain('Der Adventskalender konnte nicht geladen werden.');
      expect(fixture.nativeElement.querySelector('button')?.textContent).toContain('Erneut laden');
    });
  });

  describe('selectDoor()', () => {
    it('announces while a door request is pending', async () => {
      MINADVENT_CALENDAR_SERVICE_MOCK.getSharedCalendar.and.resolveTo(createMinAdventSharedCalendarDto());
      let resolveOpening!: (value: MinAdventSharedDoorOpenResponseDto) => void;
      MINADVENT_CALENDAR_SERVICE_MOCK.openSharedDoor.and.returnValue(
        new Promise<MinAdventSharedDoorOpenResponseDto>((resolve) => {
          resolveOpening = resolve;
        }),
      );
      fixture.detectChanges();
      await fixture.whenStable();
      component.now.set(Date.UTC(2026, 11, 1, 0, 0));

      const opening = component.selectDoor(1);
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('output[role="status"][aria-live="polite"]')?.textContent).toContain(
        'Türcheninhalt wird geladen',
      );

      resolveOpening({ day: 1, status: 'OPENED', version: 2, firstOpened: true, text: '', reaction: null });
      await opening;
    });

    it('opens a filled unlocked door and displays the first-open animation', async () => {
      MINADVENT_CALENDAR_SERVICE_MOCK.getSharedCalendar.and.resolveTo(createMinAdventSharedCalendarDto());
      MINADVENT_CALENDAR_SERVICE_MOCK.openSharedDoor.and.resolveTo({
        day: 1,
        status: 'OPENED',
        version: 2,
        firstOpened: true,
        text: 'Surprise\n\nSecond line',
        reaction: null,
      });
      fixture.detectChanges();
      await fixture.whenStable();
      component.now.set(Date.UTC(2026, 11, 1, 0, 0));

      await component.selectDoor(1);

      expect(MINADVENT_CALENDAR_SERVICE_MOCK.openSharedDoor).toHaveBeenCalledWith('shared-token', 1, 1);
      expect(component.selectedDoor()?.day).toBe(1);
      expect(component.animateDoor()).toBeTrue();
      expect(component.calendar()?.version).toBe(2);
      fixture.detectChanges();
      const animatedContent = fixture.nativeElement.querySelector('.minadvent-first-open') as HTMLElement;
      expect(animatedContent).toBeTruthy();
      expect(getComputedStyle(animatedContent).animationName).toContain('minadvent-door-reveal');
      expect(fixture.nativeElement.querySelector('min-dialog')).toBeTruthy();
    });

    it('uses a read-only GET to show an already opened door', async () => {
      const calendar = createMinAdventSharedCalendarDto({
        doors: Array.from({ length: 24 }, (_, index) => ({
          day: index + 1,
          status: index === 0 ? 'OPENED' : 'EMPTY',
          reaction: null,
        })),
      });
      MINADVENT_CALENDAR_SERVICE_MOCK.getSharedCalendar.and.resolveTo(calendar);
      MINADVENT_CALENDAR_SERVICE_MOCK.getSharedDoor.and.resolveTo({
        day: 1,
        status: 'OPENED',
        text: 'Previously opened text',
        reaction: null,
      });
      fixture.detectChanges();
      await fixture.whenStable();
      component.now.set(Date.UTC(2026, 11, 1, 0, 0));

      await component.selectDoor(1);

      expect(MINADVENT_CALENDAR_SERVICE_MOCK.getSharedDoor).toHaveBeenCalledWith('shared-token', 1);
      expect(MINADVENT_CALENDAR_SERVICE_MOCK.openSharedDoor).not.toHaveBeenCalled();
      expect(component.animateDoor()).toBeFalse();
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('button[aria-label="T\u00fcrchen 1, Status Geöffnet"]')).toBeTruthy();
      expect(fixture.nativeElement.querySelector('.minadvent-first-open')).toBeNull();
    });

    it('shows a neutral message when an available empty door is selected', async () => {
      MINADVENT_CALENDAR_SERVICE_MOCK.getSharedCalendar.and.resolveTo(createMinAdventSharedCalendarDto());
      fixture.detectChanges();
      await fixture.whenStable();
      component.now.set(Date.UTC(2026, 11, 24, 0, 0));

      await component.selectDoor(2);
      fixture.detectChanges();

      expect(component.calendar()?.doors[1].status).toBe('EMPTY');
      expect(component.doorError()).toBe('Dieses Türchen kann nicht geöffnet werden.');
      expect(component.doorError()).not.toContain('leer');
      expect(component.doorError()).not.toContain('unbefüllt');
      expect(MINADVENT_CALENDAR_SERVICE_MOCK.openSharedDoor).not.toHaveBeenCalled();
      expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
        'Dieses Türchen kann nicht geöffnet werden.',
      );
    });

    it('shows text as plain text and preserves line breaks', async () => {
      MINADVENT_CALENDAR_SERVICE_MOCK.getSharedCalendar.and.resolveTo(createMinAdventSharedCalendarDto());
      MINADVENT_CALENDAR_SERVICE_MOCK.openSharedDoor.and.resolveTo({
        day: 1,
        status: 'OPENED',
        version: 2,
        firstOpened: true,
        text: '<script>literal text</script>\n\nSecond line',
        reaction: null,
      });
      fixture.detectChanges();
      await fixture.whenStable();
      component.now.set(Date.UTC(2026, 11, 1, 0, 0));

      await component.selectDoor(1);
      fixture.detectChanges();

      const textContent: HTMLElement = fixture.nativeElement.querySelector('section');
      expect(textContent.textContent).toBe('<script>literal text</script>\n\nSecond line');
      expect(textContent.classList).toContain('whitespace-pre-wrap');
      expect(textContent.children).toHaveSize(0);
      expect(fixture.nativeElement.querySelector('script')).toBeNull();
    });

    it('shows correctly encoded German error messages when opening a door fails', async () => {
      MINADVENT_CALENDAR_SERVICE_MOCK.getSharedCalendar.and.resolveTo(createMinAdventSharedCalendarDto());
      MINADVENT_CALENDAR_SERVICE_MOCK.openSharedDoor.and.rejectWith(new HttpErrorResponse({ status: 500 }));
      fixture.detectChanges();
      await fixture.whenStable();
      component.now.set(Date.UTC(2026, 11, 1, 0, 0));

      await component.selectDoor(1);

      expect(component.doorError()).toContain('Die Tür konnte nicht geöffnet werden.');
      expect(component.doorError()).not.toContain('TÃ');
    });

    it('opens a reload dialog after a lost opening response instead of retrying it', async () => {
      MINADVENT_CALENDAR_SERVICE_MOCK.getSharedCalendar.and.resolveTo(createMinAdventSharedCalendarDto());
      MINADVENT_CALENDAR_SERVICE_MOCK.openSharedDoor.and.rejectWith(new HttpErrorResponse({ status: 0 }));
      fixture.detectChanges();
      await fixture.whenStable();
      component.now.set(Date.UTC(2026, 11, 1, 0, 0));

      await component.selectDoor(1);

      expect(component.reloadRequired()).toBeTrue();
      expect(component.reloadDialogOpen()).toBeFalse();
      expect(MINADVENT_CALENDAR_SERVICE_MOCK.openSharedDoor).toHaveBeenCalledTimes(1);
      fixture.detectChanges();
      const reloadButton = Array.from(
        fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
      ).find((button) => button.textContent.trim() === 'Übersicht neu laden') as HTMLButtonElement;
      reloadButton.click();
      fixture.detectChanges();
      expect(component.reloadDialogOpen()).toBeTrue();
      expect(fixture.nativeElement.querySelector('min-dialog')).toBeTruthy();
      expect(fixture.nativeElement.textContent).toContain('Abbrechen');
      expect(fixture.nativeElement.textContent).toContain('Übersicht neu laden');

      const confirmSpy = spyOn(window, 'confirm');
      await component.reloadAfterConflict();

      expect(confirmSpy).not.toHaveBeenCalled();
      expect(MINADVENT_CALENDAR_SERVICE_MOCK.getSharedCalendar).toHaveBeenCalledTimes(2);
      expect(MINADVENT_CALENDAR_SERVICE_MOCK.openSharedDoor).toHaveBeenCalledTimes(1);
      expect(component.reloadDialogOpen()).toBeFalse();
    });

    it('closes the reload dialog without discarding the reload action', async () => {
      MINADVENT_CALENDAR_SERVICE_MOCK.getSharedCalendar.and.resolveTo(createMinAdventSharedCalendarDto());
      MINADVENT_CALENDAR_SERVICE_MOCK.openSharedDoor.and.rejectWith(new HttpErrorResponse({ status: 0 }));
      fixture.detectChanges();
      await fixture.whenStable();
      component.now.set(Date.UTC(2026, 11, 1, 0, 0));

      await component.selectDoor(1);
      component.openReloadDialog();
      fixture.detectChanges();
      const cancelButton = Array.from(
        fixture.nativeElement.querySelectorAll('min-button button') as NodeListOf<HTMLButtonElement>,
      ).find((button) => button.textContent.trim() === 'Abbrechen') as HTMLButtonElement;
      cancelButton.click();

      expect(component.reloadDialogOpen()).toBeFalse();
      expect(component.reloadRequired()).toBeTrue();
      expect(MINADVENT_CALENDAR_SERVICE_MOCK.getSharedCalendar).toHaveBeenCalledTimes(1);
    });

    it('shows the reload dialog after a version conflict', async () => {
      MINADVENT_CALENDAR_SERVICE_MOCK.getSharedCalendar.and.resolveTo(createMinAdventSharedCalendarDto());
      MINADVENT_CALENDAR_SERVICE_MOCK.openSharedDoor.and.rejectWith(new HttpErrorResponse({ status: 409 }));
      fixture.detectChanges();
      await fixture.whenStable();
      component.now.set(Date.UTC(2026, 11, 1, 0, 0));

      await component.selectDoor(1);

      expect(component.reloadRequired()).toBeTrue();
      expect(component.reloadDialogOpen()).toBeTrue();
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('min-dialog')).toBeTruthy();
      expect(fixture.nativeElement.querySelector('section[role="alert"]')).toBeNull();
      expect(fixture.nativeElement.textContent).toContain('Abbrechen');
      expect(fixture.nativeElement.textContent).toContain('Übersicht neu laden');
    });

    describe('updateDoorReaction()', () => {
      it('sets, changes, and removes a reaction while updating the shared version', async () => {
        MINADVENT_CALENDAR_SERVICE_MOCK.getSharedCalendar.and.resolveTo(
          createMinAdventSharedCalendarDto({
            version: 4,
            doors: Array.from({ length: 24 }, (_, index) => ({
              day: index + 1,
              status: index === 0 ? 'OPENED' : 'EMPTY',
              reaction: null,
            })),
          }),
        );
        MINADVENT_CALENDAR_SERVICE_MOCK.getSharedDoor.and.resolveTo({
          day: 1,
          status: 'OPENED',
          text: 'Opened content',
          reaction: null,
        });
        MINADVENT_CALENDAR_SERVICE_MOCK.updateSharedDoorReaction.and.resolveTo({
          day: 1,
          reaction: '😍',
          version: 5,
        });
        fixture.detectChanges();
        await fixture.whenStable();
        component.now.set(Date.UTC(2026, 11, 1, 0, 0));
        await component.selectDoor(1);

        await component.updateDoorReaction('😍');

        expect(MINADVENT_CALENDAR_SERVICE_MOCK.updateSharedDoorReaction).toHaveBeenCalledWith('shared-token', 1, {
          expectedVersion: 4,
          reaction: '😍',
        });
        expect(component.calendar()?.version).toBe(5);
        expect(component.calendar()?.doors[0].reaction).toBe('😍');
        expect(component.selectedDoor()?.reaction).toBe('😍');
        fixture.detectChanges();
        expect(
          fixture.nativeElement
            .querySelector('min-card-button button[aria-pressed="true"]')
            ?.getAttribute('aria-label'),
        ).toBe('Reaktion 😍');
        expect(
          Array.from(fixture.nativeElement.querySelectorAll('min-button button') as NodeListOf<HTMLButtonElement>).some(
            (button) => button.textContent?.includes('Reaktion entfernen'),
          ),
        ).toBeTrue();

        MINADVENT_CALENDAR_SERVICE_MOCK.updateSharedDoorReaction.and.resolveTo({
          day: 1,
          reaction: null,
          version: 6,
        });
        await component.updateDoorReaction(null);

        expect(MINADVENT_CALENDAR_SERVICE_MOCK.updateSharedDoorReaction).toHaveBeenCalledWith('shared-token', 1, {
          expectedVersion: 5,
          reaction: null,
        });
        expect(component.calendar()?.version).toBe(6);
        expect(component.selectedDoor()?.reaction).toBeNull();
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('min-card-button button[aria-pressed="true"]')).toBeNull();
      });

      it('keeps a closed calendar reaction readable and prevents changes', async () => {
        MINADVENT_CALENDAR_SERVICE_MOCK.getSharedCalendar.and.resolveTo(
          createMinAdventSharedCalendarDto({
            status: 'CLOSED',
            doors: Array.from({ length: 24 }, (_, index) => ({
              day: index + 1,
              status: index === 0 ? 'OPENED' : 'EMPTY',
              reaction: index === 0 ? '❤️' : null,
            })),
          }),
        );
        MINADVENT_CALENDAR_SERVICE_MOCK.getSharedDoor.and.resolveTo({
          day: 1,
          status: 'OPENED',
          text: 'Opened content',
          reaction: '❤️',
        });
        fixture.detectChanges();
        await fixture.whenStable();
        await component.selectDoor(1);
        fixture.detectChanges();

        await component.updateDoorReaction('😂');

        expect(component.selectedDoor()?.reaction).toBe('❤️');
        expect(MINADVENT_CALENDAR_SERVICE_MOCK.updateSharedDoorReaction).not.toHaveBeenCalled();
        expect(fixture.nativeElement.textContent).toContain('Reaktionen sind nur lesbar.');
        expect(
          Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>).some(
            (button) => button.textContent.trim() === 'Reaktion entfernen',
          ),
        ).toBeFalse();
      });

      it('requires explicit reload after a reaction version conflict', async () => {
        MINADVENT_CALENDAR_SERVICE_MOCK.getSharedCalendar.and.resolveTo(
          createMinAdventSharedCalendarDto({
            doors: Array.from({ length: 24 }, (_, index) => ({
              day: index + 1,
              status: index === 0 ? 'OPENED' : 'EMPTY',
              reaction: null,
            })),
          }),
        );
        MINADVENT_CALENDAR_SERVICE_MOCK.getSharedDoor.and.resolveTo({
          day: 1,
          status: 'OPENED',
          text: 'Opened content',
          reaction: null,
        });
        MINADVENT_CALENDAR_SERVICE_MOCK.updateSharedDoorReaction.and.rejectWith(new HttpErrorResponse({ status: 409 }));
        fixture.detectChanges();
        await fixture.whenStable();
        component.now.set(Date.UTC(2026, 11, 1, 0, 0));
        await component.selectDoor(1);

        await component.updateDoorReaction('🥹');
        fixture.detectChanges();

        expect(component.reloadRequired()).toBeTrue();
        expect(component.reloadDialogOpen()).toBeTrue();
        expect(fixture.nativeElement.textContent).toContain('Übersicht neu laden');
        const dialogs = Array.from(fixture.nativeElement.querySelectorAll('min-dialog') as NodeListOf<HTMLElement>);
        expect(dialogs).toHaveSize(2);
        expect(dialogs[0].textContent).toContain('Opened content');
        expect(dialogs[1].textContent).toContain('Abbrechen');
      });

      it('shows reaction errors inside the opened door dialog', async () => {
        MINADVENT_CALENDAR_SERVICE_MOCK.getSharedCalendar.and.resolveTo(
          createMinAdventSharedCalendarDto({
            doors: Array.from({ length: 24 }, (_, index) => ({
              day: index + 1,
              status: index === 0 ? 'OPENED' : 'EMPTY',
              reaction: null,
            })),
          }),
        );
        MINADVENT_CALENDAR_SERVICE_MOCK.getSharedDoor.and.resolveTo({
          day: 1,
          status: 'OPENED',
          text: 'Opened content',
          reaction: null,
        });
        MINADVENT_CALENDAR_SERVICE_MOCK.updateSharedDoorReaction.and.rejectWith(new HttpErrorResponse({ status: 429 }));
        fixture.detectChanges();
        await fixture.whenStable();
        component.now.set(Date.UTC(2026, 11, 1, 0, 0));
        await component.selectDoor(1);

        await component.updateDoorReaction('🥹');
        fixture.detectChanges();

        const alert = fixture.nativeElement.querySelector('section[role="alert"]') as HTMLElement | null;
        expect(alert).not.toBeNull();
        expect(alert?.closest('min-dialog')).not.toBeNull();
        expect(alert?.textContent).toContain('Zu viele Reaktionen in kurzer Zeit.');
        expect(component.reloadDialogOpen()).toBeFalse();
      });
    });
  });
});
