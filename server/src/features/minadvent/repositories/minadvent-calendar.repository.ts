import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { MinAdventDomainMapper } from '../mapper/minadvent-domain.mapper.js';
import { MinAdventEntityMapper } from '../mapper/minadvent-entity.mapper.js';
import { MinAdventCalendar } from '../models/domains/minadvent-calendar.js';
import { MinAdventCalendarEntity } from '../models/entities/minadvent-calendar.entity.js';
import { MinAdventDoorEntity } from '../models/entities/minadvent-door.entity.js';
import { MinAdventDoorStatus } from '../models/enums/minadvent-door-status.enum.js';
import { MinAdventCalendarStatus } from '../models/enums/minadvent-calendar-status.enum.js';

@Injectable()
export class MinAdventCalendarRepository {
  constructor(
    @InjectRepository(MinAdventCalendarEntity)
    private readonly calendars: Repository<MinAdventCalendarEntity>,
    private readonly dataSource: DataSource,
  ) {}

  public async closeDoor(
    ownerId: string,
    calendarId: string,
    day: number,
    expectedVersion: number,
  ): Promise<MinAdventCalendarEntity> {
    return this.dataSource.transaction(async (manager) => {
      const calendarRepository = manager.getRepository(MinAdventCalendarEntity);
      const doorRepository = manager.getRepository(MinAdventDoorEntity);
      const calendar = await calendarRepository
        .createQueryBuilder('calendar')
        .setLock('pessimistic_write')
        .where('calendar.id = :calendarId AND calendar.ownerId = :ownerId', { calendarId, ownerId })
        .getOne();
      if (!calendar) {
        throw new NotFoundException('Calendar not found.');
      }
      if (calendar.version !== expectedVersion) {
        throw new ConflictException({
          code: 'VERSION_CONFLICT',
          message: 'Der Kalender wurde zwischenzeitlich geändert.',
        });
      }
      const doors = await doorRepository
        .createQueryBuilder('door')
        .setLock('pessimistic_write')
        .where('door.calendarId = :calendarId', { calendarId })
        .getMany();
      if (calendar.status === MinAdventCalendarStatus.Archived) {
        throw new ConflictException({
          code: 'CALENDAR_ARCHIVED',
          message: 'Archivierte Kalender können nicht bearbeitet werden.',
        });
      }
      const door = doors.find((candidate) => candidate.day === day);
      if (!door) {
        throw new NotFoundException('Door not found.');
      }
      if (door.status !== MinAdventDoorStatus.Opened) {
        throw new ConflictException({
          code: 'DOOR_NOT_OPENED',
          message: 'Nur geöffnete Türchen können geschlossen werden.',
        });
      }
      await doorRepository.update(
        { id: door.id },
        { status: MinAdventDoorStatus.Filled, openedAt: null, reaction: null },
      );
      const result = await calendarRepository.update(
        { id: calendarId, ownerId, version: expectedVersion },
        { version: expectedVersion + 1 },
      );
      if (!result.affected) {
        throw new ConflictException({
          code: 'VERSION_CONFLICT',
          message: 'Der Kalender wurde zwischenzeitlich geändert.',
        });
      }
      const updated = await this.findById(calendarId, calendarRepository);
      if (!updated) {
        throw new NotFoundException('Calendar not found.');
      }
      return updated;
    });
  }

  public async create(calendar: MinAdventCalendar): Promise<MinAdventCalendarEntity> {
    return this.dataSource.transaction(async (manager) => {
      const calendarRepository = manager.getRepository(MinAdventCalendarEntity);
      const doorRepository = manager.getRepository(MinAdventDoorEntity);
      const savedCalendar = await calendarRepository.save(
        calendarRepository.create(MinAdventDomainMapper.toEntity(calendar)),
      );
      const doors = MinAdventDomainMapper.toDoorEntities(calendar, savedCalendar.id).map((door) =>
        doorRepository.create(door),
      );
      await doorRepository.save(doors);
      const createdCalendar = await this.findById(savedCalendar.id, calendarRepository);
      if (!createdCalendar) {
        throw new NotFoundException('Calendar not found.');
      }
      return createdCalendar;
    });
  }

