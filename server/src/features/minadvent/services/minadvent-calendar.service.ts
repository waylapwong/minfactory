import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { MinFactoryUser } from '../../minfactory/models/domains/minfactory-user.js';
import { MinAdventDomainMapper } from '../mapper/minadvent-domain.mapper.js';
import { MinAdventDtoMapper } from '../mapper/minadvent-dto.mapper.js';
import { MinAdventEntityMapper } from '../mapper/minadvent-entity.mapper.js';
import { MinAdventCalendar } from '../models/domains/minadvent-calendar.js';
import { MinAdventCalendarCreateDto } from '../models/dtos/minadvent-calendar-create.dto.js';
import { MinAdventCalendarDeleteDto } from '../models/dtos/minadvent-calendar-delete.dto.js';
import { MinAdventCalendarStatusUpdateDto } from '../models/dtos/minadvent-calendar-status-update.dto.js';
import { MinAdventCalendarUpdateDto } from '../models/dtos/minadvent-calendar-update.dto.js';
import { MinAdventCalendarDto } from '../models/dtos/minadvent-calendar.dto.js';
import { MinAdventDoorStatusUpdateDto } from '../models/dtos/minadvent-door-status-update.dto.js';
import { MinAdventDoorUpdateResponseDto } from '../models/dtos/minadvent-door-update-response.dto.js';
import { MinAdventDoorUpdateDto } from '../models/dtos/minadvent-door-update.dto.js';
import { MinAdventSharedCalendarDto } from '../models/dtos/minadvent-shared-calendar.dto.js';
import { MinAdventSharedDoorContentDto } from '../models/dtos/minadvent-shared-door-content.dto.js';
import { MinAdventSharedDoorOpenResponseDto } from '../models/dtos/minadvent-shared-door-open-response.dto.js';
import { MinAdventSharedDoorOpenDto } from '../models/dtos/minadvent-shared-door-open.dto.js';
import { MinAdventSharedDoorReactionUpdateDto } from '../models/dtos/minadvent-shared-door-reaction-update.dto.js';
import { MinAdventSharedDoorReactionUpdateResponseDto } from '../models/dtos/minadvent-shared-door-reaction-update-response.dto.js';
import { MinAdventSharingResponseDto } from '../models/dtos/minadvent-sharing-response.dto.js';
import { MinAdventSharingUpdateDto } from '../models/dtos/minadvent-sharing-update.dto.js';
import { MinAdventTokenRotationDto } from '../models/dtos/minadvent-token-rotation.dto.js';
import { MinAdventDoorStatus } from '../models/enums/minadvent-door-status.enum.js';
import { MinAdventCalendarStatus } from '../models/enums/minadvent-calendar-status.enum.js';
import { MinAdventReaction } from '../models/enums/minadvent-reaction.enum.js';
import { MinAdventCalendarRepository } from '../repositories/minadvent-calendar.repository.js';

@Injectable()
export class MinAdventCalendarService {
  constructor(private readonly calendarRepository: MinAdventCalendarRepository) {}

  public async create(user: MinFactoryUser, input: MinAdventCalendarCreateDto): Promise<MinAdventCalendarDto> {
    this.validateCreate(input);
    const domain = MinAdventDtoMapper.toDomain(input, user.id);
    return MinAdventDomainMapper.toDto(MinAdventEntityMapper.toDomain(await this.calendarRepository.create(domain)));
  }

  public async delete(user: MinFactoryUser, id: string, input: MinAdventCalendarDeleteDto): Promise<void> {
    await this.calendarRepository.delete(user.id, id, input.expectedVersion);
  }

  public async get(user: MinFactoryUser, id: string): Promise<MinAdventCalendarDto> {
    return MinAdventDomainMapper.toDto(await this.requireOwnedCalendar(user, id));
  }

  public async getSharedCalendar(token: string): Promise<MinAdventSharedCalendarDto | null> {
    if (!/^[a-f0-9]{64}$/.test(token)) {
      return null;
    }
    const entity = await this.calendarRepository.findByActiveToken(token);
    if (!entity) {
      return null;
    }
    const calendar = MinAdventEntityMapper.toDomain(entity);
    const response = new MinAdventSharedCalendarDto();
    response.title = calendar.title;
    response.recipientName = calendar.recipientName;
    response.dedication = calendar.dedication;
    response.year = calendar.year;
    response.version = calendar.version;
    response.status = calendar.status;
    response.doors = calendar.doors.map((door) => ({ day: door.day, status: door.status, reaction: door.reaction }));
    return response;
  }

