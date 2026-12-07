import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { MinAdventApiService } from '../../../core/generated';
import { MINADVENT_API_SERVICE_MOCK } from '../mocks/minadvent-api.service.mock';
import { MINADVENT_CALENDAR_DTO_MOCK, MINADVENT_SHARED_CALENDAR_DTO_MOCK } from '../mocks/minadvent-calendar.mock';
import { MinAdventCalendarRepository } from './minadvent-calendar.repository';

describe('MinAdventCalendarRepository', () => {
  let repository: MinAdventCalendarRepository;

  beforeEach(() => {
    MINADVENT_API_SERVICE_MOCK.createMinAdventCalendar.mockClear();
    MINADVENT_API_SERVICE_MOCK.deleteMinAdventCalendar.mockClear();
    MINADVENT_API_SERVICE_MOCK.getMinAdventCalendar.mockClear();
    MINADVENT_API_SERVICE_MOCK.getMinAdventCalendars.mockClear();
    MINADVENT_API_SERVICE_MOCK.getMinAdventSharedCalendar.mockClear();
    MINADVENT_API_SERVICE_MOCK.getMinAdventSharedDoor.mockClear();
    MINADVENT_API_SERVICE_MOCK.openMinAdventSharedDoor.mockClear();
    MINADVENT_API_SERVICE_MOCK.updateMinAdventSharedDoorReaction.mockClear();
    MINADVENT_API_SERVICE_MOCK.updateMinAdventCalendar.mockClear();
    MINADVENT_API_SERVICE_MOCK.updateMinAdventCalendarStatus.mockClear();
    MINADVENT_API_SERVICE_MOCK.updateMinAdventDoor.mockClear();
    MINADVENT_API_SERVICE_MOCK.updateMinAdventDoorStatus.mockClear();

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        MinAdventCalendarRepository,
        { provide: MinAdventApiService, useValue: MINADVENT_API_SERVICE_MOCK },
      ],
    });

    repository = TestBed.inject(MinAdventCalendarRepository);
  });

  describe('constructor', () => {
    it('should be created', () => {
      expect(repository).toBeTruthy();
    });
  });

  describe('create()', () => {
    it('should create a calendar through the API service', async () => {
      MINADVENT_API_SERVICE_MOCK.createMinAdventCalendar.mockReturnValue(of(MINADVENT_CALENDAR_DTO_MOCK));

      const result = await repository.create({ recipientName: 'Alex', title: 'Adventskalender', year: 2026 });

      expect(MINADVENT_API_SERVICE_MOCK.createMinAdventCalendar).toHaveBeenCalledWith({
        recipientName: 'Alex',
        title: 'Adventskalender',
        year: 2026,
      });
      expect(result).toBe(MINADVENT_CALENDAR_DTO_MOCK);
    });
  });

  describe('get()', () => {
    it('should get a calendar by id through the API service', async () => {
      MINADVENT_API_SERVICE_MOCK.getMinAdventCalendar.mockReturnValue(of(MINADVENT_CALENDAR_DTO_MOCK));

      const result = await repository.get('calendar-id');

      expect(MINADVENT_API_SERVICE_MOCK.getMinAdventCalendar).toHaveBeenCalledWith('calendar-id');
      expect(result).toBe(MINADVENT_CALENDAR_DTO_MOCK);
    });
  });

  describe('delete()', () => {
    it('deletes a calendar through the generated API service with its expected version', async () => {
      MINADVENT_API_SERVICE_MOCK.deleteMinAdventCalendar.mockReturnValue(of(undefined));

      await expect(repository.delete('calendar-id', 3)).resolves.toEqual(undefined);

      expect(MINADVENT_API_SERVICE_MOCK.deleteMinAdventCalendar).toHaveBeenCalledWith('calendar-id', {
        expectedVersion: 3,
      });
    });
  });

  describe('getAll()', () => {
    it('should get all calendars through the API service', async () => {
      MINADVENT_API_SERVICE_MOCK.getMinAdventCalendars.mockReturnValue(of([MINADVENT_CALENDAR_DTO_MOCK]));

      const result = await repository.getAll();

      expect(MINADVENT_API_SERVICE_MOCK.getMinAdventCalendars).toHaveBeenCalled();
      expect(result).toEqual([MINADVENT_CALENDAR_DTO_MOCK]);
    });
  });

  describe('getSharedCalendar()', () => {
    it('should fetch a shared calendar by token through the API service', async () => {
      MINADVENT_API_SERVICE_MOCK.getMinAdventSharedCalendar.mockReturnValue(of(MINADVENT_SHARED_CALENDAR_DTO_MOCK));

      const result = await repository.getSharedCalendar('shared-token');

      expect(MINADVENT_API_SERVICE_MOCK.getMinAdventSharedCalendar).toHaveBeenCalledWith('shared-token');
      expect(result).toBe(MINADVENT_SHARED_CALENDAR_DTO_MOCK);
    });
  });

  describe('getSharedDoor()', () => {
    it('gets content through the generated API service', async () => {
      const response = { day: 2, status: 'OPENED', text: '' } as never;
      MINADVENT_API_SERVICE_MOCK.getMinAdventSharedDoor.mockReturnValue(of(response));

      await expect(repository.getSharedDoor('shared-token', 2)).resolves.toEqual(response);
      expect(MINADVENT_API_SERVICE_MOCK.getMinAdventSharedDoor).toHaveBeenCalledWith('shared-token', 2);
    });
  });

  describe('openSharedDoor()', () => {
    it('opens content through the generated API service with the current version', async () => {
      const response = {
        day: 2,
        status: 'OPENED',
        version: 3,
        firstOpened: true,
        text: '',
      } as never;
      MINADVENT_API_SERVICE_MOCK.openMinAdventSharedDoor.mockReturnValue(of(response));

      await expect(repository.openSharedDoor('shared-token', 2, 2)).resolves.toEqual(response);
      expect(MINADVENT_API_SERVICE_MOCK.openMinAdventSharedDoor).toHaveBeenCalledWith('shared-token', 2, {
        expectedVersion: 2,
      });
    });
  });

  describe('updateSharedDoorReaction()', () => {
    it('updates or clears a reaction through the generated API service', async () => {
      const input = { expectedVersion: 4, reaction: '❤️' };
      const response = { day: 2, reaction: '❤️', version: 5 };
      MINADVENT_API_SERVICE_MOCK.updateMinAdventSharedDoorReaction.mockReturnValue(of(response));

      await expect(repository.updateSharedDoorReaction('shared-token', 2, input)).resolves.toEqual(response);
      expect(MINADVENT_API_SERVICE_MOCK.updateMinAdventSharedDoorReaction).toHaveBeenCalledWith(
        'shared-token',
        2,
        input,
      );
    });
  });

  describe('update()', () => {
    it('should update a calendar by id through the API service', async () => {
      const input = { expectedVersion: 1, title: 'Neuer Titel' };
      MINADVENT_API_SERVICE_MOCK.updateMinAdventCalendar.mockReturnValue(of(MINADVENT_CALENDAR_DTO_MOCK));

      const result = await repository.update('calendar-id', input);

      expect(MINADVENT_API_SERVICE_MOCK.updateMinAdventCalendar).toHaveBeenCalledWith('calendar-id', input);
      expect(result).toBe(MINADVENT_CALENDAR_DTO_MOCK);
    });

    describe('updateStatus()', () => {
      it('sends the requested calendar status and expected version through the API service', async () => {
        const input = { status: 'ARCHIVED', expectedVersion: 4 } as const;
        MINADVENT_API_SERVICE_MOCK.updateMinAdventCalendarStatus.mockReturnValue(of(MINADVENT_CALENDAR_DTO_MOCK));

        const result = await repository.updateStatus('calendar-id', input);

        expect(MINADVENT_API_SERVICE_MOCK.updateMinAdventCalendarStatus).toHaveBeenCalledWith('calendar-id', input);
        expect(result).toBe(MINADVENT_CALENDAR_DTO_MOCK);
      });
    });
  });

  describe('updateDoorStatus()', () => {
    it('sends FILLED and the expected version through the generated API service', async () => {
      const response = { day: 4, status: 'FILLED', version: 9 } as never;
      MINADVENT_API_SERVICE_MOCK.updateMinAdventDoorStatus.mockReturnValue(of(response));

      await expect(repository.updateDoorStatus('calendar-id', 4, 8)).resolves.toEqual(response);

      expect(MINADVENT_API_SERVICE_MOCK.updateMinAdventDoorStatus).toHaveBeenCalledWith('calendar-id', 4, {
        status: 'FILLED',
        expectedVersion: 8,
      });
    });
  });
});
