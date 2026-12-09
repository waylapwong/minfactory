import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MinRpsGameController } from './controllers/minrps-game.controller.js';
import { MinRpsSingleplayerController } from './controllers/minrps-singleplayer.controller.js';
import { MinRpsGateway } from './gateways/minrps.gateway.js';
import { MinRpsController } from './minrps.controller.js';
import { MinRpsGameEntity } from './models/entities/minrps-game.entity.js';
import { MinRpsGameRepository } from './repositories/minrps-game.repository.js';
import { MinRpsMatchRepository } from './repositories/minrps-match.repository.js';
import { MinRpsPlayerIdRepository } from './repositories/minrps-player-id.repository.js';
import { MinRpsGameService } from './services/minrps-game.service.js';
import { MinRpsMultiplayerService } from './services/minrps-multiplayer.service.js';
import { MinRpsSingleplayerService } from './services/minrps-singleplayer.service.js';
import { MinRpsRoomSystem } from './systems/minrps-room.system.js';
import { MinRpsGameOperationLock } from './systems/minrps-game-operation-lock.js';
import { MinFactoryModule } from '../minfactory/minfactory.module.js';
import { SocketAuthenticationGuard } from '../../core/socket/guards/socket-authentication.guard.js';

@Module({
  imports: [TypeOrmModule.forFeature([MinRpsGameEntity]), MinFactoryModule],
  controllers: [MinRpsController, MinRpsGameController, MinRpsSingleplayerController],
  providers: [
    MinRpsGateway,
    MinRpsGameService,
    MinRpsMultiplayerService,
    MinRpsSingleplayerService,
    MinRpsRoomSystem,
    MinRpsGameOperationLock,
    MinRpsGameRepository,
    MinRpsMatchRepository,
    MinRpsPlayerIdRepository,
    SocketAuthenticationGuard,
  ],
})
export class MinRpsModule {}