  public async getSharedDoor(token: string, day: number): Promise<MinAdventSharedDoorContentDto | null> {
    if (!Number.isInteger(day) || day < 1 || day > 24) {
      throw new BadRequestException('Day must be an integer between 1 and 24.');
    }
    if (!/^[a-f0-9]{64}$/.test(token)) {
      return null;
    }
    const entity = await this.calendarRepository.getSharedDoor(token, day);
    if (!entity) {
      return null;
    }
    const calendar = MinAdventEntityMapper.toDomain(entity);
    const door = calendar.doors[0];
    if (!door || door.status !== MinAdventDoorStatus.Opened) {
      throw new ConflictException({ code: 'DOOR_NOT_OPENED', message: 'Dieses Türchen wurde noch nicht geöffnet.' });
    }
    const response = new MinAdventSharedDoorContentDto();
    response.day = door.day;
    response.status = door.status;
    response.text = door.text;
    response.reaction = door.reaction;
    return response;
  }

  public async getSharing(user: MinFactoryUser, id: string): Promise<MinAdventSharingResponseDto> {
    return this.toSharingResponse(await this.requireOwnedCalendar(user, id));
  }

  public async list(user: MinFactoryUser): Promise<MinAdventCalendarDto[]> {
    const calendars = (await this.calendarRepository.findByOwner(user.id)).map(MinAdventEntityMapper.toDomain);
    const currentYear = this.getCurrentBerlinYear();
    calendars.sort((left, right) => {
      if (left.year === currentYear) {
        return right.year === currentYear ? 0 : -1;
      }
      if (right.year === currentYear) {
        return 1;
      }
      return right.year - left.year || right.createdAt.getTime() - left.createdAt.getTime();
    });
    return calendars.map(MinAdventDomainMapper.toDto);
  }

  public async openSharedDoor(
    token: string,
    day: number,
    input: MinAdventSharedDoorOpenDto,
  ): Promise<MinAdventSharedDoorOpenResponseDto | null> {
    if (!Number.isInteger(day) || day < 1 || day > 24) {
      throw new BadRequestException('Day must be an integer between 1 and 24.');
    }
    if (!/^[a-f0-9]{64}$/.test(token)) {
      return null;
    }
    const now = Object.fromEntries(
      new Intl.DateTimeFormat('en', { timeZone: 'Europe/Berlin', year: 'numeric', month: 'numeric', day: 'numeric' })
        .formatToParts(new Date())
        .map((part) => [part.type, Number(part.value)]),
    );
    try {
      const result = await this.calendarRepository.openSharedDoor(token, day, input.expectedVersion, {
        year: now['year'],
        month: now['month'],
        day: now['day'],
      });
      const calendar = MinAdventEntityMapper.toDomain(result.calendar);
      const door = calendar.doors.find((item) => item.day === day);
      if (!door) {
        throw new NotFoundException('Door not found.');
      }
      const response = new MinAdventSharedDoorOpenResponseDto();
      response.day = door.day;
      response.status = door.status;
      response.version = calendar.version;
      response.firstOpened = result.firstOpened;
      response.text = door.text;
      response.reaction = door.reaction;
      return response;
    } catch (error) {
      if (error instanceof NotFoundException) {
        return null;
      }
      throw error;
    }
  }

  public async updateSharedDoorReaction(
    token: string,
    day: number,
    input: MinAdventSharedDoorReactionUpdateDto,
  ): Promise<MinAdventSharedDoorReactionUpdateResponseDto | null> {
    if (!Number.isInteger(day) || day < 1 || day > 24) {
      throw new BadRequestException('Day must be an integer between 1 and 24.');
    }
    if (input.reaction !== null && !Object.values(MinAdventReaction).some((reaction) => reaction === input.reaction)) {
      throw new BadRequestException('Reaction is not supported.');
    }
    if (!/^[a-f0-9]{64}$/.test(token)) {
      return null;
    }
    try {
      const entity = await this.calendarRepository.updateSharedDoorReaction(
        token,
        day,
        input.expectedVersion,
        input.reaction,
      );
      const calendar = MinAdventEntityMapper.toDomain(entity);
      const door = calendar.doors.find((item) => item.day === day);
      if (!door) {
        throw new NotFoundException('Door not found.');
      }
      const response = new MinAdventSharedDoorReactionUpdateResponseDto();
      response.day = door.day;
      response.reaction = door.reaction;
      response.version = calendar.version;
      return response;
    } catch (error) {
      if (error instanceof NotFoundException) {
        return null;
      }
      throw error;
    }
  }

