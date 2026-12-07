import { DataSource, EntityManager, Repository } from 'typeorm';
import { MinAdventCalendarEntity } from '../models/entities/minadvent-calendar.entity.js';
import { MinAdventDoorEntity } from '../models/entities/minadvent-door.entity.js';

export class MinAdventCalendarTransactionMock {
  public readonly calendar = Object.assign(new MinAdventCalendarEntity(), {
    id: 'calendar-1',
    ownerId: 'owner-1',
    year: 2026,
    title: 'December',
    recipientName: 'Alex',
    version: 1,
  });
  public readonly calendarQueryBuilder = {
    setLock: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    getOne: vi.fn().mockImplementation(() => Promise.resolve(this.calendar)),
  };
  public readonly doors: MinAdventDoorEntity[] = [];
  public readonly calendarRepository = {
    create: vi.fn((value: Partial<MinAdventCalendarEntity>) => value),
    save: vi.fn().mockResolvedValue(this.calendar),
    update: vi.fn().mockResolvedValue({ affected: 1 }),
    delete: vi.fn().mockResolvedValue({ affected: 1 }),
    findOne: vi.fn().mockResolvedValue({ ...this.calendar, doors: [] }),
    createQueryBuilder: vi.fn(() => this.calendarQueryBuilder),
  };
  public readonly calendarTypeOrmRepository = this.calendarRepository as unknown as Repository<MinAdventCalendarEntity>;
  public readonly doorQueryBuilder = {
    setLock: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    getMany: vi.fn().mockImplementation(() => Promise.resolve(this.doors)),
    getOne: vi.fn().mockImplementation(() => Promise.resolve(this.doors[0] ?? null)),
  };
  public readonly doorRepository = {
    create: vi.fn((value: Partial<MinAdventDoorEntity>) => value),
    find: vi.fn().mockImplementation(() => Promise.resolve(this.doors)),
    findOne: vi
      .fn()
      .mockImplementation(({ where }: { where: { calendarId: string; day: number } }) =>
        Promise.resolve(
          this.doors.find((door) => door.calendarId === where.calendarId && door.day === where.day) ?? null,
        ),
      ),
    save: vi.fn().mockResolvedValue([]),
    update: vi.fn().mockResolvedValue({ affected: 1 }),
    createQueryBuilder: vi.fn(() => this.doorQueryBuilder),
  };
  public readonly manager = {
    getRepository: vi.fn((entity: typeof MinAdventCalendarEntity | typeof MinAdventDoorEntity) => {
      if (entity === MinAdventCalendarEntity) {
        return this.calendarRepository;
      }
      return this.doorRepository;
    }),
  };
  public readonly dataSource = {
    transaction: vi.fn((action: (manager: EntityManager) => Promise<MinAdventCalendarEntity | null>) =>
      action(this.manager as unknown as EntityManager),
    ),
  } as unknown as DataSource;
}
