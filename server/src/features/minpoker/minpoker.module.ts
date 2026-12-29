import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MinPokerGameController } from './controllers/minpoker-game.controller.js';
import { MinPokerGateway } from './gateways/minpoker.gateway.js';
import { MinPokerController } from './minpoker.controller.js';
import { MinPokerGameEntity } from './models/entities/minpoker-game.entity.js';
import { MinPokerDeckRepository } from './repositories/minpoker-deck.repository.js';
import { MinPokerGameRepository } from './repositories/minpoker-game.repository.js';
import { MinPokerMatchRepository } from './repositories/minpoker-match.repository.js';
import { MinPokerPlayerIdRepository } from './repositories/minpoker-player-id.repository.js';
import { MinPokerGameService } from './services/minpoker-game.service.js';
import { MinPokerTournamentService } from './services/minpoker-tournament.service.js';
import { MinPokerRoomSystem } from './systems/minpoker-room.system.js';
import { MinFactoryModule } from '../minfactory/minfactory.module.js';
import { MinPokerGamePolicy } from './policies/minpoker-game.policy.js';
import { SocketAuthenticationGuard } from '../../core/socket/guards/socket-authentication.guard.js';
import { MinPokerGameListGuard } from './guards/minpoker-game-list.guard.js';

@Module({
  imports: [TypeOrmModule.forFeature([MinPokerGameEntity]), MinFactoryModule],
  controllers: [MinPokerController, MinPokerGameController],
  providers: [
    MinPokerDeckRepository,
    MinPokerGameService,
    MinPokerGamePolicy,
    MinPokerGameListGuard,
    MinPokerGameRepository,
    MinPokerMatchRepository,
    MinPokerPlayerIdRepository,
    MinPokerRoomSystem,
    MinPokerTournamentService,
    MinPokerGateway,
    SocketAuthenticationGuard,
  ],
})
export class MinPokerModule {}