  public async rotateSharingToken(
    user: MinFactoryUser,
    id: string,
    input: MinAdventTokenRotationDto,
  ): Promise<MinAdventSharingResponseDto> {
    const current = await this.requireOwnedCalendar(user, id);
    if (current.version !== input.expectedVersion) {
      throw new ConflictException({
        code: 'VERSION_CONFLICT',
        message: 'Der Kalender wurde zwischenzeitlich geändert.',
      });
    }
    if (current.status !== MinAdventCalendarStatus.Published) {
      throw new ConflictException({ code: 'CALENDAR_NOT_PUBLISHED', message: 'Der Kalender ist nicht freigegeben.' });
    }
    const updated = MinAdventEntityMapper.toDomain(
      await this.calendarRepository.updateSharing(user.id, id, input.expectedVersion, true, this.createToken()),
    );
    return this.toSharingResponse(updated);
  }

  public async update(
    user: MinFactoryUser,
    id: string,
    input: MinAdventCalendarUpdateDto,
  ): Promise<MinAdventCalendarDto> {
    if (
      input.expectedVersion === undefined ||
      (input.title === undefined && input.recipientName === undefined && input.dedication === undefined)
    ) {
      throw new BadRequestException('At least one calendar field is required.');
    }
    const calendar = await this.requireOwnedCalendar(user, id);
    if (input.expectedVersion !== calendar.version) {
      throw new ConflictException({
        code: 'VERSION_CONFLICT',
        message: 'Der Kalender wurde zwischenzeitlich geändert.',
      });
    }
    if (input.title !== undefined && (!input.title.trim() || input.title.trim().length > 50)) {
      throw new BadRequestException('Title must contain 1 to 50 characters.');
    }
    if (input.recipientName !== undefined && (!input.recipientName.trim() || input.recipientName.trim().length > 50)) {
      throw new BadRequestException('Recipient name must contain 1 to 50 characters.');
    }
    if (input.dedication !== undefined && input.dedication !== null && [...input.dedication].length > 512) {
      throw new BadRequestException('Dedication must contain at most 512 characters.');
    }
    const updatedDomain = MinAdventDtoMapper.applyMetadataUpdate(input, calendar);
    if (
      updatedDomain.title === calendar.title &&
      updatedDomain.recipientName === calendar.recipientName &&
      updatedDomain.dedication === calendar.dedication
    ) {
      return MinAdventDomainMapper.toDto(calendar);
    }
    updatedDomain.version += 1;
    const updated = await this.calendarRepository.update(updatedDomain, input.expectedVersion);
    return MinAdventDomainMapper.toDto(MinAdventEntityMapper.toDomain(updated));
  }

  public async updateDoor(
    user: MinFactoryUser,
    id: string,
    day: number,
    input: MinAdventDoorUpdateDto,
  ): Promise<MinAdventDoorUpdateResponseDto> {
    if (!Number.isInteger(day) || day < 1 || day > 24) {
      throw new BadRequestException('Day must be an integer between 1 and 24.');
    }
    await this.requireOwnedCalendar(user, id);
    const text = this.validateDoorText(input.text);
    const updatedEntity = await this.calendarRepository.replaceDoorText(user.id, id, day, input.expectedVersion, text);
    const updatedCalendar = MinAdventEntityMapper.toDomain(updatedEntity);
    const updatedDoor = updatedCalendar.doors.find((door) => door.day === day);
    if (!updatedDoor) {
      throw new NotFoundException('Door not found.');
    }
    return MinAdventDomainMapper.toDoorUpdateResponse(updatedDoor, updatedCalendar);
  }

