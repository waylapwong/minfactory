import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { createMinAdventCalendarDto, createMinAdventSharedCalendarDto } from '../mocks/minadvent-calendar.mock';
import { MINADVENT_CALENDAR_REPOSITORY_MOCK } from '../mocks/minadvent-calendar.repository.mock';
import { MinAdventCalendarRepository } from '../repositories/minadvent-calendar.repository';
import { MinAdventCalendarService } from './minadvent-calendar.service';

describe('MinAdventCalendarService', () => {
  let service: MinAdventCalendarService;

  beforeEach(() => {
    MINADVENT_CALENDAR_REPOSITORY_MOCK.create.mockClear();
    MINADVENT_CALENDAR_REPOSITORY_MOCK.delete.mockClear();
    MINADVENT_CALENDAR_REPOSITORY_MOCK.get.mockClear();
    MINADVENT_CALENDAR_REPOSITORY_MOCK.getAll.mockClear();
    MINADVENT_CALENDAR_REPOSITORY_MOCK.getSharedCalendar.mockClear();
    MINADVENT_CALENDAR_REPOSITORY_MOCK.update.mockClear();
    MINADVENT_CALENDAR_REPOSITORY_MOCK.updateDoor.mockClear();
    MINADVENT_CALENDAR_REPOSITORY_MOCK.updateDoorStatus.mockClear();
    MINADVENT_CALENDAR_REPOSITORY_MOCK.updateStatus.mockClear();

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        MinAdventCalendarService,
        { provide: MinAdventCalendarRepository, useValue: MINADVENT_CALENDAR_REPOSITORY_MOCK },
      ],
    });

    service = TestBed.inject(MinAdventCalendarService);
  });

  describe('constructor', () => {
    it('should be created', () => {
      expect(service).toBeTruthy();
    });
  });

  describe('createCalendar()', () => {
    it('should map a created calendar and add it to the start of the cache', async () => {
      MINADVENT_CALENDAR_REPOSITORY_MOCK.getAll.mockResolvedValue([createMinAdventCalendarDto({ id: 'existing' })]);
      MINADVENT_CALENDAR_REPOSITORY_MOCK.create.mockResolvedValue(createMinAdventCalendarDto({ id: 'created' }));
      await service.loadCalendars();

      const result = await service.createCalendar({ recipientName: 'Alex', title: 'Neu', year: 2026 });

      expect(MINADVENT_CALENDAR_REPOSITORY_MOCK.create).toHaveBeenCalledWith({
        recipientName: 'Alex',
        title: 'Neu',
        year: 2026,
      });
      expect(result.id).toBe('created');
      expect(service.calendars().map((calendar) => calendar.id)).toEqual(['created', 'existing']);
    });
  });

  describe('getCalendar()', () => {
    it('should get and map a calendar by id', async () => {
      MINADVENT_CALENDAR_REPOSITORY_MOCK.get.mockResolvedValue(createMinAdventCalendarDto());

      const result = await service.getCalendar('calendar-id');

      expect(MINADVENT_CALENDAR_REPOSITORY_MOCK.get).toHaveBeenCalledWith('calendar-id');
      expect(result.id).toBe('calendar-id');
    });
  });

  describe('deleteCalendar()', () => {
    it('removes a calendar from the cached list after the repository confirms deletion', async () => {
      MINADVENT_CALENDAR_REPOSITORY_MOCK.getAll.mockResolvedValue([
        createMinAdventCalendarDto({ id: 'to-delete', version: 4 }),
        createMinAdventCalendarDto({ id: 'keep' }),
      ]);
      MINADVENT_CALENDAR_REPOSITORY_MOCK.delete.mockResolvedValue(undefined);
      await service.loadCalendars();

      await service.deleteCalendar('to-delete', 4);

      expect(MINADVENT_CALENDAR_REPOSITORY_MOCK.delete).toHaveBeenCalledWith('to-delete', 4);
      expect(service.calendars().map((calendar) => calendar.id)).toEqual(['keep']);
    });

    it('keeps the cached calendar when deletion fails', async () => {
      MINADVENT_CALENDAR_REPOSITORY_MOCK.getAll.mockResolvedValue([createMinAdventCalendarDto({ id: 'to-delete' })]);
      MINADVENT_CALENDAR_REPOSITORY_MOCK.delete.mockRejectedValue(new Error('Version conflict'));
      await service.loadCalendars();

      await expect(service.deleteCalendar('to-delete', 1)).rejects.toThrow();

      expect(service.calendars().map((calendar) => calendar.id)).toEqual(['to-delete']);
    });
  });

  describe('getSharedCalendar()', () => {
    it('should pass the shared token to the repository', async () => {
      MINADVENT_CALENDAR_REPOSITORY_MOCK.getSharedCalendar.mockResolvedValue(createMinAdventSharedCalendarDto());

      const result = await service.getSharedCalendar('shared-token');

      expect(MINADVENT_CALENDAR_REPOSITORY_MOCK.getSharedCalendar).toHaveBeenCalledWith('shared-token');
      expect(result.title).toBe('Adventskalender');
    });
  });

  describe('loadCalendars()', () => {
    it('should load and map calendars into the signal cache', async () => {
      const first = createMinAdventCalendarDto({ id: 'first-calendar' });
      const second = createMinAdventCalendarDto({ id: 'second-calendar' });
      MINADVENT_CALENDAR_REPOSITORY_MOCK.getAll.mockResolvedValue([first, second]);

      await service.loadCalendars();

      expect(MINADVENT_CALENDAR_REPOSITORY_MOCK.getAll).toHaveBeenCalled();
      expect(service.calendars().map((calendar) => calendar.id)).toEqual(['first-calendar', 'second-calendar']);
    });
  });

  describe('updateCalendar()', () => {
    it('should replace the matching cached calendar when updating it', async () => {
      MINADVENT_CALENDAR_REPOSITORY_MOCK.getAll.mockResolvedValue([createMinAdventCalendarDto()]);
      MINADVENT_CALENDAR_REPOSITORY_MOCK.update.mockResolvedValue(
        createMinAdventCalendarDto({ title: 'Aktualisiert' }),
      );
      await service.loadCalendars();

      const result = await service.updateCalendar('calendar-id', { expectedVersion: 1, title: 'Aktualisiert' });

      expect(MINADVENT_CALENDAR_REPOSITORY_MOCK.update).toHaveBeenCalledWith('calendar-id', {
        expectedVersion: 1,
        title: 'Aktualisiert',
      });

      expect(result.title).toBe('Aktualisiert');
      expect(service.calendars()).toHaveLength(1);
      expect(service.calendars()[0].title).toBe('Aktualisiert');
    });
  });

  describe('updateStatus()', () => {
    it('updates the calendar status and version in the cache', async () => {
      MINADVENT_CALENDAR_REPOSITORY_MOCK.getAll.mockResolvedValue([createMinAdventCalendarDto()]);
      MINADVENT_CALENDAR_REPOSITORY_MOCK.updateStatus.mockResolvedValue(
        createMinAdventCalendarDto({ status: 'ARCHIVED', published: true, version: 2 }),
      );
      await service.loadCalendars();

      await service.updateStatus('calendar-id', 'ARCHIVED', 1);

      expect(MINADVENT_CALENDAR_REPOSITORY_MOCK.updateStatus).toHaveBeenCalledWith('calendar-id', {
        status: 'ARCHIVED',
        expectedVersion: 1,
      });
      expect(service.calendars()[0].status).toBe('ARCHIVED');
      expect(service.calendars()[0].version).toBe(2);
    });
  });

  describe('updateDoor()', () => {
    it('adopts the door status and global version in the calendar cache', async () => {
      MINADVENT_CALENDAR_REPOSITORY_MOCK.getAll.mockResolvedValue([createMinAdventCalendarDto()]);
      MINADVENT_CALENDAR_REPOSITORY_MOCK.updateDoor.mockResolvedValue({
        day: 1,
        status: 'FILLED',
        version: 2,
      });
      await service.loadCalendars();

      const result = await service.updateDoor('calendar-id', 1, {
        text: 'Surprise\n\nSecond line',
        expectedVersion: 1,
      });

      expect(MINADVENT_CALENDAR_REPOSITORY_MOCK.updateDoor).toHaveBeenCalledWith('calendar-id', 1, {
        text: 'Surprise\n\nSecond line',
        expectedVersion: 1,
      });
      expect(result.version).toBe(2);
      expect(service.calendars()[0].version).toBe(2);
      expect(service.calendars()[0].doors[0].text).toBe('Surprise\n\nSecond line');
    });
  });

  describe('closeDoor()', () => {
    it('sets the door back to FILLED and updates the cached version', async () => {
      MINADVENT_CALENDAR_REPOSITORY_MOCK.getAll.mockResolvedValue([createMinAdventCalendarDto()]);
      MINADVENT_CALENDAR_REPOSITORY_MOCK.updateDoorStatus.mockResolvedValue({
        day: 2,
        status: 'FILLED',
        version: 2,
      });
      await service.loadCalendars();

      const result = await service.closeDoor('calendar-id', 2, 1);

      expect(MINADVENT_CALENDAR_REPOSITORY_MOCK.updateDoorStatus).toHaveBeenCalledWith('calendar-id', 2, 1);
      expect(result.status).toBe('FILLED');
      expect(service.calendars()[0].doors.find((door) => door.day === 2)?.status).toBe('FILLED');
      expect(service.calendars()[0].version).toBe(2);
    });
  });
});