  public async delete(ownerId: string, calendarId: string, expectedVersion: number): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(MinAdventCalendarEntity);
      const calendar = await repository
        .createQueryBuilder('calendar')
        .setLock('pessimistic_write')
        .where('calendar.id = :calendarId', { calendarId })
        .getOne();
      if (!calendar) {
        throw new NotFoundException('Calendar not found.');
      }
      if (calendar.ownerId !== ownerId) {
        throw new ForbiddenException('You do not own this calendar.');
      }
      if (calendar.version !== expectedVersion) {
        throw new ConflictException({
          code: 'VERSION_CONFLICT',
          message: 'Der Kalender wurde zwischenzeitlich geändert.',
        });
      }
      const result = await repository.delete({ id: calendarId, ownerId, version: expectedVersion });
      if (!result.affected) {
        throw new ConflictException({
          code: 'VERSION_CONFLICT',
          message: 'Der Kalender wurde zwischenzeitlich geändert.',
        });
      }
    });
  }

  public async findByActiveToken(token: string): Promise<MinAdventCalendarEntity | null> {
    return this.calendars.findOne({
      where: {
        activeToken: token,
        status: In([MinAdventCalendarStatus.Published, MinAdventCalendarStatus.Archived]),
      },
      relations: { doors: true },
      order: { doors: { day: 'ASC' } },
    });
  }

  public async findById(id: string, repository = this.calendars): Promise<MinAdventCalendarEntity | null> {
    return repository.findOne({
      where: { id },
      relations: { doors: true },
      order: { doors: { day: 'ASC' } },
    });
  }

  public async findByOwner(ownerId: string): Promise<MinAdventCalendarEntity[]> {
    return this.calendars.find({
      where: { ownerId },
      relations: { doors: true },
      order: { year: 'DESC', createdAt: 'DESC', doors: { day: 'ASC' } },
    });
  }

  public async getSharedDoor(token: string, day: number): Promise<MinAdventCalendarEntity | null> {
    const calendar = await this.calendars.findOne({
      where: {
        activeToken: token,
        status: In([MinAdventCalendarStatus.Published, MinAdventCalendarStatus.Archived]),
      },
      relations: { doors: true },
      order: { doors: { day: 'ASC' } },
    });
    if (!calendar) {
      return null;
    }
    calendar.doors = (calendar.doors ?? []).filter((door) => door.day === day);
    return calendar;
  }

  public async openSharedDoor(
    token: string,
    day: number,
    expectedVersion: number,
    currentDate: { year: number; month: number; day: number },
  ): Promise<{ calendar: MinAdventCalendarEntity; firstOpened: boolean }> {
    return this.dataSource.transaction(async (manager) => {
      const calendarRepository = manager.getRepository(MinAdventCalendarEntity);
      const doorRepository = manager.getRepository(MinAdventDoorEntity);
      const calendar = await calendarRepository
        .createQueryBuilder('calendar')
        .setLock('pessimistic_write')
        .where('calendar.activeToken = :token', { token })
        .getOne();
      if (!calendar) {
        throw new NotFoundException('Shared calendar is unavailable.');
      }
      if (calendar.version !== expectedVersion) {
        throw new ConflictException({
          code: 'VERSION_CONFLICT',
          message: 'Der Kalender wurde zwischenzeitlich geändert.',
        });
      }
      if (calendar.status === MinAdventCalendarStatus.Archived) {
        throw new ConflictException({
          code: 'CALENDAR_ARCHIVED',
          message: 'Archivierte Kalender können nicht geöffnet werden.',
        });
      }
      if (calendar.status !== MinAdventCalendarStatus.Published) {
        throw new NotFoundException('Shared calendar is unavailable.');
      }
      const doors = await doorRepository.find({ where: { calendarId: calendar.id } });
      const door = doors.find((candidate) => candidate.day === day);
      if (!door) {
        throw new NotFoundException('Door not found.');
      }
      if (door.status === MinAdventDoorStatus.Opened) {
        calendar.doors = doors;
        return { calendar, firstOpened: false };
      }
      if (door.status !== MinAdventDoorStatus.Filled) {
        throw new ConflictException({ code: 'DOOR_EMPTY', message: 'Dieses Türchen enthält keinen Inhalt.' });
      }
      if (
        currentDate.year < calendar.year ||
        (currentDate.year === calendar.year &&
          (currentDate.month < 12 || (currentDate.month === 12 && currentDate.day < day)))
      ) {
        throw new ConflictException({
          code: 'DOOR_NOT_YET_UNLOCKED',
          message: 'Dieses Türchen ist noch nicht freigegeben.',
        });
      }
      await doorRepository.update({ id: door.id }, { status: MinAdventDoorStatus.Opened, openedAt: new Date() });
      const update = await calendarRepository.update(
        { id: calendar.id, version: expectedVersion },
        { version: expectedVersion + 1 },
      );
      if (!update.affected) {
        throw new ConflictException({
          code: 'VERSION_CONFLICT',
          message: 'Der Kalender wurde zwischenzeitlich geändert.',
        });
      }
      const refreshed = await calendarRepository.findOne({
        where: { id: calendar.id },
        relations: { doors: true },
        order: { doors: { day: 'ASC' } },
      });
      if (!refreshed) {
        throw new NotFoundException('Calendar not found.');
      }
      return { calendar: refreshed, firstOpened: true };
    });
  }

  public async updateSharedDoorReaction(
    token: string,
    day: number,
    expectedVersion: number,
    reaction: MinAdventDoorEntity['reaction'],
  ): Promise<MinAdventCalendarEntity> {
    return this.dataSource.transaction(async (manager) => {
      const calendarRepository = manager.getRepository(MinAdventCalendarEntity);
      const doorRepository = manager.getRepository(MinAdventDoorEntity);
      const calendar = await calendarRepository
        .createQueryBuilder('calendar')
        .setLock('pessimistic_write')
        .where('calendar.activeToken = :token', { token })
        .getOne();
      if (!calendar) {
        throw new NotFoundException('Shared calendar is unavailable.');
      }
      if (calendar.version !== expectedVersion) {
        throw new ConflictException({
          code: 'VERSION_CONFLICT',
          message: 'Der Kalender wurde zwischenzeitlich geändert.',
        });
      }
      if (calendar.status === MinAdventCalendarStatus.Archived) {
        throw new ConflictException({
          code: 'CALENDAR_ARCHIVED',
          message: 'Archivierte Kalender können nicht geändert werden.',
        });
      }
      if (calendar.status !== MinAdventCalendarStatus.Published) {
        throw new NotFoundException('Shared calendar is unavailable.');
      }
      const door = await doorRepository
        .createQueryBuilder('door')
        .setLock('pessimistic_write')
        .where('door.calendarId = :calendarId AND door.day = :day', { calendarId: calendar.id, day })
        .getOne();
      if (!door) {
        throw new NotFoundException('Door not found.');
      }
      if (door.status !== MinAdventDoorStatus.Opened) {
        throw new ConflictException({
          code: 'DOOR_NOT_OPENED',
          message: 'Nur geöffnete Türchen können bewertet werden.',
        });
      }
      if ((door.reaction ?? null) === reaction) {
        const unchanged = await this.findById(calendar.id, calendarRepository);
        if (!unchanged) {
          throw new NotFoundException('Calendar not found.');
        }
        return unchanged;
      }

      await doorRepository.update({ id: door.id }, { reaction });
      const result = await calendarRepository.update(
        { id: calendar.id, version: expectedVersion },
        { version: expectedVersion + 1 },
      );
      if (!result.affected) {
        throw new ConflictException({
          code: 'VERSION_CONFLICT',
          message: 'Der Kalender wurde zwischenzeitlich geändert.',
        });
      }
      const updated = await this.findById(calendar.id, calendarRepository);
      if (!updated) {
        throw new NotFoundException('Calendar not found.');
      }
      return updated;
    });
  }

  public async replaceDoorText(
    ownerId: string,
    calendarId: string,
    day: number,
    expectedVersion: number,
    text: string,
  ): Promise<MinAdventCalendarEntity> {
    return this.dataSource.transaction(async (manager) => {
      const calendarRepository = manager.getRepository(MinAdventCalendarEntity);
      const doorRepository = manager.getRepository(MinAdventDoorEntity);
      const currentCalendar = await calendarRepository
        .createQueryBuilder('calendar')
        .setLock('pessimistic_write')
        .where('calendar.id = :id AND calendar.ownerId = :ownerId', { id: calendarId, ownerId })
        .getOne();
      if (!currentCalendar) {
        throw new NotFoundException('Calendar not found.');
      }
      if (currentCalendar.version !== expectedVersion) {
        throw new ConflictException({
          code: 'VERSION_CONFLICT',
          message: 'Der Kalender wurde zwischenzeitlich geändert.',
        });
      }

      const doors = await doorRepository
        .createQueryBuilder('door')
        .setLock('pessimistic_write')
        .where('door.calendarId = :calendarId', { calendarId })
        .getMany();
      if (currentCalendar.status === MinAdventCalendarStatus.Archived) {
        throw new ConflictException({
          code: 'CALENDAR_ARCHIVED',
          message: 'Archivierte Kalender können nicht bearbeitet werden.',
        });
      }
      const door = doors.find((candidate) => candidate.day === day);
      if (!door) {
        throw new NotFoundException('Door not found.');
      }
      if (door.status === MinAdventDoorStatus.Opened) {
        throw new ConflictException({
          code: 'DOOR_OPENED',
          message: 'Geöffnete Türchen können nicht bearbeitet werden.',
        });
      }

      const nextStatus = text.trim().length > 0 ? MinAdventDoorStatus.Filled : MinAdventDoorStatus.Empty;
      if (door.text === text && door.status === nextStatus) {
        const unchanged = await this.findById(calendarId, calendarRepository);
        if (!unchanged) {
          throw new NotFoundException('Calendar not found.');
        }
        return unchanged;
      }
      await doorRepository.update({ id: door.id }, { text, status: nextStatus });
      const result = await calendarRepository.update(
        { id: calendarId, ownerId, version: expectedVersion },
        { version: expectedVersion + 1 },
      );
      if (!result.affected) {
        throw new ConflictException({
          code: 'VERSION_CONFLICT',
          message: 'Der Kalender wurde zwischenzeitlich geändert.',
        });
      }

      const updated = await this.findById(calendarId, calendarRepository);
      if (!updated) {
        throw new NotFoundException('Calendar not found.');
      }
      return updated;
    });
  }

  public async update(calendar: MinAdventCalendar, expectedVersion: number): Promise<MinAdventCalendarEntity> {
    return this.dataSource.transaction(async (manager) => {
      const calendarRepository = manager.getRepository(MinAdventCalendarEntity);
      const doorRepository = manager.getRepository(MinAdventDoorEntity);
      const currentCalendar = await calendarRepository
        .createQueryBuilder('calendar')
        .setLock('pessimistic_write')
        .where('calendar.id = :id AND calendar.ownerId = :ownerId', {
          id: calendar.id,
          ownerId: calendar.ownerId,
        })
        .getOne();
      if (!currentCalendar) {
        throw new NotFoundException('Calendar not found.');
      }
      if (currentCalendar.version !== expectedVersion) {
        throw new ConflictException({
          code: 'VERSION_CONFLICT',
          message: 'Der Kalender wurde zwischenzeitlich geändert.',
        });
      }
      const currentDoors = await doorRepository
        .createQueryBuilder('door')
        .setLock('pessimistic_write')
        .where('door.calendarId = :calendarId', { calendarId: currentCalendar.id })
        .getMany();
      if (currentCalendar.status === MinAdventCalendarStatus.Archived) {
        throw new ConflictException({
          code: 'CALENDAR_ARCHIVED',
          message: 'Archivierte Kalender können nicht bearbeitet werden.',
        });
      }

      const result = await calendarRepository.update(
        { id: calendar.id, ownerId: calendar.ownerId, version: expectedVersion },
        {
          title: calendar.title,
          recipientName: calendar.recipientName,
          dedication: calendar.dedication,
          version: expectedVersion + 1,
        },
      );
      if (!result.affected) {
        throw new ConflictException({
          code: 'VERSION_CONFLICT',
          message: 'Der Kalender wurde zwischenzeitlich geändert.',
        });
      }
      const updatedCalendar = await this.findById(calendar.id, calendarRepository);
      if (!updatedCalendar) {
        throw new NotFoundException('Calendar not found.');
      }
      return updatedCalendar;
    });
  }

  public async updateSharing(
    ownerId: string,
    calendarId: string,
    expectedVersion: number,
    published: boolean,
    activeToken: string | null,
  ): Promise<MinAdventCalendarEntity> {
    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(MinAdventCalendarEntity);
      const calendar = await repository
        .createQueryBuilder('calendar')
        .setLock('pessimistic_write')
        .where('calendar.id = :calendarId AND calendar.ownerId = :ownerId', { calendarId, ownerId })
        .getOne();
      if (!calendar) {
        throw new NotFoundException('Calendar not found.');
      }
      if (calendar.version !== expectedVersion) {
        throw new ConflictException({
          code: 'VERSION_CONFLICT',
          message: 'Der Kalender wurde zwischenzeitlich geändert.',
        });
      }
      if (calendar.status === MinAdventCalendarStatus.Archived) {
        throw new ConflictException({
          code: 'CALENDAR_ARCHIVED',
          message: 'Die Freigabe archivierter Kalender kann nicht geändert werden.',
        });
      }
      const result = await repository.update(
        { id: calendarId, ownerId, version: expectedVersion },
        {
          status: published ? MinAdventCalendarStatus.Published : MinAdventCalendarStatus.Draft,
          activeToken,
          version: expectedVersion + 1,
        },
      );
      if (!result.affected) {
        throw new ConflictException({
          code: 'VERSION_CONFLICT',
          message: 'Der Kalender wurde zwischenzeitlich geändert.',
        });
      }
      const updated = await this.findById(calendarId, repository);
      if (!updated) {
        throw new NotFoundException('Calendar not found.');
      }
      return updated;
    });
  }

  public async updateStatus(
    ownerId: string,
    calendarId: string,
    expectedVersion: number,
    status: MinAdventCalendarStatus.Published | MinAdventCalendarStatus.Archived,
  ): Promise<MinAdventCalendarEntity> {
    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(MinAdventCalendarEntity);
      const calendar = await repository
        .createQueryBuilder('calendar')
        .setLock('pessimistic_write')
        .where('calendar.id = :calendarId AND calendar.ownerId = :ownerId', { calendarId, ownerId })
        .getOne();
      if (!calendar) {
        throw new NotFoundException('Calendar not found.');
      }
      if (calendar.version !== expectedVersion) {
        throw new ConflictException({
          code: 'VERSION_CONFLICT',
          message: 'Der Kalender wurde zwischenzeitlich geändert.',
        });
      }
      const allowedTransition =
        (calendar.status === MinAdventCalendarStatus.Published && status === MinAdventCalendarStatus.Archived) ||
        (calendar.status === MinAdventCalendarStatus.Archived && status === MinAdventCalendarStatus.Published);
      if (!allowedTransition) {
        throw new ConflictException({
          code: 'INVALID_STATUS_TRANSITION',
          message: 'Dieser Statuswechsel ist nicht zulässig.',
        });
      }
      const result = await repository.update(
        { id: calendarId, ownerId, version: expectedVersion },
        { status, version: expectedVersion + 1 },
      );
      if (!result.affected) {
        throw new ConflictException({
          code: 'VERSION_CONFLICT',
          message: 'Der Kalender wurde zwischenzeitlich geändert.',
        });
      }
      const updated = await this.findById(calendarId, repository);
      if (!updated) {
        throw new NotFoundException('Calendar not found.');
      }
      return updated;
    });
  }
}
