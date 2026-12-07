import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { MinAdventCalendarTransactionMock } from '../mocks/minadvent-calendar-transaction.mock.js';
import { MinAdventCalendar } from '../models/domains/minadvent-calendar.js';
import { MinAdventDoorEntity } from '../models/entities/minadvent-door.entity.js';
import { MinAdventCalendarStatus } from '../models/enums/minadvent-calendar-status.enum.js';
import { MinAdventDoorStatus } from '../models/enums/minadvent-door-status.enum.js';
import { MinAdventReaction } from '../models/enums/minadvent-reaction.enum.js';
import { MinAdventCalendarRepository } from './minadvent-calendar.repository.js';

describe('MinAdventCalendarRepository', () => {
  let transaction: MinAdventCalendarTransactionMock;
  let repository: MinAdventCalendarRepository;

  beforeEach(() => {
    transaction = new MinAdventCalendarTransactionMock();
    repository = new MinAdventCalendarRepository(transaction.calendarTypeOrmRepository, transaction.dataSource);
  });

  it('persists the calendar and exactly 24 empty doors in one transaction', async () => {
    const calendar = new MinAdventCalendar();
    calendar.title = 'December';
    calendar.ownerId = 'owner-1';
    calendar.year = 2026;
    calendar.doors = Array.from({ length: 24 }, (_, index) => ({
      day: index + 1,
      status: MinAdventDoorStatus.Empty,
      text: '',
    }));
    const created = await repository.create(calendar);

    expect(transaction.calendarRepository.create.mock.calls[0][0].id).toBeUndefined();
    expect(created.id).toBe('calendar-1');
    expect(transaction.dataSource.transaction).toHaveBeenCalledTimes(1);
    expect(transaction.calendarRepository.save).toHaveBeenCalledTimes(1);
    expect(transaction.doorRepository.create).toHaveBeenCalledTimes(24);
    expect(transaction.doorRepository.create.mock.calls.map(([door]) => door.day)).toEqual(
      Array.from({ length: 24 }, (_, index) => index + 1),
    );
    expect(
      transaction.doorRepository.create.mock.calls.every(([door]) => door.status === MinAdventDoorStatus.Empty),
    ).toBe(true);
    expect(transaction.doorRepository.save).toHaveBeenCalledTimes(1);
    expect(transaction.doorRepository.save.mock.calls[0][0]).toHaveLength(24);
  });

  describe('delete()', () => {
    it('deletes published calendars with the expected version so foreign-key cascades remove all content', async () => {
      transaction.calendar.status = MinAdventCalendarStatus.Published;
      transaction.calendar.activeToken = 'a'.repeat(64);

      await repository.delete('owner-1', 'calendar-1', 1);

      expect(transaction.dataSource.transaction).toHaveBeenCalledTimes(1);
      expect(transaction.calendarQueryBuilder.setLock).toHaveBeenCalledWith('pessimistic_write');
      expect(transaction.calendarQueryBuilder.where).toHaveBeenCalledWith('calendar.id = :calendarId', {
        calendarId: 'calendar-1',
      });
      expect(transaction.calendarRepository.delete).toHaveBeenCalledWith({
        id: 'calendar-1',
        ownerId: 'owner-1',
        version: 1,
      });
    });

    it('rejects calendars owned by another user without deleting them', async () => {
      await expect(repository.delete('someone-else', 'calendar-1', 1)).rejects.toBeInstanceOf(ForbiddenException);

      expect(transaction.calendarRepository.delete).not.toHaveBeenCalled();
    });

    it('returns not found for an unknown calendar', async () => {
      transaction.calendarQueryBuilder.getOne.mockResolvedValue(null);

      await expect(repository.delete('owner-1', 'calendar-1', 1)).rejects.toBeInstanceOf(NotFoundException);

      expect(transaction.calendarRepository.delete).not.toHaveBeenCalled();
    });

    it('rejects stale versions without deleting the calendar or its shared token', async () => {
      transaction.calendar.version = 2;
      transaction.calendar.status = MinAdventCalendarStatus.Published;
      transaction.calendar.activeToken = 'a'.repeat(64);

      await expect(repository.delete('owner-1', 'calendar-1', 1)).rejects.toMatchObject({
        response: expect.objectContaining({ code: 'VERSION_CONFLICT' }),
      });

      expect(transaction.calendarRepository.delete).not.toHaveBeenCalled();
    });
  });

  it('updates metadata only when owner and expected global version still match', async () => {
    transaction.calendar.version = 4;
    transaction.calendar.status = MinAdventCalendarStatus.Published;
    const calendar = Object.assign(new MinAdventCalendar(), {
      id: 'calendar-1',
      ownerId: 'owner-1',
      title: 'Updated title',
      recipientName: 'Alex',
      dedication: 'A personal note',
    });

    await repository.update(calendar, 4);

    expect(transaction.dataSource.transaction).toHaveBeenCalledTimes(1);
    expect(transaction.calendarQueryBuilder.setLock).toHaveBeenCalledWith('pessimistic_write');
    expect(transaction.doorQueryBuilder.setLock).toHaveBeenCalledWith('pessimistic_write');
    expect(transaction.calendarRepository.update).toHaveBeenCalledWith(
      { id: calendar.id, ownerId: calendar.ownerId, version: 4 },
      {
        title: calendar.title,
        recipientName: calendar.recipientName,
        dedication: calendar.dedication,
        version: 5,
      },
    );
  });

  it('rejects a concurrent update when the expected version no longer matches', async () => {
    transaction.calendar.version = 5;
    const calendar = Object.assign(new MinAdventCalendar(), {
      id: 'calendar-1',
      ownerId: 'owner-1',
      dedication: 'A personal note',
    });

    const error = await repository.update(calendar, 4).catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(ConflictException);
    expect((error as ConflictException).getResponse()).toEqual(expect.objectContaining({ code: 'VERSION_CONFLICT' }));
    expect(transaction.calendarRepository.update).not.toHaveBeenCalled();
  });

  it('rejects archived calendars inside the locked update transaction', async () => {
    transaction.calendar.status = MinAdventCalendarStatus.Archived;
    const calendar = Object.assign(new MinAdventCalendar(), {
      id: 'calendar-1',
      ownerId: 'owner-1',
      title: 'Updated title',
      recipientName: 'Alex',
      dedication: 'A personal note',
    });
    const error = await repository.update(calendar, 1).catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(ConflictException);
    expect((error as ConflictException).getResponse()).toEqual(expect.objectContaining({ code: 'CALENDAR_ARCHIVED' }));
    expect(transaction.dataSource.transaction).toHaveBeenCalledTimes(1);
    expect(transaction.calendarRepository.update).not.toHaveBeenCalled();
  });

  describe('replaceDoorText()', () => {
    it('checks the expected global version before changing door content', async () => {
      transaction.calendar.version = 2;
      transaction.doors.push(
        Object.assign(new MinAdventDoorEntity(), {
          id: 'door-3',
          calendarId: 'calendar-1',
          day: 3,
          status: MinAdventDoorStatus.Empty,
        }),
      );

      await expect(repository.replaceDoorText('owner-1', 'calendar-1', 3, 1, 'content')).rejects.toBeInstanceOf(
        ConflictException,
      );
      expect(transaction.calendarRepository.update).not.toHaveBeenCalled();
    });

    it('rejects edits to opened doors and archived calendars without writing', async () => {
      transaction.doors.push(
        Object.assign(new MinAdventDoorEntity(), {
          id: 'door-3',
          calendarId: 'calendar-1',
          day: 3,
          status: MinAdventDoorStatus.Opened,
        }),
      );

      await expect(repository.replaceDoorText('owner-1', 'calendar-1', 3, 1, '')).rejects.toMatchObject({
        response: expect.objectContaining({ code: 'DOOR_OPENED' }),
      });

      transaction.calendar.status = MinAdventCalendarStatus.Archived;
      await expect(repository.replaceDoorText('owner-1', 'calendar-1', 3, 1, '')).rejects.toMatchObject({
        response: expect.objectContaining({ code: 'CALENDAR_ARCHIVED' }),
      });
    });

    it('updates the text and derives the status while incrementing the calendar version once', async () => {
      const door = Object.assign(new MinAdventDoorEntity(), {
        id: 'door-3',
        calendarId: 'calendar-1',
        day: 3,
        status: MinAdventDoorStatus.Empty,
        text: '',
      });
      transaction.doors.push(door);
      transaction.calendarRepository.findOne.mockResolvedValue({
        ...transaction.calendar,
        version: 2,
        doors: [{ ...door, text: 'Surprise', status: MinAdventDoorStatus.Filled }],
      });

      const result = await repository.replaceDoorText('owner-1', 'calendar-1', 3, 1, 'Surprise');

      expect(transaction.calendarQueryBuilder.setLock).toHaveBeenCalledWith('pessimistic_write');
      expect(transaction.doorQueryBuilder.setLock).toHaveBeenCalledWith('pessimistic_write');
      expect(transaction.doorRepository.update).toHaveBeenCalledWith(
        { id: 'door-3' },
        { text: 'Surprise', status: MinAdventDoorStatus.Filled },
      );
      expect(transaction.calendarRepository.update).toHaveBeenCalledWith(
        { id: 'calendar-1', ownerId: 'owner-1', version: 1 },
        { version: 2 },
      );
      expect(result.version).toBe(2);
    });

    it('does not increment the version when text and status are unchanged', async () => {
      const door = Object.assign(new MinAdventDoorEntity(), {
        id: 'door-3',
        calendarId: 'calendar-1',
        day: 3,
        status: MinAdventDoorStatus.Filled,
        text: 'Same',
      });
      transaction.doors.push(door);

      await repository.replaceDoorText('owner-1', 'calendar-1', 3, 1, 'Same');

      expect(transaction.doorRepository.update).not.toHaveBeenCalled();
      expect(transaction.calendarRepository.update).not.toHaveBeenCalled();
    });
  });

  describe('openSharedDoor()', () => {
    it('checks the global version before reading the selected door', async () => {
      transaction.calendar.version = 3;

      await expect(
        repository.openSharedDoor('a'.repeat(64), 1, 2, { year: 2026, month: 12, day: 1 }),
      ).rejects.toMatchObject({
        response: expect.objectContaining({ code: 'VERSION_CONFLICT' }),
      });

      expect(transaction.doorRepository.find).not.toHaveBeenCalled();
      expect(transaction.doorRepository.update).not.toHaveBeenCalled();
    });

    it('opens FILLED atomically and increments the version once', async () => {
      const door = Object.assign(new MinAdventDoorEntity(), {
        id: 'door-1',
        calendarId: 'calendar-1',
        day: 1,
        status: MinAdventDoorStatus.Filled,
        text: 'Surprise',
        openedAt: null,
      });
      transaction.calendar.activeToken = 'a'.repeat(64);
      transaction.calendar.status = MinAdventCalendarStatus.Published;
      transaction.doors.push(door);
      transaction.calendarRepository.findOne.mockResolvedValue({
        ...transaction.calendar,
        version: 2,
        doors: [{ ...door, status: MinAdventDoorStatus.Opened }],
      });

      const result = await repository.openSharedDoor('a'.repeat(64), 1, 1, { year: 2026, month: 12, day: 1 });

      expect(transaction.calendarQueryBuilder.setLock).toHaveBeenCalledWith('pessimistic_write');
      expect(transaction.calendarQueryBuilder.where).toHaveBeenCalledWith('calendar.activeToken = :token', {
        token: 'a'.repeat(64),
      });
      expect(transaction.doorRepository.update).toHaveBeenCalledWith(
        { id: door.id },
        { status: MinAdventDoorStatus.Opened, openedAt: expect.any(Date) },
      );
      expect(transaction.calendarRepository.update).toHaveBeenCalledWith(
        { id: 'calendar-1', version: 1 },
        { version: 2 },
      );
      expect(transaction.calendarRepository.update).toHaveBeenCalledTimes(1);
      expect(result.firstOpened).toBe(true);
      expect(result.calendar.version).toBe(2);
    });

    it('does not allow first-opening a door after the calendar is archived', async () => {
      transaction.calendar.status = MinAdventCalendarStatus.Archived;
      transaction.calendar.activeToken = 'a'.repeat(64);
      transaction.doors.push(
        Object.assign(new MinAdventDoorEntity(), {
          id: 'door-1',
          day: 1,
          status: MinAdventDoorStatus.Filled,
        }),
      );

      await expect(
        repository.openSharedDoor('a'.repeat(64), 1, 1, { year: 2026, month: 12, day: 1 }),
      ).rejects.toMatchObject({
        response: expect.objectContaining({ code: 'CALENDAR_ARCHIVED' }),
      });

      expect(transaction.doorRepository.update).not.toHaveBeenCalled();
      expect(transaction.calendarRepository.update).not.toHaveBeenCalled();
    });

    it('rejects empty doors and doors before their December day', async () => {
      transaction.calendar.status = MinAdventCalendarStatus.Published;
      transaction.calendar.activeToken = 'a'.repeat(64);
      transaction.doors.push(
        Object.assign(new MinAdventDoorEntity(), { id: 'door-1', day: 1, status: MinAdventDoorStatus.Empty }),
        Object.assign(new MinAdventDoorEntity(), { id: 'door-2', day: 2, status: MinAdventDoorStatus.Filled }),
      );

      await expect(
        repository.openSharedDoor('a'.repeat(64), 1, 1, { year: 2026, month: 12, day: 1 }),
      ).rejects.toMatchObject({
        response: expect.objectContaining({ code: 'DOOR_EMPTY' }),
      });
      await expect(
        repository.openSharedDoor('a'.repeat(64), 2, 1, { year: 2026, month: 12, day: 1 }),
      ).rejects.toMatchObject({
        response: expect.objectContaining({ code: 'DOOR_NOT_YET_UNLOCKED' }),
      });

      expect(transaction.doorRepository.update).not.toHaveBeenCalled();
      expect(transaction.calendarRepository.update).not.toHaveBeenCalled();
    });

    it('returns already opened content without a mutation when the expected version is current', async () => {
      transaction.calendar.status = MinAdventCalendarStatus.Published;
      transaction.calendar.activeToken = 'a'.repeat(64);
      const openedAt = new Date('2026-12-01T10:15:00.000Z');
      const door = Object.assign(new MinAdventDoorEntity(), {
        id: 'door-1',
        calendarId: 'calendar-1',
        day: 1,
        status: MinAdventDoorStatus.Opened,
        openedAt,
        openedAt: new Date('2026-12-01T10:15:00.000Z'),
      });
      const filledDoor = Object.assign(new MinAdventDoorEntity(), {
        id: 'door-2',
        calendarId: 'calendar-1',
        day: 2,
        status: MinAdventDoorStatus.Filled,
      });
      transaction.doors.push(door, filledDoor);

      const result = await repository.openSharedDoor('a'.repeat(64), 1, 1, { year: 2026, month: 12, day: 1 });

      expect(result.firstOpened).toBe(false);
      expect(result.calendar.doors).toHaveLength(2);
      expect(result.calendar.doors[1].status).toBe(MinAdventDoorStatus.Filled);
      expect(result.calendar.doors[0].openedAt).toEqual(openedAt);
      expect(transaction.doorRepository.update).not.toHaveBeenCalled();
      expect(transaction.calendarRepository.update).not.toHaveBeenCalled();
    });
  });

  describe('closeDoor()', () => {
    function addOpenedDoor(): MinAdventDoorEntity {
      const door = Object.assign(new MinAdventDoorEntity(), {
        id: 'door-1',
        calendarId: 'calendar-1',
        day: 1,
        status: MinAdventDoorStatus.Opened,
      });
      transaction.doors.push(door);
      transaction.calendarRepository.findOne.mockResolvedValue({
        ...transaction.calendar,
        version: 2,
        doors: [{ ...door, status: MinAdventDoorStatus.Filled, openedAt: null }],
      });
      return door;
    }

    it('checks the expected version before reading the door status', async () => {
      transaction.calendar.version = 2;

      await expect(repository.closeDoor('owner-1', 'calendar-1', 1, 1)).rejects.toMatchObject({
        response: expect.objectContaining({ code: 'VERSION_CONFLICT' }),
      });

      expect(transaction.doorQueryBuilder.getMany).not.toHaveBeenCalled();
      expect(transaction.doorRepository.update).not.toHaveBeenCalled();
    });

    it('returns a version conflict before checking an archived calendar', async () => {
      transaction.calendar.status = MinAdventCalendarStatus.Archived;
      transaction.calendar.version = 2;
      transaction.doors.push(Object.assign(new MinAdventDoorEntity(), { day: 1, status: MinAdventDoorStatus.Opened }));

      await expect(repository.closeDoor('owner-1', 'calendar-1', 1, 1)).rejects.toMatchObject({
        response: expect.objectContaining({ code: 'VERSION_CONFLICT' }),
      });

      expect(transaction.doorQueryBuilder.getMany).not.toHaveBeenCalled();
      expect(transaction.doorRepository.update).not.toHaveBeenCalled();
    });

    it('rejects status changes after closure without writing', async () => {
      transaction.calendar.status = MinAdventCalendarStatus.Archived;
      transaction.doors.push(
        Object.assign(new MinAdventDoorEntity(), { id: 'door-1', day: 1, status: MinAdventDoorStatus.Opened }),
        ...Array.from({ length: 23 }, (_, index) =>
          Object.assign(new MinAdventDoorEntity(), { day: index + 2, status: MinAdventDoorStatus.Empty }),
        ),
      );

      await expect(repository.closeDoor('owner-1', 'calendar-1', 1, 1)).rejects.toMatchObject({
        response: expect.objectContaining({ code: 'CALENDAR_ARCHIVED' }),
      });

      expect(transaction.doorQueryBuilder.setLock).toHaveBeenCalledWith('pessimistic_write');
      expect(transaction.doorRepository.update).not.toHaveBeenCalled();
      expect(transaction.calendarRepository.update).not.toHaveBeenCalled();
    });

    it('closes an opened door independently of the date and increments the global version once', async () => {
      const door = addOpenedDoor();
      transaction.doors.push(Object.assign(new MinAdventDoorEntity(), { day: 2, status: MinAdventDoorStatus.Filled }));

      const updated = await repository.closeDoor('owner-1', 'calendar-1', 1, 1);

      expect(transaction.calendarQueryBuilder.setLock).toHaveBeenCalledWith('pessimistic_write');
      expect(transaction.doorQueryBuilder.setLock).toHaveBeenCalledWith('pessimistic_write');
      expect(transaction.doorRepository.update).toHaveBeenCalledWith(
        { id: door.id },
        { status: MinAdventDoorStatus.Filled, openedAt: null, reaction: null },
      );
      expect(transaction.calendarRepository.update).toHaveBeenCalledWith(
        { id: 'calendar-1', ownerId: 'owner-1', version: 1 },
        { version: 2 },
      );
      expect(updated.version).toBe(2);
      expect(updated.doors[0].openedAt).toBeNull();
    });

    it('rejects a door that is not OPENED without writing', async () => {
      transaction.doors.push(
        Object.assign(new MinAdventDoorEntity(), {
          id: 'door-1',
          calendarId: 'calendar-1',
          day: 1,
          status: MinAdventDoorStatus.Filled,
        }),
      );

      await expect(repository.closeDoor('owner-1', 'calendar-1', 1, 1)).rejects.toMatchObject({
        response: expect.objectContaining({ code: 'DOOR_NOT_OPENED' }),
      });

      expect(transaction.doorRepository.update).not.toHaveBeenCalled();
      expect(transaction.calendarRepository.update).not.toHaveBeenCalled();
    });

    describe('updateStatus()', () => {
      it('atomically archives a published calendar without changing its active token', async () => {
        transaction.calendar.status = MinAdventCalendarStatus.Published;
        transaction.calendar.activeToken = 'a'.repeat(64);
        transaction.calendarRepository.findOne.mockResolvedValue({
          ...transaction.calendar,
          status: MinAdventCalendarStatus.Archived,
          version: 2,
          doors: [],
        });

        const result = await repository.updateStatus('owner-1', 'calendar-1', 1, MinAdventCalendarStatus.Archived);

        expect(transaction.calendarQueryBuilder.setLock).toHaveBeenCalledWith('pessimistic_write');
        expect(transaction.calendarRepository.update).toHaveBeenCalledWith(
          { id: 'calendar-1', ownerId: 'owner-1', version: 1 },
          { status: MinAdventCalendarStatus.Archived, version: 2 },
        );
        expect(result.activeToken).toBe('a'.repeat(64));
      });

      it('rejects closing a draft after checking the expected version', async () => {
        transaction.calendar.status = MinAdventCalendarStatus.Draft;

        await expect(
          repository.updateStatus('owner-1', 'calendar-1', 1, MinAdventCalendarStatus.Archived),
        ).rejects.toMatchObject({
          response: expect.objectContaining({ code: 'INVALID_STATUS_TRANSITION' }),
        });

        expect(transaction.calendarRepository.update).not.toHaveBeenCalled();
      });
    });

    describe('updateSharedDoorReaction()', () => {
      function addOpenedDoor(reaction: MinAdventReaction | null = null): MinAdventDoorEntity {
        transaction.calendar.status = MinAdventCalendarStatus.Published;
        transaction.calendar.activeToken = 'a'.repeat(64);
        const door = Object.assign(new MinAdventDoorEntity(), {
          id: 'door-1',
          calendarId: 'calendar-1',
          day: 1,
          status: MinAdventDoorStatus.Opened,
          reaction,
        });
        transaction.doors.push(door);
        return door;
      }

      it('checks the global version before reading the door', async () => {
        transaction.calendar.activeToken = 'a'.repeat(64);
        transaction.calendar.status = MinAdventCalendarStatus.Published;
        transaction.calendar.version = 2;

        await expect(
          repository.updateSharedDoorReaction('a'.repeat(64), 1, 1, MinAdventReaction.Heart),
        ).rejects.toMatchObject({ response: expect.objectContaining({ code: 'VERSION_CONFLICT' }) });

        expect(transaction.doorQueryBuilder.getOne).not.toHaveBeenCalled();
        expect(transaction.doorRepository.update).not.toHaveBeenCalled();
      });

      it('updates an opened door reaction atomically and increments the version once', async () => {
        const door = addOpenedDoor();
        transaction.calendarRepository.findOne.mockResolvedValue({
          ...transaction.calendar,
          version: 2,
          doors: [{ ...door, reaction: MinAdventReaction.Heart }],
        });

        const updated = await repository.updateSharedDoorReaction('a'.repeat(64), 1, 1, MinAdventReaction.Heart);

        expect(transaction.calendarQueryBuilder.setLock).toHaveBeenCalledWith('pessimistic_write');
        expect(transaction.doorQueryBuilder.setLock).toHaveBeenCalledWith('pessimistic_write');
        expect(transaction.doorRepository.update).toHaveBeenCalledWith(
          { id: door.id },
          {
            reaction: MinAdventReaction.Heart,
          },
        );
        expect(transaction.calendarRepository.update).toHaveBeenCalledWith(
          { id: 'calendar-1', version: 1 },
          { version: 2 },
        );
        expect(transaction.calendarRepository.update).toHaveBeenCalledTimes(1);
        expect(updated.version).toBe(2);
      });

      it('does not increment the version for an unchanged reaction', async () => {
        const door = addOpenedDoor(MinAdventReaction.Heart);
        transaction.calendarRepository.findOne.mockResolvedValue({
          ...transaction.calendar,
          doors: [door],
        });

        const unchanged = await repository.updateSharedDoorReaction('a'.repeat(64), 1, 1, MinAdventReaction.Heart);

        expect(unchanged.version).toBe(1);
        expect(transaction.doorRepository.update).not.toHaveBeenCalled();
        expect(transaction.calendarRepository.update).not.toHaveBeenCalled();
      });

      it('rejects archived calendars and unopened doors without mutation', async () => {
        transaction.calendar.activeToken = 'a'.repeat(64);
        addOpenedDoor();
        transaction.calendar.status = MinAdventCalendarStatus.Archived;

        await expect(
          repository.updateSharedDoorReaction('a'.repeat(64), 1, 1, MinAdventReaction.Heart),
        ).rejects.toMatchObject({ response: expect.objectContaining({ code: 'CALENDAR_ARCHIVED' }) });

        transaction.calendar.status = MinAdventCalendarStatus.Published;
        transaction.doors[0].status = MinAdventDoorStatus.Filled;
        await expect(
          repository.updateSharedDoorReaction('a'.repeat(64), 1, 1, MinAdventReaction.Heart),
        ).rejects.toMatchObject({ response: expect.objectContaining({ code: 'DOOR_NOT_OPENED' }) });

        expect(transaction.doorRepository.update).not.toHaveBeenCalled();
        expect(transaction.calendarRepository.update).not.toHaveBeenCalled();
      });

      it('returns unavailable when the shared token does not resolve a calendar', async () => {
        transaction.calendarQueryBuilder.getOne.mockResolvedValue(null);

        await expect(
          repository.updateSharedDoorReaction('a'.repeat(64), 1, 1, MinAdventReaction.Heart),
        ).rejects.toBeInstanceOf(NotFoundException);
        expect(transaction.doorRepository.update).not.toHaveBeenCalled();
      });
    });
  });
});
