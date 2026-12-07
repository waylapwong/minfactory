import { FirebaseIdentityDto } from '../../../core/authentication/models/firebase-identity.dto.js';
import { MinFactoryUser } from '../models/domains/minfactory-user.js';
import { MinFactoryUserIdentityMapper } from './minfactory-user-identity.mapper.js';

describe('MinFactoryUserIdentityMapper', () => {
  it('maps Firebase identity claims to a domain user', () => {
    const identity: FirebaseIdentityDto = {
      email: 'user@example.com',
      uid: 'firebase-uid-123',
    };

    const domain: MinFactoryUser = MinFactoryUserIdentityMapper.identityToDomain(identity);

    expect(domain.firebaseUid).toBe(identity.uid);
    expect(domain.email).toBe(identity.email);
    expect(domain.role).toBe('user');
  });

  it('returns a new domain instance for each identity', () => {
    const identity: FirebaseIdentityDto = {
      email: 'user@example.com',
      uid: 'firebase-uid-123',
    };

    const domainA: MinFactoryUser = MinFactoryUserIdentityMapper.identityToDomain(identity);
    const domainB: MinFactoryUser = MinFactoryUserIdentityMapper.identityToDomain(identity);

    expect(domainA).toBeInstanceOf(MinFactoryUser);
    expect(domainA).not.toBe(domainB);
  });
});
