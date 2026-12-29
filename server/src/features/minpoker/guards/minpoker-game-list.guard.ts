import { BadRequestException, CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { FirebaseGuard } from '../../../core/authentication/guards/firebase.guard.js';
import { MinPokerGameVisibility } from '../models/enums/minpoker-game-visibility.enum.js';
import { MinFactoryUserGuard } from '../../minfactory/guards/minfactory-user.guard.js';

@Injectable()
export class MinPokerGameListGuard implements CanActivate {
  constructor(
    private readonly firebaseGuard: FirebaseGuard,
    private readonly userGuard: MinFactoryUserGuard,
  ) {}

  public async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{ query: { visibility?: string } }>();
    if (request.query.visibility === MinPokerGameVisibility.Public) {
      return true;
    }
    if (request.query.visibility !== MinPokerGameVisibility.Private) {
      throw new BadRequestException('Visibility must be public or private');
    }

    await this.firebaseGuard.canActivate(context);
    return this.userGuard.canActivate(context);
  }
}
