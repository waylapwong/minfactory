import { DataSource, EntityManager, Repository } from 'typeorm';
import { MinPokerBanEntity } from '../models/entities/minpoker-ban.entity.js';
import { MinPokerGameEntity } from '../models/entities/minpoker-game.entity.js';
import { MinPokerParticipationEntity } from '../models/entities/minpoker-participation.entity.js';
import { MinPokerGameStatus } from '../models/enums/minpoker-game-status.enum.js';

export class MinPokerParticipationTransactionMock {
  public readonly game: MinPokerGameEntity = Object.assign(new MinPokerGameEntity(), {
    id: 'game-1',
    status: MinPokerGameStatus.Waiting,
    tableSize: 6,
  });
  public readonly gameRepository = {
    findOne: vi.fn().mockImplementation(() => Promise.resolve(this.game)),
  };
  public readonly participationRepository = {
    create: vi.fn((init: Partial<MinPokerParticipationEntity>) =>
      Object.assign(new MinPokerParticipationEntity(), init),
    ),
    findOne: vi.fn().mockResolvedValue(null),
    remove: vi.fn((participation: MinPokerParticipationEntity) => Promise.resolve(participation)),
    save: vi.fn((participation: MinPokerParticipationEntity) => Promise.resolve(participation)),
  };
  public readonly banRepository = {
    create: vi.fn((init: Partial<MinPokerBanEntity>) => Object.assign(new MinPokerBanEntity(), init)),
    delete: vi.fn().mockResolvedValue({ affected: 1 }),
    findOne: vi.fn().mockResolvedValue(null),
    save: vi.fn((ban: MinPokerBanEntity) => Promise.resolve(ban)),
  };
  public readonly manager = {
    getRepository: vi.fn(
      (entity: typeof MinPokerGameEntity | typeof MinPokerParticipationEntity | typeof MinPokerBanEntity) => {
        if (entity === MinPokerGameEntity) {
          return this.gameRepository;
        }
        if (entity === MinPokerParticipationEntity) {
          return this.participationRepository;
        }
        return this.banRepository;
      },
    ),
  };
  public readonly dataSource: DataSource = {
    transaction: vi.fn((action: (manager: EntityManager) => Promise<unknown>) =>
      action(this.manager as unknown as EntityManager),
    ),
  } as unknown as DataSource;
  public readonly participationTypeOrmRepository: Repository<MinPokerParticipationEntity> = this
    .participationRepository as unknown as Repository<MinPokerParticipationEntity>;
  public readonly banTypeOrmRepository: Repository<MinPokerBanEntity> = this
    .banRepository as unknown as Repository<MinPokerBanEntity>;
}
