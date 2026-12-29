import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MinPokerGameController } from './controllers/minpoker-game.controller.js';
import { MinPokerGuestSessionController } from './controllers/minpoker-guest-session.controller.js';
import { MinPokerGateway } from './gateways/minpoker.gateway.js';
import { MinPokerSocketAuthenticationGuard } from './gateways/minpoker-socket-authentication.guard.js';
import { MinPokerController } from './minpoker.controller.js';
import { MinPokerGameEntity } from './models/entities/minpoker-game.entity.js';
import { MinPokerBanEntity } from './models/entities/minpoker-ban.entity.js';
import { MinPokerGuestCredentialEntity } from './models/entities/minpoker-guest-credential.entity.js';
import { MinPokerParticipationEntity } from './models/entities/minpoker-participation.entity.js';
import { MinPokerDeckRepository } from './repositories/minpoker-deck.repository.js';
import { MinPokerGameRepository } from './repositories/minpoker-game.repository.js';
import { MinPokerMatchRepository } from './repositories/minpoker-match.repository.js';
import { MinPokerGuestCredentialRepository } from './repositories/minpoker-guest-credential.repository.js';
import { MinPokerParticipationRepository } from './repositories/minpoker-participation.repository.js';
import { MinPokerGameService } from './services/minpoker-game.service.js';
import { MinPokerTournamentService } from './services/minpoker-tournament.service.js';
import { MinPokerSocketAuthenticationService } from './services/minpoker-socket-authentication.service.js';
import { MinPokerRoomSystem } from './systems/minpoker-room.system.js';
import { MinPokerGameOperationLock } from './systems/minpoker-game-operation-lock.js';
import { MinFactoryModule } from '../minfactory/minfactory.module.js';
import { MinPokerGamePolicy } from './policies/minpoker-game.policy.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      MinPokerGameEntity,
      MinPokerParticipationEntity,
      MinPokerBanEntity,
      MinPokerGuestCredentialEntity,
    ]),
    MinFactoryModule,
  ],
  controllers: [MinPokerController, MinPokerGameController, MinPokerGuestSessionController],
  providers: [
    MinPokerDeckRepository,
    MinPokerGameService,
    MinPokerGamePolicy,
    MinPokerGameRepository,
    MinPokerMatchRepository,
    MinPokerGuestCredentialRepository,
    MinPokerParticipationRepository,
    MinPokerSocketAuthenticationService,
    MinPokerRoomSystem,
    MinPokerGameOperationLock,
    MinPokerTournamentService,
    MinPokerGateway,
    MinPokerSocketAuthenticationGuard,
  ],
})
export class MinPokerModule {}
