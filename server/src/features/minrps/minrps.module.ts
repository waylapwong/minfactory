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

@Module({
  imports: [TypeOrmModule.forFeature([MinRpsGameEntity])],
  controllers: [MinRpsController, MinRpsGameController, MinRpsSingleplayerController],
  providers: [
    MinRpsGateway,
    MinRpsGameService,
    MinRpsMultiplayerService,
    MinRpsSingleplayerService,
    MinRpsRoomSystem,
    MinRpsGameRepository,
    MinRpsMatchRepository,
    MinRpsPlayerIdRepository,
  ],
})
export class MinRpsModule {}
