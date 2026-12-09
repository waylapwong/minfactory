import { HttpErrorResponse } from '@angular/common/http';
import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { MINADVENT_ACTIVATED_ROUTE_MOCK } from '../../mocks/minadvent-calendar.component.mock';
import { createMinAdventCalendar } from '../../mocks/minadvent-calendar.mock';
import { MINADVENT_CALENDAR_SERVICE_MOCK } from '../../mocks/minadvent-calendar.service.mock';
import { MinAdventCalendarService } from '../../services/minadvent-calendar.service';
import { MinAdventCalendarComponent } from './minadvent-calendar.component';

describe('MinAdventCalendarComponent', () => {
  let component: MinAdventCalendarComponent;
  let fixture: ComponentFixture<MinAdventCalendarComponent>;

  beforeEach(async () => {
    MINADVENT_ACTIVATED_ROUTE_MOCK.snapshot.paramMap = convertToParamMap({});
    MINADVENT_CALENDAR_SERVICE_MOCK.createCalendar.mockClear();
    MINADVENT_CALENDAR_SERVICE_MOCK.getCalendar.mockClear();
    MINADVENT_CALENDAR_SERVICE_MOCK.getSharing.mockClear();
    MINADVENT_CALENDAR_SERVICE_MOCK.updateCalendar.mockClear();
    MINADVENT_CALENDAR_SERVICE_MOCK.updateDoor.mockClear();
    MINADVENT_CALENDAR_SERVICE_MOCK.closeDoor.mockClear();
    MINADVENT_CALENDAR_SERVICE_MOCK.updateSharing.mockClear();
    MINADVENT_CALENDAR_SERVICE_MOCK.updateStatus.mockClear();
    MINADVENT_CALENDAR_SERVICE_MOCK.rotateSharingToken.mockClear();

    await TestBed.configureTestingModule({
      imports: [MinAdventCalendarComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: ActivatedRoute, useValue: MINADVENT_ACTIVATED_ROUTE_MOCK },
        { provide: MinAdventCalendarService, useValue: MINADVENT_CALENDAR_SERVICE_MOCK },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MinAdventCalendarComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  describe('getDoorOpenedAtLabel()', () => {
    it('renders the opening timestamp in the selected door details', () => {
      const calendar = createMinAdventCalendar({
        doors: [
          {
            day: 1,
            status: 'OPENED',
            text: 'Surprise',
            openedAt: '2026-12-01T10:15:53.000Z',
            reaction: null,
          },
        ],
      });
      component.calendar.set(calendar);
      component.selectDoor(calendar.doors[0]);
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent).toContain('01.12.2026, 11:15 Uhr');
    });

    it('formats the saved timestamp to the minute in Europe/Berlin', () => {
      expect(
        component.getDoorOpenedAtLabel({
          day: 1,
          status: 'OPENED',
          text: '',
          openedAt: '2026-12-01T10:15:53.000Z',
          reaction: null,
        }),
      ).toBe('01.12.2026, 11:15 Uhr');
    });

    it('labels legacy opened doors without a timestamp and omits the label for unopened doors', () => {
      expect(
        component.getDoorOpenedAtLabel({ day: 1, status: 'OPENED', text: '', openedAt: null, reaction: null }),
      ).toBe('Öffnungszeitpunkt unbekannt');
      expect(
        component.getDoorOpenedAtLabel({ day: 2, status: 'FILLED', text: '', openedAt: null, reaction: null }),
      ).toBeNull();
    });
  });

  it('renders opened doors as details without an editing form or character count', () => {
    const calendar = createMinAdventCalendar({
      doors: [
        {
          day: 1,
          status: 'OPENED',
          text: 'Opened text',
          openedAt: '2026-12-01T10:15:00.000Z',
          reaction: '🥹',
        },
      ],
    });
    component.calendar.set(calendar);
    component.selectDoor(calendar.doors[0]);
    fixture.detectChanges();

    const dialog: HTMLDialogElement = fixture.nativeElement.querySelector('min-dialog dialog');
    const statusBadge: HTMLElement = fixture.nativeElement.querySelector('min-dialog min-badge span');
    const reactionSection: HTMLElement = fixture.nativeElement.querySelector(
      'min-dialog [aria-label="Reaktion des Empfängers"]',
    );

    expect(dialog.getAttribute('aria-label')).toBe('Türchen 1');
    expect(dialog.textContent).not.toContain('bearbeiten');
    expect(dialog.querySelector('textarea#door-text')).toBeNull();
    expect(dialog.textContent).not.toContain('/ 512 Zeichen');
    expect(dialog.querySelector('[aria-label="Türcheninhalt"]')?.textContent).toContain('Opened text');
    expect(dialog.textContent).toContain('01.12.2026, 11:15 Uhr');
    expect(dialog.querySelector('p.text-gray-600')?.textContent).toBe('01.12.2026, 11:15 Uhr');
    expect(reactionSection.textContent).toContain('Reaktion des Empfängers');
    expect(reactionSection.textContent).toContain('🥹');
    expect(reactionSection.classList).toContain('text-center');
    expect(reactionSection.querySelector('p.text-4xl')?.textContent).toBe('🥹');
    expect(statusBadge.classList).toContain('border-green-500');
    expect(dialog.querySelector('p.whitespace-pre-wrap')?.classList).toContain('border-gray-500');
    expect(dialog.querySelector('p.whitespace-pre-wrap')?.classList).toContain('border-4');
  });

  it('keeps the dialog close action available but omits door-closing and reaction actions for an archived calendar', () => {
    const calendar = createMinAdventCalendar({
      status: 'ARCHIVED',
      doors: [
        {
          day: 1,
          status: 'OPENED',
          text: 'First line\n\nSecond line',
          openedAt: '2026-12-01T10:15:00.000Z',
          reaction: null,
        },
      ],
    });
    component.calendar.set(calendar);
    component.selectDoor(calendar.doors[0]);
    fixture.detectChanges();

    const dialog: HTMLDialogElement = fixture.nativeElement.querySelector('min-dialog dialog');
    const content: HTMLElement = dialog.querySelector('[aria-label="Türcheninhalt"]') as HTMLElement;

    expect(dialog.textContent).toContain('Kalender ist archiviert');
    expect(dialog.textContent).not.toContain('Um den Inhalt zu bearbeiten');
    expect(dialog.querySelector('[aria-label="Reaktion des Empfängers"]')).toBeNull();
    expect(dialog.querySelector('textarea#door-text')).toBeNull();
    expect(dialog.querySelector('footer')?.textContent).toContain('Schließen');
    expect(dialog.querySelector('min-collapsible')).toBeNull();
    expect(content.textContent).toBe('First line\n\nSecond line');
    expect(content.querySelector('p')?.classList).toContain('whitespace-pre-wrap');
  });

  it('closes the dialog without changing an opened door and resets the disclosure when reopened', () => {
    const calendar = createMinAdventCalendar({
      status: 'PUBLISHED',
      version: 4,
      doors: [
        {
          day: 1,
          status: 'OPENED',
          text: 'Opened text',
          openedAt: '2026-12-01T10:15:00.000Z',
          reaction: '🥹',
        },
      ],
    });
    const door = calendar.doors[0];
    component.calendar.set(calendar);
    component.selectDoor(door);
    fixture.detectChanges();

    let dialog: HTMLDialogElement = fixture.nativeElement.querySelector('min-dialog dialog');
    let disclosure: HTMLDetailsElement = dialog.querySelector('min-collapsible details') as HTMLDetailsElement;
    expect(disclosure.open).toBe(false);

    const summary: HTMLElement = disclosure.querySelector('summary') as HTMLElement;
    summary.click();
    fixture.detectChanges();
    expect(disclosure.open).toBe(true);

    summary.click();
    fixture.detectChanges();
    expect(disclosure.open).toBe(false);
    expect(MINADVENT_CALENDAR_SERVICE_MOCK.closeDoor).not.toHaveBeenCalled();
    expect(MINADVENT_CALENDAR_SERVICE_MOCK.updateDoor).not.toHaveBeenCalled();
    expect(MINADVENT_CALENDAR_SERVICE_MOCK.updateCalendar).not.toHaveBeenCalled();
    expect(component.calendar()).toEqual(calendar);

    const closeButton: HTMLButtonElement = dialog.querySelector('footer button') as HTMLButtonElement;
    expect(closeButton.textContent).toContain('Schließen');
    closeButton.click();
    fixture.detectChanges();

    expect(component.selectedDoor()).toBeNull();
    expect(component.calendar()).toEqual(calendar);
    expect(MINADVENT_CALENDAR_SERVICE_MOCK.closeDoor).not.toHaveBeenCalled();
    expect(MINADVENT_CALENDAR_SERVICE_MOCK.updateDoor).not.toHaveBeenCalled();
    expect(MINADVENT_CALENDAR_SERVICE_MOCK.updateCalendar).not.toHaveBeenCalled();

    component.selectDoor(door);
    fixture.detectChanges();
    dialog = fixture.nativeElement.querySelector('min-dialog dialog');
    disclosure = dialog.querySelector('min-collapsible details') as HTMLDetailsElement;
    expect(disclosure.open).toBe(false);
  });

  it('closes the opened-door dialog through the X without changing the door or calendar version', () => {
    const calendar = createMinAdventCalendar({
      status: 'PUBLISHED',
      version: 4,
      doors: [
        {
          day: 1,
          status: 'OPENED',
          text: 'Opened text',
          openedAt: '2026-12-01T10:15:00.000Z',
          reaction: '🥹',
        },
      ],
    });
    component.calendar.set(calendar);
    component.selectDoor(calendar.doors[0]);
    fixture.detectChanges();

    const dialog: HTMLDialogElement = fixture.nativeElement.querySelector('min-dialog dialog');
    const xButton: HTMLButtonElement = dialog.querySelector('button[aria-label="Schließen"]') as HTMLButtonElement;
    xButton.click();
    fixture.detectChanges();

    expect(component.selectedDoor()).toBeNull();
    expect(component.calendar()).toEqual(calendar);
    expect(MINADVENT_CALENDAR_SERVICE_MOCK.closeDoor).not.toHaveBeenCalled();
    expect(MINADVENT_CALENDAR_SERVICE_MOCK.updateDoor).not.toHaveBeenCalled();
    expect(MINADVENT_CALENDAR_SERVICE_MOCK.updateCalendar).not.toHaveBeenCalled();
  });

  describe('ngOnInit()', () => {
    it('loads an existing calendar and populates its metadata form', async () => {
      MINADVENT_CALENDAR_SERVICE_MOCK.getCalendar.mockResolvedValue(createMinAdventCalendar());
      MINADVENT_ACTIVATED_ROUTE_MOCK.snapshot.paramMap = convertToParamMap({ id: 'calendar-id' });

      component.ngOnInit();
      await fixture.whenStable();

      expect(MINADVENT_CALENDAR_SERVICE_MOCK.getCalendar).toHaveBeenCalledWith('calendar-id');
      expect(component.calendar()?.id).toBe('calendar-id');
      expect(component.form.getRawValue()).toEqual({
        dedication: '',
        recipientName: 'Alex',
        title: 'Adventskalender',
        year: 2026,
      });
      expect(component.isLoading()).toBe(false);
    });

    it('disables metadata fields for an archived calendar', async () => {
      MINADVENT_CALENDAR_SERVICE_MOCK.getCalendar.mockResolvedValue(createMinAdventCalendar({ status: 'ARCHIVED' }));
      MINADVENT_ACTIVATED_ROUTE_MOCK.snapshot.paramMap = convertToParamMap({ id: 'calendar-id' });

      component.ngOnInit();
      await fixture.whenStable();

      expect(component.form.controls.title.disabled).toBe(true);
      expect(component.form.controls.recipientName.disabled).toBe(true);
      expect(component.form.controls.dedication.disabled).toBe(true);
    });
  });

  describe('calendar tabs', () => {
    it('starts on the doors tab and preserves settings edits when switching tabs', () => {
      component.calendar.set(createMinAdventCalendar());
      component.form.controls.title.setValue('Local draft');
      fixture.detectChanges();

      const tabs: NodeListOf<HTMLButtonElement> = fixture.nativeElement.querySelectorAll('button[role="tab"]');
      const initialUrl = window.location.href;

      expect(tabs).toHaveLength(3);
      expect(tabs[0].textContent).toContain('Türchen');
      expect(tabs[0].getAttribute('aria-selected')).toBe('true');

      tabs[1].click();
      fixture.detectChanges();
      tabs[2].click();
      fixture.detectChanges();

      expect(tabs[2].getAttribute('aria-selected')).toBe('true');
      expect((fixture.nativeElement.querySelector('input#edit-calendar-title') as HTMLInputElement).value).toBe(
        'Local draft',
      );
      expect(window.location.href).toBe(initialUrl);
    });

    it('shows the current calendar context independently of the selected tab', () => {
      component.calendar.set(createMinAdventCalendar({ title: 'Updated title', recipientName: 'Sam' }));
      fixture.detectChanges();

      const context: HTMLElement = fixture.nativeElement.querySelector('[aria-label="Kalenderübersicht"]');

      expect(context.textContent).toContain('Updated title');
      expect(context.textContent).toContain('Sam');
      expect(context.textContent).toContain('2026');
      expect(context.textContent).toContain('Entwurf');
      expect(context.classList).toContain('border-4');
      expect(context.classList).toContain('border-gray-300');
    });

    it('uses green only for published calendars and gray for drafts and archives', () => {
      for (const status of ['DRAFT', 'PUBLISHED', 'ARCHIVED'] as const) {
        component.calendar.set(createMinAdventCalendar({ status }));
        fixture.detectChanges();

        const statusBadge: HTMLElement = fixture.nativeElement.querySelector(
          '[aria-label="Kalenderübersicht"] min-badge span',
        );
        expect(statusBadge.classList).toContain(status === 'PUBLISHED' ? 'bg-green-100' : 'bg-gray-100');
      }
    });

    it('uses blue for settings save actions', () => {
      component.calendar.set(createMinAdventCalendar());
      fixture.detectChanges();

      const tabs: NodeListOf<HTMLButtonElement> = fixture.nativeElement.querySelectorAll('button[role="tab"]');
      tabs[2].click();
      fixture.detectChanges();

      const saveButtons: HTMLButtonElement[] = Array.from(
        fixture.nativeElement.querySelectorAll(
          'section[aria-label="Einstellungen"] button',
        ) as NodeListOf<HTMLButtonElement>,
      ).filter((button) => button.textContent?.toLocaleLowerCase().includes('speichern'));

      expect(saveButtons).toHaveLength(3);
      expect(saveButtons.every((button) => button.classList.contains('bg-blue-300'))).toBe(true);
    });

    it('removes redundant tab headings and keeps the year setting concise', () => {
      component.calendar.set(createMinAdventCalendar());
      fixture.detectChanges();

      const headings: string[] = Array.from(
        fixture.nativeElement.querySelectorAll('h2') as NodeListOf<HTMLHeadingElement>,
      ).map((heading: HTMLHeadingElement) => heading.textContent?.trim() ?? '');
      const settings: HTMLElement = fixture.nativeElement.querySelector(
        'section[aria-label="Einstellungen"]',
      ) as HTMLElement;
      const dedication: HTMLTextAreaElement = fixture.nativeElement.querySelector(
        'textarea#calendar-dedication',
      ) as HTMLTextAreaElement;

      expect(headings).not.toContain('Türchen');
      expect(headings).not.toContain('Freigabe');
      expect(headings).not.toContain('Einstellungen');
      expect(settings.textContent).toContain('Kalenderjahr 2026');
      expect(settings.textContent).not.toContain('unveränderlich');
      expect(dedication.getAttribute('rows')).toBe('3');
    });

    it('uses a restrained destructive variant for revoking the sharing link', () => {
      component.calendar.set(createMinAdventCalendar({ published: true, status: 'PUBLISHED' }));
      fixture.detectChanges();

      const revokeButton: HTMLButtonElement | undefined = Array.from(
        fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
      ).find((button: HTMLButtonElement) => button.textContent?.trim() === 'Freigabe widerrufen');

      expect(revokeButton?.classList).toContain('bg-red-300');
    });

    it('shows a truncated, directly openable link and grouped sharing actions', () => {
      const url = `https://example.test/minadvent/shared/${'a'.repeat(300)}`;
      component.calendar.set(createMinAdventCalendar({ published: true, status: 'PUBLISHED' }));
      component.sharedUrl.set(url);
      fixture.detectChanges();

      const tabs: NodeListOf<HTMLButtonElement> = fixture.nativeElement.querySelectorAll('button[role="tab"]');
      tabs[1].click();
      fixture.detectChanges();

      const shareSection: HTMLElement = fixture.nativeElement.querySelector(
        'section[aria-label="Freigabe"]',
      ) as HTMLElement;
      const link: HTMLAnchorElement = shareSection.querySelector('a') as HTMLAnchorElement;
      const actions: HTMLElement = shareSection.querySelector('[aria-label="Freigabeaktionen"]') as HTMLElement;
      const actionButtons: HTMLButtonElement[] = Array.from(actions.querySelectorAll('button'));
      const accessSection: HTMLElement = shareSection.querySelector('[aria-label="Zugriff verwalten"]') as HTMLElement;
      const accessButtons: HTMLButtonElement[] = Array.from(accessSection.querySelectorAll('button'));

      expect(shareSection.textContent).toContain('Der Kalender ist über einen Freigabelink erreichbar.');
      expect(shareSection.textContent).not.toContain('Freigegeben');
      expect(link.getAttribute('href')).toBe(url);
      expect(link.getAttribute('title')).toBe(url);
      expect(link.getAttribute('target')).toBe('_blank');
      expect(link.getAttribute('rel')).toBe('noopener noreferrer');
      expect(link.textContent?.trim()).toBe(url);
      expect(link.classList).toContain('truncate');
      expect(link.classList).toContain('min-w-0');
      expect(actions.classList).toContain('sm:flex-row');
      expect(actionButtons.map((button) => button.textContent?.trim())).toEqual(['Link kopieren', 'Teilen']);
      expect(actionButtons[0].classList).toContain('bg-white');
      expect(actionButtons[1].classList).toContain('bg-white');
      expect(actionButtons[0].querySelector('img')?.getAttribute('src')).toBe('assets/svgs/minfactory/ui/copy.svg');
      expect(actionButtons[1].querySelector('img')?.getAttribute('src')).toBe('assets/svgs/minrps/share.svg');

      expect(accessSection.textContent).toContain('Zugriff verwalten');
      expect(accessSection.textContent).toContain('Ersetzt den bisherigen Freigabelink. Der alte Link wird ungültig.');
      expect(accessSection.textContent).toContain('Entzieht dem Empfänger den Zugriff auf den Kalender.');
      expect(accessButtons.map((button) => button.textContent?.trim())).toEqual([
        'Link erneuern',
        'Freigabe widerrufen',
      ]);
      expect(accessButtons[0].classList).toContain('bg-blue-300');
      expect(accessButtons[0].querySelector('img')?.getAttribute('src')).toBe('assets/svgs/minfactory/ui/refresh.svg');
      expect(accessButtons[1].classList).toContain('bg-red-300');
      expect(accessButtons[1].querySelector('img')?.getAttribute('src')).toBe('assets/svgs/minrps/delete.svg');

      accessButtons[0].click();
      fixture.detectChanges();
      let confirmation: HTMLDialogElement = fixture.nativeElement.querySelector('min-dialog dialog');
      expect(confirmation.getAttribute('aria-label')).toBe('Freigabelink erneuern?');
      expect(confirmation.textContent).toContain(
        'Der bisherige Link wird sofort ungültig und durch einen neuen Link ersetzt.',
      );
      expect(
        Array.from(confirmation.querySelectorAll('button')).find((button) => button.textContent?.includes('Bestätigen'))
          ?.classList,
      ).toContain('bg-blue-300');
      expect(
        Array.from(confirmation.querySelectorAll('button'))
          .map((button) => button.textContent?.trim())
          .filter((text) => text === 'Bestätigen' || text === 'Abbrechen'),
      ).toEqual(['Bestätigen', 'Abbrechen']);
      expect(
        Array.from(confirmation.querySelectorAll('div')).find((element) =>
          element.classList.contains('sm:justify-end'),
        ),
      ).toBeTruthy();
      Array.from(confirmation.querySelectorAll('button'))
        .find((button) => button.textContent?.includes('Abbrechen'))
        ?.click();
      fixture.detectChanges();

      accessButtons[1].click();
      fixture.detectChanges();
      confirmation = fixture.nativeElement.querySelector('min-dialog dialog');
      expect(confirmation.getAttribute('aria-label')).toBe('Freigabe widerrufen?');
      expect(confirmation.textContent).toContain('Der aktuelle Link wird sofort ungültig.');
      expect(
        Array.from(confirmation.querySelectorAll('button')).find((button) => button.textContent?.includes('Bestätigen'))
          ?.classList,
      ).toContain('bg-red-300');
    });

    it('makes publishing the central action for a draft calendar', () => {
      component.calendar.set(createMinAdventCalendar({ published: false, status: 'DRAFT' }));
      fixture.detectChanges();

      const tabs: NodeListOf<HTMLButtonElement> = fixture.nativeElement.querySelectorAll('button[role="tab"]');
      tabs[1].click();
      fixture.detectChanges();

      const shareSection: HTMLElement = fixture.nativeElement.querySelector(
        'section[aria-label="Freigabe"]',
      ) as HTMLElement;
      const publishButton: HTMLButtonElement = shareSection.querySelector('button') as HTMLButtonElement;

      expect(shareSection.textContent).toContain('Veröffentliche den Kalender, um einen Freigabelink zu erstellen.');
      expect(shareSection.textContent).not.toContain('privat');
      expect(shareSection.querySelector('a')).toBeNull();
      expect(shareSection.querySelector('[aria-label="Zugriff verwalten"]')).toBeNull();
      expect(publishButton.textContent).toContain('Kalender veröffentlichen');
      expect(publishButton.classList).toContain('bg-green-300');

      publishButton.click();
      fixture.detectChanges();
      const confirmation: HTMLDialogElement = fixture.nativeElement.querySelector('min-dialog dialog');
      expect(
        Array.from(confirmation.querySelectorAll('button')).find((button) => button.textContent?.includes('Bestätigen'))
          ?.classList,
      ).toContain('bg-green-300');
    });

    it('uses green for the restore action and confirmation', () => {
      component.calendar.set(createMinAdventCalendar({ published: true, status: 'ARCHIVED' }));
      fixture.detectChanges();

      const tabs: NodeListOf<HTMLButtonElement> = fixture.nativeElement.querySelectorAll('button[role="tab"]');
      tabs[2].click();
      fixture.detectChanges();

      const restoreButton: HTMLButtonElement | undefined = Array.from(
        fixture.nativeElement.querySelectorAll(
          'section[aria-label="Einstellungen"] button',
        ) as NodeListOf<HTMLButtonElement>,
      ).find((button) => button.textContent?.includes('Kalender wiederherstellen'));
      expect(restoreButton?.classList).toContain('bg-green-300');

      restoreButton?.click();
      fixture.detectChanges();
      const confirmation: HTMLDialogElement = fixture.nativeElement.querySelector('min-dialog dialog');
      expect(
        Array.from(confirmation.querySelectorAll('button')).find((button) => button.textContent?.includes('Bestätigen'))
          ?.classList,
      ).toContain('bg-green-300');
    });

    it('keeps link sharing available but hides access management for archived calendars', () => {
      component.calendar.set(createMinAdventCalendar({ published: true, status: 'ARCHIVED' }));
      component.sharedUrl.set('https://example.test/minadvent/shared/archived-calendar');
      fixture.detectChanges();

      const tabs: NodeListOf<HTMLButtonElement> = fixture.nativeElement.querySelectorAll('button[role="tab"]');
      tabs[1].click();
      fixture.detectChanges();

      const shareSection: HTMLElement = fixture.nativeElement.querySelector(
        'section[aria-label="Freigabe"]',
      ) as HTMLElement;
      const accessSection: HTMLElement = shareSection.querySelector('[aria-label="Zugriff verwalten"]') as HTMLElement;
      const primaryActions: HTMLElement = shareSection.querySelector('[aria-label="Freigabeaktionen"]') as HTMLElement;

      expect(shareSection.querySelector('a')?.getAttribute('href')).toBe(
        'https://example.test/minadvent/shared/archived-calendar',
      );
      expect(primaryActions.querySelectorAll('button')).toHaveLength(2);
      expect(accessSection.textContent).toContain(
        'Freigabe und Link können erst nach dem Wiederherstellen geändert werden.',
      );
      expect(accessSection.querySelectorAll('button')).toHaveLength(0);
      expect(shareSection.textContent).not.toContain('Archiviert');
    });

    it('keeps the archive action and confirmation warning yellow', () => {
      component.calendar.set(createMinAdventCalendar({ published: true, status: 'PUBLISHED' }));
      fixture.detectChanges();

      const details: HTMLDetailsElement = fixture.nativeElement.querySelector(
        'min-collapsible details',
      ) as HTMLDetailsElement;
      const archiveButton: HTMLButtonElement = fixture.nativeElement.querySelector(
        'min-collapsible min-button button',
      ) as HTMLButtonElement;
      const collapsibleCard: HTMLDivElement = fixture.nativeElement.querySelector(
        'min-collapsible min-card > div',
      ) as HTMLDivElement;

      expect(details.open).toBe(false);
      expect(archiveButton.classList).toContain('bg-yellow-300');
      expect(archiveButton.textContent).toContain('Kalender archivieren');
      expect(archiveButton.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
      expect(collapsibleCard.classList).toContain('bg-yellow-100');

      details.querySelector('summary')?.click();
      fixture.detectChanges();

      expect(details.open).toBe(true);

      archiveButton.click();
      fixture.detectChanges();
      const confirmation: HTMLDialogElement = fixture.nativeElement.querySelector('min-dialog dialog');
      expect(
        Array.from(confirmation.querySelectorAll('button')).find((button) => button.textContent?.includes('Bestätigen'))
          ?.classList,
      ).toContain('bg-yellow-300');
    });
  });

  describe('door grid', () => {
    it('uses status colors and dots without changing tile size for reactions', () => {
      const calendar = createMinAdventCalendar({
        doors: [
          { day: 1, status: 'FILLED', text: 'Filled', openedAt: null, reaction: null },
          { day: 2, status: 'OPENED', text: 'Opened', openedAt: null, reaction: '🥹' },
          { day: 3, status: 'EMPTY', text: '', openedAt: null, reaction: null },
        ],
      });
      component.calendar.set(calendar);
      fixture.detectChanges();

      const filledDoor: HTMLElement = fixture.nativeElement.querySelector('[aria-label="Türchen 1, Status Befüllt"]');
      const openedDoor: HTMLElement = fixture.nativeElement.querySelector(
        '[aria-label="Türchen 2, Status Geöffnet, Empfängerreaktion 🥹"]',
      );
      const emptyDoor: HTMLElement = fixture.nativeElement.querySelector('[aria-label="Türchen 3, Status Leer"]');

      expect(filledDoor.classList).toContain('bg-blue-100');
      expect(filledDoor.classList).toContain('aspect-square');
      expect(filledDoor.textContent).toContain('Befüllt');
      expect(filledDoor.querySelector('span.rounded-full')?.classList).toContain('bg-blue-500');
      expect(filledDoor.querySelector('span.rounded-full')?.classList).toContain('top-2');
      expect(filledDoor.querySelector('span.rounded-full')?.classList).toContain('right-2');
      expect(filledDoor.querySelector('svg')).toBeNull();
      expect(filledDoor.querySelector('min-badge')).toBeNull();
      expect(openedDoor.classList).toContain('bg-green-100');
      expect(openedDoor.classList).toContain('aspect-square');
      expect(openedDoor.textContent).toContain('Geöffnet');
      expect(openedDoor.querySelector('span.rounded-full')?.classList).toContain('bg-green-500');
      expect(openedDoor.querySelector('svg')).toBeNull();
      expect(openedDoor.querySelector('span.text-lg')?.classList).toContain('absolute');
      expect(openedDoor.querySelector('span.text-lg')?.classList).toContain('top-1');
      expect(openedDoor.querySelector('span.text-lg')?.classList).toContain('left-1');
      expect(openedDoor.textContent).toContain('🥹');
      expect(openedDoor.querySelector('span.rounded-full')?.classList).toContain('top-2');
      expect(openedDoor.querySelector('span.rounded-full')?.classList).toContain('right-2');
      expect(emptyDoor.classList).toContain('bg-yellow-100');
      expect(emptyDoor.classList).toContain('aspect-square');
      expect(emptyDoor.textContent).toContain('Leer');
      expect(emptyDoor.querySelector('span.rounded-full')?.classList).toContain('bg-yellow-500');
      expect(emptyDoor.querySelector('svg')).toBeNull();
      expect(emptyDoor.querySelector('min-badge')).toBeNull();
      const statusSummary: HTMLElement = fixture.nativeElement.querySelector('[aria-label="Türchenstatus"]');
      expect(statusSummary.textContent).toContain('1 leer');
      expect(statusSummary.textContent).toContain('1 befüllt');
      expect(statusSummary.textContent).toContain('1 geöffnet');
      expect(fixture.nativeElement.textContent).not.toContain('von 24 Türchen befüllt');
    });
  });

  describe('saveDedication()', () => {
    it('saves a multi-line dedication with the current global version', async () => {
      const current = createMinAdventCalendar({ dedication: null, version: 4 });
      const dedication = 'For Alex\n\nWith love';
      component.calendar.set(current);
      component.form.controls.dedication.setValue(dedication);
      MINADVENT_CALENDAR_SERVICE_MOCK.updateCalendar.mockResolvedValue(
        createMinAdventCalendar({ ...current, dedication, version: 5 }),
      );

      await component.saveDedication();

      expect(MINADVENT_CALENDAR_SERVICE_MOCK.updateCalendar).toHaveBeenCalledWith(current.id, {
        dedication,
        expectedVersion: 4,
      });
      expect(component.calendar()?.dedication).toBe(dedication);
      expect(component.calendar()?.version).toBe(5);
    });

    it('saves whitespace-only input as an empty dedication', async () => {
      const current = createMinAdventCalendar({ dedication: 'Previous note', version: 4 });
      component.calendar.set(current);
      component.form.controls.dedication.setValue(' \n ');
      MINADVENT_CALENDAR_SERVICE_MOCK.updateCalendar.mockResolvedValue(
        createMinAdventCalendar({ ...current, dedication: null, version: 5 }),
      );

      await component.saveDedication();

      expect(MINADVENT_CALENDAR_SERVICE_MOCK.updateCalendar).toHaveBeenCalledWith(current.id, {
        dedication: null,
        expectedVersion: 4,
      });
      expect(component.form.controls.dedication.value).toBe('');
    });

    it('shows a version conflict and preserves the local dedication draft', async () => {
      const current = createMinAdventCalendar({ dedication: null, version: 4 });
      const dedication = 'My unsaved note';
      component.calendar.set(current);
      component.form.controls.dedication.setValue(dedication);
      MINADVENT_CALENDAR_SERVICE_MOCK.updateCalendar.mockRejectedValue(
        new HttpErrorResponse({ status: 409, error: { code: 'VERSION_CONFLICT' } }),
      );

      await component.saveDedication();

      expect(component.form.controls.dedication.value).toBe(dedication);
      expect(component.calendar()?.dedication).toBeNull();
      expect(component.dedicationError()).toContain('zwischenzeitlich geändert');
    });

    it('preserves edits made while a dedication save is in progress', async () => {
      const current = createMinAdventCalendar({ dedication: null, version: 4 });
      const submittedDedication = 'First draft';
      const newerDedication = 'Newer draft';
      let resolveUpdate!: (calendar: ReturnType<typeof createMinAdventCalendar>) => void;
      component.calendar.set(current);
      component.form.controls.dedication.setValue(submittedDedication);
      MINADVENT_CALENDAR_SERVICE_MOCK.updateCalendar.mockReturnValue(
        new Promise((resolve) => {
          resolveUpdate = resolve;
        }),
      );

      const save = component.saveDedication();
      component.form.controls.dedication.setValue(newerDedication);
      resolveUpdate(createMinAdventCalendar({ ...current, dedication: submittedDedication, version: 5 }));
      await save;

      expect(component.calendar()?.dedication).toBe(submittedDedication);
      expect(component.form.controls.dedication.value).toBe(newerDedication);
      expect(component.hasUnsavedDedicationChanges()).toBe(true);
    });

    it('does not save overlong values or allow editing archived calendars', async () => {
      component.calendar.set(createMinAdventCalendar());
      component.form.controls.dedication.setValue('😀'.repeat(512));
      expect(component.isDedicationFormValid()).toBe(true);

      component.form.controls.dedication.setValue('A'.repeat(513));
      expect(component.isDedicationFormValid()).toBe(false);
      await component.saveDedication();
      expect(MINADVENT_CALENDAR_SERVICE_MOCK.updateCalendar).not.toHaveBeenCalled();

      component.calendar.set(createMinAdventCalendar({ status: 'ARCHIVED' }));
      component.form.controls.dedication.setValue('New note');
      expect(component.isDedicationSaveDisabled()).toBe(true);
      await component.saveDedication();
      expect(MINADVENT_CALENDAR_SERVICE_MOCK.updateCalendar).not.toHaveBeenCalled();
    });
  });

  describe('getDoorStatusLabel()', () => {
    it('translates door statuses for display', () => {
      expect(component.getDoorStatusLabel('EMPTY')).toBe('Leer');
      expect(component.getDoorStatusLabel('FILLED')).toBe('Befüllt');
      expect(component.getDoorStatusLabel('OPENED')).toBe('Geöffnet');
    });
  });

  describe('canDeactivate()', () => {
    it('asks before leaving when a dedication draft is unsaved', () => {
      component.calendar.set(createMinAdventCalendar({ dedication: null }));
      component.form.controls.dedication.setValue('Unsaved note');
      const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);

      expect(component.canDeactivate()).toBe(false);
      expect(confirmSpy).toHaveBeenCalledWith('Ungespeicherte Widmungsänderungen verwerfen?');
    });

    it('warns before unloading the page with an unsaved dedication', () => {
      component.calendar.set(createMinAdventCalendar({ dedication: null }));
      component.form.controls.dedication.setValue('Unsaved note');
      const event = new Event('beforeunload', { cancelable: true }) as BeforeUnloadEvent;

      component.warnBeforeUnload(event);

      expect(event.defaultPrevented).toBe(true);
    });
  });

  describe('closeDoor()', () => {
    it('closes an opened door and keeps its text available for editing', async () => {
      const calendar = createMinAdventCalendar({
        status: 'PUBLISHED',
        doors: [
          { day: 1, status: 'FILLED', text: 'Existing text', openedAt: null, reaction: null },
          {
            day: 2,
            status: 'OPENED',
            text: 'Opened text',
            openedAt: '2026-12-01T10:15:00.000Z',
            reaction: null,
          },
        ],
      });
      component.calendar.set(calendar);
      component.selectDoor(calendar.doors[1]);
      fixture.detectChanges();
      expect(component.doorText.disabled).toBe(true);
      const dialog: HTMLDialogElement = fixture.nativeElement.querySelector('min-dialog dialog');
      const disclosure: HTMLDetailsElement = dialog.querySelector('min-collapsible details') as HTMLDetailsElement;
      const closeButton: HTMLButtonElement = disclosure.querySelector('button') as HTMLButtonElement;
      expect(disclosure.open).toBe(false);
      expect(dialog.querySelector('textarea#door-text')).toBeNull();
      expect(dialog.querySelector('[aria-label="Türcheninhalt"]')?.textContent).toContain('Opened text');
      expect(dialog.textContent).toContain(
        'Um den Inhalt zu bearbeiten, musst du das Türchen zuerst wieder schließen.',
      );
      expect(closeButton.textContent).toContain('Türchen wieder schließen');
      expect(closeButton.classList).toContain('bg-blue-300');
      disclosure.querySelector('summary')?.click();
      fixture.detectChanges();
      expect(disclosure.open).toBe(true);
      MINADVENT_CALENDAR_SERVICE_MOCK.closeDoor.mockResolvedValue({
        day: 2,
        status: 'FILLED',
        version: 2,
      });

      closeButton.click();
      await fixture.whenStable();

      expect(MINADVENT_CALENDAR_SERVICE_MOCK.closeDoor).toHaveBeenCalledWith('calendar-id', 2, 1);
      expect(component.selectedDoor()?.status).toBe('FILLED');
      expect(component.doorText.value).toBe('Opened text');
      expect(component.doorText.enabled).toBe(true);
      expect(component.calendar()?.version).toBe(2);
      expect(component.selectedDoor()?.openedAt).toBeNull();
      fixture.detectChanges();
      expect(dialog.querySelector('textarea#door-text')).toBeTruthy();
      expect(dialog.querySelector('footer')?.textContent).toContain('Schließen');
      expect(dialog.querySelector('footer')?.textContent).toContain('Speichern');
    });

    it('does not allow closing an opened door after the calendar is archived', async () => {
      const calendar = createMinAdventCalendar({ status: 'ARCHIVED' });
      component.calendar.set(calendar);
      component.selectDoor(calendar.doors[1]);

      expect(component.canCloseDoor(calendar.doors[1])).toBe(false);
      await component.closeDoor();

      expect(MINADVENT_CALENDAR_SERVICE_MOCK.closeDoor).not.toHaveBeenCalled();
    });

    it('shows a close error without switching out of the opened-door detail view', async () => {
      const calendar = createMinAdventCalendar({
        status: 'PUBLISHED',
        doors: [{ day: 1, status: 'OPENED', text: 'Opened text', openedAt: null, reaction: null }],
      });
      component.calendar.set(calendar);
      component.selectDoor(calendar.doors[0]);
      MINADVENT_CALENDAR_SERVICE_MOCK.closeDoor.mockRejectedValue(
        Object.assign(new Error('Request failed'), { status: 500 }),
      );

      fixture.detectChanges();
      const dialog: HTMLDialogElement = fixture.nativeElement.querySelector('min-dialog dialog');
      const disclosure: HTMLDetailsElement = dialog.querySelector('min-collapsible details') as HTMLDetailsElement;
      disclosure.querySelector('summary')?.click();
      fixture.detectChanges();
      disclosure.querySelector('button')?.click();
      await fixture.whenStable();
      fixture.detectChanges();

      const closeButton: HTMLButtonElement | null = disclosure.querySelector('button') as HTMLButtonElement | null;
      expect(dialog.textContent).toContain('Das Türchen konnte nicht geschlossen werden.');
      expect(dialog.querySelector('textarea#door-text')).toBeNull();
      expect(closeButton?.disabled).toBe(false);
    });
  });

  describe('sharing()', () => {
    it('publishes the calendar using its current version and displays the returned link', async () => {
      const calendar = createMinAdventCalendar();
      component.calendar.set(calendar);
      component.openSharingDialog('publish');
      MINADVENT_CALENDAR_SERVICE_MOCK.updateSharing.mockResolvedValue({
        published: true,
        status: 'PUBLISHED',
        sharedUrl: '/minadvent/shared/secret-token',
        version: 2,
      });

      await component.confirmSharingAction();

      expect(MINADVENT_CALENDAR_SERVICE_MOCK.updateSharing).toHaveBeenCalledWith(calendar.id, true, calendar.version);
      expect(component.calendar()?.published).toBe(true);
      expect(component.calendar()?.version).toBe(2);
      expect(component.sharedUrl()).toBe(`${window.location.origin}/minadvent/shared/secret-token`);
    });

    it('archives a published calendar with its current version', async () => {
      const calendar = createMinAdventCalendar({ published: true, status: 'PUBLISHED', version: 5 });
      MINADVENT_CALENDAR_SERVICE_MOCK.updateStatus.mockResolvedValue({
        ...calendar,
        status: 'ARCHIVED',
        version: 6,
      });
      component.calendar.set(calendar);
      component.openSharingDialog('archive');
      fixture.detectChanges();

      const dialog: HTMLDialogElement = fixture.nativeElement.querySelector('min-dialog dialog');
      expect(dialog.textContent).toContain('Kalender archivieren?');
      expect(dialog.textContent).toContain('Der Kalender bleibt über denselben Link erreichbar.');

      await component.confirmSharingAction();

      expect(MINADVENT_CALENDAR_SERVICE_MOCK.updateStatus).toHaveBeenCalledWith(calendar.id, 'ARCHIVED', 5);
      expect(component.calendar()?.status).toBe('ARCHIVED');
      expect(component.calendar()?.version).toBe(6);
    });

    it('restores an archived calendar as published without replacing its link', async () => {
      const calendar = createMinAdventCalendar({ published: true, status: 'ARCHIVED', version: 5 });
      component.calendar.set(calendar);
      MINADVENT_CALENDAR_SERVICE_MOCK.updateStatus.mockResolvedValue({
        ...calendar,
        status: 'PUBLISHED',
        version: 6,
      });
      component.openSharingDialog('restore');
      fixture.detectChanges();

      const dialog: HTMLDialogElement = fixture.nativeElement.querySelector('min-dialog dialog');
      expect(dialog.textContent).toContain('Kalender wiederherstellen?');
      expect(dialog.textContent).toContain('Der Kalender wird wiederhergestellt.');

      await component.confirmSharingAction();

      expect(MINADVENT_CALENDAR_SERVICE_MOCK.updateStatus).toHaveBeenCalledWith(calendar.id, 'PUBLISHED', 5);
      expect(component.calendar()?.status).toBe('PUBLISHED');
    });
  });

  describe('saveTitle()', () => {
    it('saves a changed title using the calendar version', async () => {
      const calendar = createMinAdventCalendar();
      MINADVENT_CALENDAR_SERVICE_MOCK.updateCalendar.mockResolvedValue({ ...calendar, title: 'Neuer Titel' });
      component.calendar.set(calendar);
      component.form.controls.title.setValue('Neuer Titel');

      await component.saveTitle();

      expect(MINADVENT_CALENDAR_SERVICE_MOCK.updateCalendar).toHaveBeenCalledWith('calendar-id', {
        expectedVersion: 1,
        title: 'Neuer Titel',
      });
      expect(component.calendar()?.title).toBe('Neuer Titel');
    });

    it('does not save an unchanged title', async () => {
      const calendar = createMinAdventCalendar();
      component.calendar.set(calendar);
      component.form.controls.title.setValue(calendar.title);

      await component.saveTitle();

      expect(component.isTitleSaveDisabled()).toBe(true);
      expect(MINADVENT_CALENDAR_SERVICE_MOCK.updateCalendar).not.toHaveBeenCalled();
    });
  });

  describe('saveRecipient()', () => {
    it('saves a changed recipient using the calendar version', async () => {
      const calendar = createMinAdventCalendar();
      MINADVENT_CALENDAR_SERVICE_MOCK.updateCalendar.mockResolvedValue({ ...calendar, recipientName: 'Sam' });
      component.calendar.set(calendar);
      component.form.controls.recipientName.setValue('Sam');

      await component.saveRecipient();

      expect(MINADVENT_CALENDAR_SERVICE_MOCK.updateCalendar).toHaveBeenCalledWith('calendar-id', {
        expectedVersion: 1,
        recipientName: 'Sam',
      });
      expect(component.calendar()?.recipientName).toBe('Sam');
    });
  });

  describe('door editor', () => {
    it('shows one multiline text field without block controls', () => {
      const calendar = createMinAdventCalendar();
      component.calendar.set(calendar);
      component.selectDoor(calendar.doors[0]);
      fixture.detectChanges();

      const textarea: HTMLTextAreaElement = fixture.nativeElement.querySelector(
        'textarea#door-text',
      ) as HTMLTextAreaElement;
      const dialog: HTMLDialogElement = fixture.nativeElement.querySelector('min-dialog dialog');

      expect(dialog.querySelector('h2')?.textContent?.trim()).toBe('Türchen 1');
      expect(textarea).toBeTruthy();
      expect(textarea.getAttribute('rows')).toBe('3');
      expect(textarea.placeholder).toBe('Was möchtest du hinter diesem Türchen verstecken?');
      expect(dialog.textContent).toContain('/ 512 Zeichen');
      expect(fixture.nativeElement.querySelector('min-advent-select')).toBeNull();
      expect(fixture.nativeElement.querySelector('[aria-label="Inhaltsblock hinzufügen"]')).toBeNull();
    });

    it('shows status and footer actions for empty and filled doors', () => {
      const calendar = createMinAdventCalendar({
        status: 'PUBLISHED',
        doors: [
          { day: 1, status: 'EMPTY', text: '', openedAt: null, reaction: null },
          { day: 2, status: 'FILLED', text: 'Existing text', openedAt: null, reaction: null },
        ],
      });
      component.calendar.set(calendar);
      component.selectDoor(calendar.doors[0]);
      fixture.detectChanges();

      const dialog: HTMLDialogElement = fixture.nativeElement.querySelector('min-dialog dialog');
      const footerButtons: HTMLButtonElement[] = Array.from(dialog.querySelectorAll('footer button'));

      expect(dialog.textContent).toContain('Leer');
      expect(dialog.textContent).not.toContain('Geöffnet am');
      expect(footerButtons.map((button) => button.textContent?.trim())).toEqual(['Speichern', 'Schließen']);
      expect(footerButtons[0].classList).toContain('bg-blue-300');
      expect(footerButtons[1].classList).toContain('bg-white');

      component.selectDoor(calendar.doors[1]);
      fixture.detectChanges();

      expect(dialog.textContent).toContain('Befüllt');
      expect(dialog.querySelector('textarea#door-text')).toBeTruthy();
    });

    it('disables edit actions while saving', () => {
      const calendar = createMinAdventCalendar({
        doors: [{ day: 1, status: 'FILLED', text: 'Existing text', openedAt: null, reaction: null }],
      });
      component.calendar.set(calendar);
      component.selectDoor(calendar.doors[0]);
      component.doorText.setValue('Changed text');
      component.updateDoorField();
      component.isSavingDoor.set(true);
      fixture.detectChanges();

      const dialog: HTMLDialogElement = fixture.nativeElement.querySelector('min-dialog dialog');
      const footerButtons: HTMLButtonElement[] = Array.from(dialog.querySelectorAll('footer button'));

      expect(footerButtons[0].disabled).toBe(true);
      expect(footerButtons[1].disabled).toBe(true);
      expect(footerButtons[0].textContent).toContain('Speichert …');
    });

    it('shows archived calendar doors as read-only details without edit actions', () => {
      const calendar = createMinAdventCalendar({
        status: 'ARCHIVED',
        doors: [{ day: 1, status: 'FILLED', text: 'Saved content', openedAt: null, reaction: null }],
      });
      component.calendar.set(calendar);
      component.selectDoor(calendar.doors[0]);
      fixture.detectChanges();

      const dialog: HTMLDialogElement = fixture.nativeElement.querySelector('min-dialog dialog');

      expect(dialog.textContent).toContain('Befüllt');
      expect(dialog.textContent).toContain('Saved content');
      expect(dialog.querySelector('textarea#door-text')).toBeNull();
      expect(dialog.querySelector('footer')?.textContent).toContain('Schließen');
      expect(dialog.querySelector('footer button')?.textContent).not.toContain('Speichern');
      expect(dialog.textContent).toContain('Der Kalender ist archiviert.');
    });

    it('loads migrated text over 512 characters fully and requires shortening before save', () => {
      const text = 'x'.repeat(520);
      const calendar = createMinAdventCalendar({
        doors: [{ day: 1, status: 'FILLED', text, openedAt: null, reaction: null }],
      });
      component.calendar.set(calendar);
      component.selectDoor(calendar.doors[0]);
      fixture.detectChanges();

      const textarea = fixture.nativeElement.querySelector('textarea#door-text') as HTMLTextAreaElement;
      expect(textarea.value).toBe(text);
      expect(component.isDoorFormValid()).toBe(false);

      component.doorText.setValue('x'.repeat(512));

      expect(component.isDoorFormValid()).toBe(true);
      expect(component.isDoorSaveDisabled()).toBe(false);
    });

    it('treats whitespace-only drafts as empty and retains newlines in submitted text', async () => {
      const calendar = createMinAdventCalendar({
        doors: [
          { day: 1, status: 'EMPTY', text: '', openedAt: null, reaction: null },
          { day: 2, status: 'OPENED', text: 'Opened surprise', openedAt: null, reaction: null },
        ],
      });
      component.calendar.set(calendar);
      component.selectDoor(calendar.doors[0]);
      component.doorText.setValue(' \n\t ');
      component.updateDoorField();

      expect(component.hasUnsavedDoorChanges()).toBe(false);
      expect(component.isDoorSaveDisabled()).toBe(true);

      component.doorText.setValue('First line\n\nSecond line');
      component.updateDoorField();
      MINADVENT_CALENDAR_SERVICE_MOCK.updateDoor.mockResolvedValue({
        day: 1,
        status: 'FILLED',
        version: 2,
      });

      await component.saveDoor();

      expect(MINADVENT_CALENDAR_SERVICE_MOCK.updateDoor).toHaveBeenCalledWith('calendar-id', 1, {
        expectedVersion: 1,
        text: 'First line\n\nSecond line',
      });
      expect(component.calendar()?.doors[0].text).toBe('First line\n\nSecond line');
      expect(component.calendar()?.doors[0].status).toBe('FILLED');
    });

    it('does not auto-close a past-year calendar when the last filled door is cleared', async () => {
      const calendar = createMinAdventCalendar({
        status: 'PUBLISHED',
        year: 1,
        doors: [
          { day: 1, status: 'FILLED', text: 'Surprise', openedAt: null, reaction: null },
          { day: 2, status: 'OPENED', text: 'Already opened', openedAt: null, reaction: null },
          ...Array.from({ length: 22 }, (_, index) => ({
            day: index + 3,
            status: 'EMPTY' as const,
            text: '',
            openedAt: null,
            reaction: null,
          })),
        ],
      });
      component.calendar.set(calendar);
      component.selectDoor(calendar.doors[0]);
      component.doorText.setValue('');
      component.updateDoorField();
      const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);
      MINADVENT_CALENDAR_SERVICE_MOCK.updateDoor.mockResolvedValue({
        day: 1,
        status: 'EMPTY',
        version: 2,
      });

      await component.saveDoor();

      expect(confirmSpy).not.toHaveBeenCalled();
      expect(MINADVENT_CALENDAR_SERVICE_MOCK.updateDoor).toHaveBeenCalled();
      expect(component.calendar()?.doors[0].status).toBe('EMPTY');
    });

    it('preserves the local draft after a version conflict and reloads current content on request', async () => {
      const calendar = createMinAdventCalendar();
      const refreshedCalendar = createMinAdventCalendar({
        version: 2,
        doors: [
          { day: 1, status: 'OPENED', text: 'Server content', openedAt: null, reaction: null },
          { day: 2, status: 'OPENED', text: 'Other content', openedAt: null, reaction: null },
        ],
      });
      component.calendar.set(calendar);
      component.selectDoor(calendar.doors[0]);
      component.doorText.setValue('Keep this');
      component.updateDoorField();
      MINADVENT_CALENDAR_SERVICE_MOCK.updateDoor.mockRejectedValue(
        Object.assign(new Error('Version conflict'), { status: 409, error: { code: 'VERSION_CONFLICT' } }),
      );
      MINADVENT_CALENDAR_SERVICE_MOCK.getCalendar.mockResolvedValue(refreshedCalendar);

      await component.saveDoor();

      expect(component.doorConflictError()).toContain('Der Kalender wurde geändert.');
      expect(component.doorText.value).toBe('Keep this');
      expect(component.hasUnsavedDoorChanges()).toBe(true);
      await component.reloadDoorAfterConflict();

      expect(component.calendar()?.version).toBe(2);
      expect(component.selectedDoor()?.status).toBe('OPENED');
      expect(component.doorText.value).toBe('Server content');
      expect(component.doorText.disabled).toBe(true);
      expect(component.hasUnsavedDoorChanges()).toBe(false);
    });

    it('warns before discarding an unsaved draft', () => {
      const calendar = createMinAdventCalendar();
      component.calendar.set(calendar);
      component.selectDoor(calendar.doors[0]);
      component.doorText.setValue('Draft');
      component.updateDoorField();
      const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);

      component.selectDoor(calendar.doors[1]);

      expect(component.selectedDoorDay()).toBe(1);
      expect(confirmSpy).toHaveBeenCalledWith('Ungespeicherte Türchenänderungen verwerfen?');
    });
  });
});
