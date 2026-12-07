import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserRolePolicy } from '../../core/authorization/policies/user-role.policy.js';
import { MinFactoryUserGuard } from '../minfactory/guards/minfactory-user.guard.js';
import { MinFactoryModule } from '../minfactory/minfactory.module.js';
import { MinAdventCalendarController } from './controllers/minadvent-calendar.controller.js';
import { MinAdventSharedController } from './controllers/minadvent-shared.controller.js';
import { MinAdventSharedThrottlerGuard } from './guards/minadvent-shared-throttler.guard.js';
import { MinAdventCalendarEntity } from './models/entities/minadvent-calendar.entity.js';
import { MinAdventDoorEntity } from './models/entities/minadvent-door.entity.js';
import { MinAdventCalendarRepository } from './repositories/minadvent-calendar.repository.js';
import { MinAdventCalendarService } from './services/minadvent-calendar.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([MinAdventCalendarEntity, MinAdventDoorEntity]),
    MinFactoryModule,
    ThrottlerModule.forRoot({ throttlers: [{ ttl: 60_000, limit: 60 }] }),
  ],
  controllers: [MinAdventCalendarController, MinAdventSharedController],
  providers: [
    MinAdventCalendarRepository,
    MinAdventCalendarService,
    MinAdventSharedThrottlerGuard,
    MinFactoryUserGuard,
    UserRolePolicy,
  ],
})
export class MinAdventModule {}
