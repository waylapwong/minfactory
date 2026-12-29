import { UserRole } from '../../../core/authorization/enums/user-role.enum.js';
import { MinFactoryUser } from '../../minfactory/models/domains/minfactory-user.js';
import { MinPokerGamePolicy } from './minpoker-game.policy.js';

describe('MinPokerGamePolicy', () => {
  const policy = new MinPokerGamePolicy();

  it('allows the game creator to delete their game', () => {
    const creator = Object.assign(new MinFactoryUser(), { id: 'creator-1', role: UserRole.User });

    expect(policy.delete(creator, 'creator-1')).toBe(true);
  });

  it('denies an Admin who does not own the game', () => {
    const admin = Object.assign(new MinFactoryUser(), { id: 'admin-1', role: UserRole.Admin });

    expect(policy.delete(admin, 'creator-1')).toBe(false);
  });

  it('denies a non-owner User from deleting the game', () => {
    const user = Object.assign(new MinFactoryUser(), { id: 'user-1', role: UserRole.User });

    expect(policy.delete(user, 'creator-1')).toBe(false);
  });

  it('denies unauthenticated users', () => {
    expect(policy.delete(null, 'creator-1')).toBe(false);
  });
});
