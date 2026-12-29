import { MinPokerBanEntity } from '../models/entities/minpoker-ban.entity.js';
import { MinPokerParticipationEntity } from '../models/entities/minpoker-participation.entity.js';

export const MINPOKER_PARTICIPATION_REPOSITORY_MOCK = {
  add: vi.fn().mockImplementation((gameId: string, principalKey: string, name: string, normalizedName: string) =>
    Promise.resolve(
      Object.assign(new MinPokerParticipationEntity(), {
        gameId,
        name,
        normalizedName,
        participantId: 'participant-1',
        principalKey,
        seat: null,
      }),
    ),
  ),
  ban: vi.fn().mockResolvedValue(Object.assign(new MinPokerBanEntity(), { participantId: 'participant-1' })),
  delete: vi.fn().mockResolvedValue(null),
  deleteByPrincipalKey: vi.fn().mockResolvedValue([]),
  findAllBansByGameId: vi.fn().mockResolvedValue([]),
  findAllByGameId: vi.fn().mockResolvedValue([]),
  findByPrincipalKey: vi.fn().mockResolvedValue(null),
  seat: vi.fn().mockImplementation((gameId: string, participantId: string, seat: number) =>
    Promise.resolve(
      Object.assign(new MinPokerParticipationEntity(), {
        gameId,
        name: 'Participant',
        participantId,
        principalKey: 'account:user-1',
        seat,
      }),
    ),
  ),
  unban: vi.fn().mockResolvedValue(undefined),
};
