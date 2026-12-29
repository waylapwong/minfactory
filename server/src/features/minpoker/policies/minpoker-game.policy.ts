import { Policy } from '@nestjs/authorization';
import { MinFactoryUser } from '../../minfactory/models/domains/minfactory-user.js';

@Policy()
export class MinPokerGamePolicy {
  public delete(user: MinFactoryUser | null, creatorId: string): boolean {
    return user !== null && user.id === creatorId;
  }
}
