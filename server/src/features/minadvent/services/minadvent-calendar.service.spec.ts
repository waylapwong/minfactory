import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { MinFactoryUser } from '../../minfactory/models/domains/minfactory-user.js';
import { MinAdventCalendarRepositoryMock } from '../mocks/minadvent-calendar.repository.mock.js';
import { MinAdventCalendarEntity } from '../models/entities/minadvent-calendar.entity.js';
import { MinAdventDoorEntity } from '../models/entities/minadvent-door.entity.js';
import { MinAdventCalendarStatus } from '../models/enums/minadvent-calendar-status.enum.js';
import { MinAdventDoorStatus } from '../models/enums/minadvent-door-status.enum.js';
import { MinAdventReaction } from '../models/enums/minadvent-reaction.enum.js';
import { MinAdventCalendarService } from './minadvent-calendar.service.js';

describe('MinAdventCalendarService', () => {
  let service: MinAdventCalendarService;
  let repository: MinAdventCalendarRepositoryMock;
  const owner = { id: 'owner-1' } as MinFactoryUser;

  beforeEach(() => {
    repository = new MinAdventCalendarRepositoryMock();
    service = new MinAdventCalendarService(repository as never);
  });

  it('creates a calendar with exactly 24 empty doors', async () => {
    const calendar = new MinAdventCalendarEntity();
    calendar.id = 'calendar-1';
    calendar.title = 'December';
    calendar.recipientName = 'Alex';
    calendar.year = 1901;
    calendar.version = 1;
    calendar.status = MinAdventCalendarStatus.Draft;
    calendar.doors = Array.from({ length: 24 }, (_, index) => ({
      day: 24 - index,
      status: MinAdventDoorStatus.Empty,
    })) as MinAdventCalendarEntity['doors'];
    repository.create.mockResolvedValue(calendar);

    const result = await service.create(owner, { title: 'December', recipientName: 'Alex', year: 1901 });

    expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({ ownerId: owner.id, year: 1901 }));
    expect(result.id).toBe('calendar-1');
    expect(result.doors).toHaveLength(24);
    expect(result.doors.map((door) => door.day)).toEqual(Array.from({ length: 24 }, (_, index) => index + 1));
    expect(result.doors.every((door) => door.status === MinAdventDoorStatus.Empty)).toBe(true);
  });

  it('rejects years outside the supported calendar range', async () => {
    await expect(service.create(owner, { title: 'December', recipientName: 'Alex', year: 0 })).rejects.toThrow();
    await expect(service.create(owner, { title: 'December', recipientName: 'Alex', year: 10000 })).rejects.toThrow();
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('rejects calendar titles and recipient names longer than 50 characters', async () => {
    await expect(service.create(owner, { title: 'T'.repeat(51), recipientName: 'Alex', year: 2026 })).rejects.toThrow();
    await expect(
      service.create(owner, { title: 'December', recipientName: 'A'.repeat(51), year: 2026 }),
    ).rejects.toThrow();
  });

  it('accepts the first and last supported calendar years', async () => {
    await service.create(owner, { title: 'First', recipientName: 'Alex', year: 1 });
    await service.create(owner, { title: 'Last', recipientName: 'Alex', year: 9999 });

    expect(repository.create).toHaveBeenNthCalledWith(1, expect.objectContaining({ year: 1 }));
    expect(repository.create).toHaveBeenNthCalledWith(2, expect.objectContaining({ year: 9999 }));
  });

  it('preserves an explicit status regardless of calendar year or door state', async () => {
    const calendar = Object.assign(new MinAdventCalendarEntity(), {
      id: 'calendar-1',
      ownerId: owner.id,
      year: 1901,
      status: MinAdventCalendarStatus.Published,
      doors: [Object.assign(new MinAdventDoorEntity(), { day: 1, status: MinAdventDoorStatus.Opened })],
    });
    repository.findById.mockResolvedValue(calendar);

    const result = await service.get(owner, calendar.id);

    expect(result.status).toBe(MinAdventCalendarStatus.Published);
  });

  it('does not expose another owner calendar', async () => {
    const calendar = new MinAdventCalendarEntity();
    calendar.ownerId = 'someone-else';
    repository.findById.mockResolvedValue(calendar);

    await expect(service.get(owner, 'calendar-1')).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('returns the opened timestamp in the owner calendar DTO', async () => {
    const openedAt = new Date('2026-12-01T10:15:00.000Z');
    const calendar = Object.assign(new MinAdventCalendarEntity(), {
      id: 'calendar-1',
      ownerId: owner.id,
      doors: [
        Object.assign(new MinAdventDoorEntity(), {
          day: 1,
          status: MinAdventDoorStatus.Opened,
          text: 'Surprise',
          openedAt,
        }),
      ],
    });
    repository.findById.mockResolvedValue(calendar);

    const result = await service.get(owner, calendar.id);

    expect(result.doors[0].openedAt).toEqual(openedAt);
  });

  it('returns the creation timestamp in the owner calendar DTO', async () => {
    const createdAt = new Date('2024-01-01T00:00:00.000Z');
    const calendar = Object.assign(new MinAdventCalendarEntity(), {
      id: 'calendar-1',
      ownerId: owner.id,
      createdAt,
    });
    repository.findById.mockResolvedValue(calendar);

    const result = await service.get(owner, calendar.id);

    expect(result.createdAt).toEqual(createdAt);
  });

  it('rejects metadata changes made with an outdated global version', async () => {
    const calendar = new MinAdventCalendarEntity();
    calendar.id = 'calendar-1';
    calendar.ownerId = owner.id;
    calendar.version = 3;
    repository.findById.mockResolvedValue(calendar);

    await expect(
      service.update(owner, calendar.id, { dedication: 'Updated note', expectedVersion: 2 }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(repository.update).not.toHaveBeenCalled();
  });

  it('does not increase the version when metadata is unchanged', async () => {
    const calendar = new MinAdventCalendarEntity();
    calendar.id = 'calendar-1';
    calendar.ownerId = owner.id;
    calendar.title = 'Same title';
    calendar.recipientName = 'Alex';
    calendar.version = 3;
    repository.findById.mockResolvedValue(calendar);

    const result = await service.update(owner, calendar.id, { title: 'Same title', expectedVersion: 3 });

    expect(result.version).toBe(3);
    expect(repository.update).not.toHaveBeenCalled();
  });

  it('updates, preserves line breaks in, and clears a dedication', async () => {
    const dedication = 'For you,\n\nwith love.';
    const calendar = Object.assign(new MinAdventCalendarEntity(), {
      id: 'calendar-1',
      ownerId: owner.id,
      title: 'December',
      recipientName: 'Alex',
      dedication: null,
      version: 3,
      status: MinAdventCalendarStatus.Draft,
      doors: [],
    });
    repository.findById.mockResolvedValue(calendar);
    repository.update.mockImplementation((domain) =>
      Promise.resolve(
        Object.assign(new MinAdventCalendarEntity(), calendar, {
          dedication: domain.dedication,
          version: domain.version,
        }),
      ),
    );

    const updated = await service.update(owner, calendar.id, { dedication, expectedVersion: 3 });

    expect(updated.dedication).toBe(dedication);
    expect(updated.version).toBe(4);
    expect(repository.update).toHaveBeenCalledWith(expect.objectContaining({ dedication, version: 4 }), 3);

    repository.findById.mockResolvedValue(Object.assign({}, calendar, { dedication, version: 4 }));
    repository.update.mockImplementation((domain) =>
      Promise.resolve(
        Object.assign(new MinAdventCalendarEntity(), calendar, {
          dedication: domain.dedication,
          version: domain.version,
        }),
      ),
    );
    const cleared = await service.update(owner, calendar.id, { dedication: ' \n ', expectedVersion: 4 });

    expect(cleared.dedication).toBeNull();
    expect(repository.update).toHaveBeenLastCalledWith(expect.objectContaining({ dedication: null }), 4);
  });

  it('allows 512 code points and rejects longer dedications', async () => {
    const calendar = Object.assign(new MinAdventCalendarEntity(), {
      id: 'calendar-1',
      ownerId: owner.id,
      dedication: null,
      version: 1,
      status: MinAdventCalendarStatus.Draft,
      doors: [],
    });
    repository.findById.mockResolvedValue(calendar);
    repository.update.mockImplementation((domain) =>
      Promise.resolve(
        Object.assign(new MinAdventCalendarEntity(), calendar, {
          dedication: domain.dedication,
          version: domain.version,
        }),
      ),
    );

    await service.update(owner, calendar.id, { dedication: '😀'.repeat(512), expectedVersion: 1 });
    expect(repository.update).toHaveBeenCalled();

    repository.findById.mockResolvedValue(Object.assign({}, calendar, { version: 2 }));
    repository.update.mockClear();
    await expect(
      service.update(owner, calendar.id, { dedication: '😀'.repeat(513), expectedVersion: 2 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(repository.update).not.toHaveBeenCalled();
  });

  describe('updateSharing()', () => {
    it('publishes with a cryptographically random token and advances the global version', async () => {
      const calendar = Object.assign(new MinAdventCalendarEntity(), {
        id: 'calendar-1',
        ownerId: owner.id,
        title: 'December',
        recipientName: 'Alex',
        year: 2026,
        version: 2,
        status: MinAdventCalendarStatus.Published,
        activeToken: 'a'.repeat(64),
        doors: [],
      });
      repository.findById.mockResolvedValue(
        Object.assign({}, calendar, { status: MinAdventCalendarStatus.Draft, activeToken: null }),
      );
      repository.updateSharing.mockResolvedValue(calendar);

      const result = await service.updateSharing(owner, calendar.id, { published: true, expectedVersion: 2 });

      expect(repository.updateSharing).toHaveBeenCalledWith(
        owner.id,
        calendar.id,
        2,
        true,
        expect.stringMatching(/^[a-f0-9]{64}$/),
      );
      expect(result).toEqual({
        published: true,
        status: MinAdventCalendarStatus.Published,
        sharedUrl: `/minadvent/shared/${calendar.activeToken}`,
        version: 2,
      });
    });

    it('keeps the current version for an unchanged sharing state', async () => {
      const calendar = Object.assign(new MinAdventCalendarEntity(), {
        id: 'calendar-1',
        ownerId: owner.id,
        version: 4,
        status: MinAdventCalendarStatus.Draft,
        activeToken: null,
        doors: [],
      });
      repository.findById.mockResolvedValue(calendar);

      const result = await service.updateSharing(owner, calendar.id, { published: false, expectedVersion: 4 });

      expect(repository.updateSharing).not.toHaveBeenCalled();
      expect(result.version).toBe(4);
      expect(result.sharedUrl).toBeUndefined();
    });

    it('rejects stale global versions before applying a sharing change', async () => {
      const calendar = Object.assign(new MinAdventCalendarEntity(), {
        id: 'calendar-1',
        ownerId: owner.id,
        version: 5,
        status: MinAdventCalendarStatus.Draft,
        activeToken: null,
        doors: [],
      });
      repository.findById.mockResolvedValue(calendar);

      await expect(service.updateSharing(owner, calendar.id, { published: true, expectedVersion: 4 })).rejects.toThrow(
        ConflictException,
      );
      expect(repository.updateSharing).not.toHaveBeenCalled();
    });

    it('does not allow changing sharing for an archived calendar', async () => {
      const calendar = Object.assign(new MinAdventCalendarEntity(), {
        id: 'calendar-1',
        ownerId: owner.id,
        version: 5,
        status: MinAdventCalendarStatus.Archived,
        activeToken: 'a'.repeat(64),
      });
      repository.findById.mockResolvedValue(calendar);

      await expect(service.updateSharing(owner, calendar.id, { published: false, expectedVersion: 5 })).rejects.toThrow(
        ConflictException,
      );
      expect(repository.updateSharing).not.toHaveBeenCalled();
    });
  });

  describe('rotateSharingToken()', () => {
    it('replaces the active token using the current global version', async () => {
      const calendar = Object.assign(new MinAdventCalendarEntity(), {
        id: 'calendar-1',
        ownerId: owner.id,
        title: 'December',
        recipientName: 'Alex',
        year: 2026,
        version: 4,
        status: MinAdventCalendarStatus.Published,
        activeToken: 'b'.repeat(64),
        doors: [],
      });

      repository.findById.mockResolvedValue(calendar);
      repository.updateSharing.mockResolvedValue(calendar);

      await service.rotateSharingToken(owner, calendar.id, { expectedVersion: 4 });

      expect(repository.updateSharing).toHaveBeenCalledWith(
        owner.id,
        calendar.id,
        4,
        true,
        expect.stringMatching(/^[a-f0-9]{64}$/),
      );
    });

    it('rejects rotation when the calendar is unpublished', async () => {
      const calendar = Object.assign(new MinAdventCalendarEntity(), {
        id: 'calendar-1',
        ownerId: owner.id,
        version: 4,
        status: MinAdventCalendarStatus.Draft,
        activeToken: null,
        doors: [],
      });
      repository.findById.mockResolvedValue(calendar);

      await expect(service.rotateSharingToken(owner, calendar.id, { expectedVersion: 4 })).rejects.toThrow();
      expect(repository.updateSharing).not.toHaveBeenCalled();
    });
  });

  describe('updateStatus()', () => {
    it('returns the updated calendar when the repository closes it', async () => {
      const calendar = Object.assign(new MinAdventCalendarEntity(), {
        id: 'calendar-1',
        ownerId: owner.id,
        version: 4,
        status: MinAdventCalendarStatus.Published,
      });
      const updated = Object.assign(new MinAdventCalendarEntity(), {
        ...calendar,
        version: 5,
        status: MinAdventCalendarStatus.Archived,
        doors: [],
      });
      repository.findById.mockResolvedValue(calendar);
      repository.updateStatus.mockResolvedValue(updated);

      const result = await service.updateStatus(owner, calendar.id, {
        expectedVersion: 4,
        status: MinAdventCalendarStatus.Archived,
      });

      expect(repository.updateStatus).toHaveBeenCalledWith(owner.id, calendar.id, 4, MinAdventCalendarStatus.Archived);
      expect(result.status).toBe(MinAdventCalendarStatus.Archived);
      expect(result.version).toBe(5);
    });
  });

  describe('getSharedCalendar()', () => {
    it('returns calendar metadata and door statuses without private block content', async () => {
      const calendar = Object.assign(new MinAdventCalendarEntity(), {
        id: 'calendar-1',
        ownerId: owner.id,
        dedication: 'For Alex',
        title: 'December',
        recipientName: 'Alex',
        year: 2026,
        version: 3,
        status: MinAdventCalendarStatus.Published,
        activeToken: 'c'.repeat(64),
        doors: [
          Object.assign(new MinAdventDoorEntity(), {
            day: 1,
            status: MinAdventDoorStatus.Filled,
            text: 'private',
            openedAt: new Date('2026-12-01T10:15:00.000Z'),
            reaction: null,
          }),
        ],
      });
      repository.findByActiveToken.mockResolvedValue(calendar);

      const result = await service.getSharedCalendar(calendar.activeToken);

      expect(repository.findByActiveToken).toHaveBeenCalledWith(calendar.activeToken);
      expect(result).toEqual(
        expect.objectContaining({
          title: 'December',
          recipientName: 'Alex',
          dedication: 'For Alex',
          year: 2026,
          version: 3,
          status: MinAdventCalendarStatus.Published,
          doors: [{ day: 1, status: MinAdventDoorStatus.Filled, reaction: null }],
        }),
      );
      expect(result?.doors[0]).not.toHaveProperty('text');
      expect(result?.doors[0]).not.toHaveProperty('openedAt');
    });

    it('returns unavailable for malformed or inactive tokens', async () => {
      await expect(service.getSharedCalendar('short')).resolves.toBeNull();
      repository.findByActiveToken.mockResolvedValue(null);
      await expect(service.getSharedCalendar('d'.repeat(64))).resolves.toBeNull();
      expect(repository.findByActiveToken).toHaveBeenCalledTimes(1);
    });
  });

  describe('getSharedDoor()', () => {
    it('returns text only for a currently opened door', async () => {
      repository.getSharedDoor.mockResolvedValue(
        Object.assign(new MinAdventCalendarEntity(), {
          id: 'calendar-1',
          ownerId: owner.id,
          year: 2026,
          version: 5,
          doors: [
            Object.assign(new MinAdventDoorEntity(), {
              day: 2,
              status: MinAdventDoorStatus.Opened,
              text: 'Surprise\n\nSecond line',
              openedAt: new Date('2026-12-01T10:15:00.000Z'),
              reaction: MinAdventReaction.Heart,
            }),
          ],
        }),
      );

      await expect(service.getSharedDoor('e'.repeat(64), 2)).resolves.toEqual({
        day: 2,
        status: MinAdventDoorStatus.Opened,
        text: 'Surprise\n\nSecond line',
        reaction: MinAdventReaction.Heart,
      });
    });

    it('rejects access to content unless the door is currently opened', async () => {
      repository.getSharedDoor.mockResolvedValue(
        Object.assign(new MinAdventCalendarEntity(), {
          id: 'calendar-1',
          year: 2026,
          doors: [
            Object.assign(new MinAdventDoorEntity(), {
              day: 2,
              status: MinAdventDoorStatus.Filled,
              text: 'private',
            }),
          ],
        }),
      );

      await expect(service.getSharedDoor('f'.repeat(64), 2)).rejects.toMatchObject({
        response: expect.objectContaining({ code: 'DOOR_NOT_OPENED' }),
      });
    });
  });

  describe('openSharedDoor()', () => {
    it('returns the animation flag and opened content from the atomic repository operation', async () => {
      repository.openSharedDoor.mockResolvedValue({
        calendar: Object.assign(new MinAdventCalendarEntity(), {
          id: 'calendar-1',
          year: 2026,
          version: 6,
          doors: [
            Object.assign(new MinAdventDoorEntity(), {
              day: 2,
              status: MinAdventDoorStatus.Opened,
              text: '<script>literal text</script>',
              reaction: null,
            }),
          ],
        }),
        firstOpened: true,
      });

      const result = await service.openSharedDoor('a'.repeat(64), 2, { expectedVersion: 5 });

      expect(repository.openSharedDoor).toHaveBeenCalledWith(
        'a'.repeat(64),
        2,
        5,
        expect.objectContaining({ year: expect.any(Number), month: expect.any(Number), day: expect.any(Number) }),
      );
      expect(result).toMatchObject({
        day: 2,
        status: MinAdventDoorStatus.Opened,
        version: 6,
        firstOpened: true,
      });
      expect(result?.text).toBe('<script>literal text</script>');
      expect(result?.reaction).toBeNull();
    });

    it('does not retry a stale open request', async () => {
      repository.openSharedDoor.mockRejectedValue(new ConflictException({ code: 'VERSION_CONFLICT' }));

      await expect(service.openSharedDoor('a'.repeat(64), 2, { expectedVersion: 4 })).rejects.toThrow(
        ConflictException,
      );
      expect(repository.openSharedDoor).toHaveBeenCalledTimes(1);
    });

    describe('updateSharedDoorReaction()', () => {
      it('updates the reaction through the repository and returns its current version', async () => {
        repository.updateSharedDoorReaction.mockResolvedValue(
          Object.assign(new MinAdventCalendarEntity(), {
            version: 7,
            doors: [
              Object.assign(new MinAdventDoorEntity(), {
                day: 2,
                status: MinAdventDoorStatus.Opened,
                reaction: MinAdventReaction.Heart,
              }),
            ],
          }),
        );

        await expect(
          service.updateSharedDoorReaction('a'.repeat(64), 2, {
            expectedVersion: 6,
            reaction: MinAdventReaction.Heart,
          }),
        ).resolves.toEqual({ day: 2, reaction: MinAdventReaction.Heart, version: 7 });
        expect(repository.updateSharedDoorReaction).toHaveBeenCalledWith('a'.repeat(64), 2, 6, MinAdventReaction.Heart);
      });

      it('rejects invalid emoji values and day numbers before repository access', async () => {
        await expect(
          service.updateSharedDoorReaction('a'.repeat(64), 1, {
            expectedVersion: 1,
            reaction: '🎉' as MinAdventReaction,
          }),
        ).rejects.toBeInstanceOf(BadRequestException);
        await expect(
          service.updateSharedDoorReaction('a'.repeat(64), 25, {
            expectedVersion: 1,
            reaction: null,
          }),
        ).rejects.toBeInstanceOf(BadRequestException);
        expect(repository.updateSharedDoorReaction).not.toHaveBeenCalled();
      });

      it('returns unavailable for malformed tokens without repository access', async () => {
        await expect(
          service.updateSharedDoorReaction('short', 1, { expectedVersion: 1, reaction: null }),
        ).resolves.toBeNull();
        expect(repository.updateSharedDoorReaction).not.toHaveBeenCalled();
      });
    });
  });

  describe('updateDoorStatus()', () => {
    const currentCalendar = (calendarOwnerId = owner.id): MinAdventCalendarEntity =>
      Object.assign(new MinAdventCalendarEntity(), {
        id: 'calendar-1',
        ownerId: calendarOwnerId,
        year: 2026,
        version: 8,
        doors: [],
      });

    it.each([1, 24])('closes boundary day %i and maps the updated response', async (day) => {
      const calendar = currentCalendar();
      const updatedCalendar = Object.assign(new MinAdventCalendarEntity(), {
        ...calendar,
        version: 9,
        doors: [Object.assign(new MinAdventDoorEntity(), { day, status: MinAdventDoorStatus.Filled })],
      });
      repository.findById.mockResolvedValue(calendar);
      repository.closeDoor.mockResolvedValue(updatedCalendar);

      const result = await service.updateDoorStatus(owner, calendar.id, day, {
        status: MinAdventDoorStatus.Filled,
        expectedVersion: 8,
      });

      expect(repository.closeDoor).toHaveBeenCalledWith(owner.id, calendar.id, day, 8);
      expect(result).toEqual({ day, status: MinAdventDoorStatus.Filled, version: 9 });
    });

    it.each([0, 25, 1.5])('rejects invalid day %s before accessing the repository', async (day) => {
      await expect(
        service.updateDoorStatus(owner, 'calendar-1', day, {
          status: MinAdventDoorStatus.Filled,
          expectedVersion: 8,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(repository.findById).not.toHaveBeenCalled();
      expect(repository.closeDoor).not.toHaveBeenCalled();
    });

    it('rejects a calendar owned by another user without closing a door', async () => {
      const calendar = currentCalendar('someone-else');
      repository.findById.mockResolvedValue(calendar);

      await expect(
        service.updateDoorStatus(owner, calendar.id, 3, {
          status: MinAdventDoorStatus.Filled,
          expectedVersion: 8,
        }),
      ).rejects.toBeInstanceOf(ForbiddenException);

      expect(repository.closeDoor).not.toHaveBeenCalled();
    });

    it('propagates repository conflicts', async () => {
      const calendar = currentCalendar();
      repository.findById.mockResolvedValue(calendar);
      repository.closeDoor.mockRejectedValue(new ConflictException({ code: 'DOOR_NOT_OPENED' }));

      await expect(
        service.updateDoorStatus(owner, calendar.id, 3, {
          status: MinAdventDoorStatus.Filled,
          expectedVersion: 8,
        }),
      ).rejects.toThrow(ConflictException);

      expect(repository.closeDoor).toHaveBeenCalledWith(owner.id, calendar.id, 3, 8);
    });
  });

  describe('updateDoor()', () => {
    const currentCalendar = (): MinAdventCalendarEntity =>
      Object.assign(new MinAdventCalendarEntity(), {
        id: 'calendar-1',
        ownerId: owner.id,
        year: 2026,
        title: 'December',
        recipientName: 'Alex',
        version: 4,
        doors: [
          Object.assign(new MinAdventDoorEntity(), {
            id: 'door-3',
            day: 3,
            status: MinAdventDoorStatus.Empty,
            text: '',
          }),
        ],
      });

    const captureText = (): string[] => {
      const saved: string[] = [];
      repository.replaceDoorText.mockImplementation((_ownerId, _id, day, expectedVersion, text) => {
        saved.push(text);
        const calendar = currentCalendar();
        calendar.version = expectedVersion + 1;
        calendar.doors[0].day = day;
        calendar.doors[0].text = text;
        calendar.doors[0].status = text.trim() ? MinAdventDoorStatus.Filled : MinAdventDoorStatus.Empty;
        return Promise.resolve(calendar);
      });
      return saved;
    };

    it('accepts empty text and exactly 512 characters with line breaks unchanged', async () => {
      repository.findById.mockResolvedValue(currentCalendar());
      const saved = captureText();

      const empty = await service.updateDoor(owner, 'calendar-1', 3, { expectedVersion: 4, text: '' });
      const text = `First line\n\n${'a'.repeat(500)}`;
      await service.updateDoor(owner, 'calendar-1', 3, { expectedVersion: 5, text });

      expect(empty).toEqual({ day: 3, status: MinAdventDoorStatus.Empty, version: 5 });
      expect(saved).toEqual(['', text]);
      expect(repository.replaceDoorText).toHaveBeenCalledTimes(2);
    });

    it('treats whitespace-only text as empty and rejects text beyond 512 characters', async () => {
      repository.findById.mockResolvedValue(currentCalendar());
      const saved = captureText();
      const empty = await service.updateDoor(owner, 'calendar-1', 3, { expectedVersion: 4, text: ' \n\t ' });
      await expect(
        service.updateDoor(owner, 'calendar-1', 3, { expectedVersion: 4, text: 'x'.repeat(513) }),
      ).rejects.toMatchObject({ response: expect.objectContaining({ code: 'INVALID_CONTENT' }) });
      expect(empty.status).toBe(MinAdventDoorStatus.Empty);
      expect(saved).toEqual(['']);
      expect(repository.replaceDoorText).toHaveBeenCalledTimes(1);
    });

    it('preserves HTML-looking content as plain text and counts Unicode characters', async () => {
      repository.findById.mockResolvedValue(currentCalendar());
      const saved = captureText();
      const text = '<script>alert(1)</script> 😀';

      await service.updateDoor(owner, 'calendar-1', 3, { expectedVersion: 4, text });

      expect(saved).toEqual([text]);
      await expect(
        service.updateDoor(owner, 'calendar-1', 3, { expectedVersion: 4, text: '😀'.repeat(513) }),
      ).rejects.toMatchObject({ response: expect.objectContaining({ code: 'INVALID_CONTENT' }) });
    });
  });
});