  public async updateDoorStatus(
    user: MinFactoryUser,
    id: string,
    day: number,
    input: MinAdventDoorStatusUpdateDto,
  ): Promise<MinAdventDoorUpdateResponseDto> {
    if (!Number.isInteger(day) || day < 1 || day > 24) {
      throw new BadRequestException('Day must be an integer between 1 and 24.');
    }
    await this.requireOwnedCalendar(user, id);
    const updatedEntity = await this.calendarRepository.closeDoor(user.id, id, day, input.expectedVersion);
    const updatedCalendar = MinAdventEntityMapper.toDomain(updatedEntity);
    const updatedDoor = updatedCalendar.doors.find((door) => door.day === day);
    if (!updatedDoor) {
      throw new NotFoundException('Door not found.');
    }
    return MinAdventDomainMapper.toDoorUpdateResponse(updatedDoor, updatedCalendar);
  }

  public async updateSharing(
    user: MinFactoryUser,
    id: string,
    input: MinAdventSharingUpdateDto,
  ): Promise<MinAdventSharingResponseDto> {
    const current = await this.requireOwnedCalendar(user, id);
    if (current.version !== input.expectedVersion) {
      throw new ConflictException({
        code: 'VERSION_CONFLICT',
        message: 'Der Kalender wurde zwischenzeitlich geändert.',
      });
    }
    if (current.status === MinAdventCalendarStatus.Archived) {
      throw new ConflictException({
        code: 'CALENDAR_ARCHIVED',
        message: 'Die Freigabe archivierter Kalender kann nicht geändert werden.',
      });
    }
    if ((current.status === MinAdventCalendarStatus.Published) === input.published) {
      return this.toSharingResponse(current);
    }

    const token = input.published ? this.createToken() : null;
    const updated = MinAdventEntityMapper.toDomain(
      await this.calendarRepository.updateSharing(user.id, id, input.expectedVersion, input.published, token),
    );
    return this.toSharingResponse(updated);
  }

  public async updateStatus(
    user: MinFactoryUser,
    id: string,
    input: MinAdventCalendarStatusUpdateDto,
  ): Promise<MinAdventCalendarDto> {
    await this.requireOwnedCalendar(user, id);
    const updated = await this.calendarRepository.updateStatus(user.id, id, input.expectedVersion, input.status);
    return MinAdventDomainMapper.toDto(MinAdventEntityMapper.toDomain(updated));
  }

  private createToken(): string {
    return randomBytes(32).toString('hex');
  }

  private getCurrentBerlinYear(): number {
    return Number(new Intl.DateTimeFormat('en', { timeZone: 'Europe/Berlin', year: 'numeric' }).format(new Date()));
  }

  private async requireOwnedCalendar(user: MinFactoryUser, id: string): Promise<MinAdventCalendar> {
    const calendar = await this.calendarRepository.findById(id);
    if (!calendar) {
      throw new NotFoundException('Calendar not found.');
    }
    const domain = MinAdventEntityMapper.toDomain(calendar);
    if (domain.ownerId !== user.id) {
      throw new ForbiddenException('You do not own this calendar.');
    }
    return domain;
  }

  private validateDoorText(text: string): string {
    if (typeof text !== 'string' || [...text].length > 512) {
      this.throwInvalidContent();
    }
    return text.trim().length === 0 ? '' : text;
  }

  private toSharingResponse(calendar: MinAdventCalendar): MinAdventSharingResponseDto {
    const response = new MinAdventSharingResponseDto();
    response.status = calendar.status;
    response.published = calendar.status !== MinAdventCalendarStatus.Draft;
    response.version = calendar.version;
    if (calendar.activeToken) {
      response.sharedUrl = `/minadvent/shared/${calendar.activeToken}`;
    }
    return response;
  }

  private throwInvalidContent(): never {
    throw new ConflictException({ code: 'INVALID_CONTENT', message: 'Der Türcheninhalt ist ungültig.' });
  }

  private validateCreate(input: MinAdventCalendarCreateDto): void {
    if (!input.title?.trim() || input.title.length > 50) {
      throw new BadRequestException('Title must contain 1 to 50 characters.');
    }
    if (!input.recipientName?.trim() || input.recipientName.length > 50) {
      throw new BadRequestException('Recipient name must contain 1 to 50 characters.');
    }
    if (!Number.isInteger(input.year) || input.year < 1 || input.year > 9999) {
      throw new BadRequestException('Year must be an integer between 1 and 9999.');
    }
  }
}
