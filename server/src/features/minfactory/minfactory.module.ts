import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MinFactoryUserController } from './controllers/minfactory-user.controller.js';
import { MinFactoryUserGuard } from './guards/minfactory-user.guard.js';
import { MinFactoryController } from './minfactory.controller.js';
import { MinFactoryUserEntity } from './models/entities/minfactory-user.entity.js';
import { UserRolePolicy } from '../../core/authorization/policies/user-role.policy.js';
import { MinFactoryUserRepository } from './repositories/minfactory-user.repository.js';
import { MinFactoryUserService } from './services/minfactory-user.service.js';
import { MinFactorySocketAuthenticationService } from './services/minfactory-socket-authentication.service.js';
import { MinFactoryAccountDeletionService } from './services/minfactory-account-deletion.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([MinFactoryUserEntity])],
  controllers: [MinFactoryController, MinFactoryUserController],
  providers: [
    MinFactorySocketAuthenticationService,
    MinFactoryAccountDeletionService,
    MinFactoryUserService,
    MinFactoryUserRepository,
    MinFactoryUserGuard,
    UserRolePolicy,
  ],
  exports: [MinFactoryAccountDeletionService, MinFactorySocketAuthenticationService, MinFactoryUserService],
})
export class MinFactoryModule {}
