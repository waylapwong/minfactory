import { MinFactoryUser } from '../models/domains/minfactory-user.js';
import { MinFactoryUserEntity } from '../models/entities/minfactory-user.entity.js';

export class MinFactoryUserEntityMapper {
  public static entityToDomain(entity: MinFactoryUserEntity): MinFactoryUser {
    const domain: MinFactoryUser = new MinFactoryUser();

    domain.id = entity.id;
    domain.firebaseUid = entity.firebaseUid;
    domain.email = entity.email;
    domain.role = entity.role;
    domain.createdAt = entity.createdAt;

    return domain;
  }
}
