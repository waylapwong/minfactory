import { Global, Module } from '@nestjs/common';
import { FirebaseGuard } from './guards/firebase.guard.js';
import { AuthenticationService } from './services/authentication.service.js';

@Global()
@Module({
  providers: [AuthenticationService, FirebaseGuard],
  exports: [AuthenticationService, FirebaseGuard],
})
export class AuthenticationModule {}
