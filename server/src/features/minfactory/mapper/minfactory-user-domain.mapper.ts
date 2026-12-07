import { MinFactoryUser } from '../models/domains/minfactory-user.js';
import { MinFactoryUserDto } from '../models/dtos/minfactory-user.dto.js';
import { MinFactoryUserEntity } from '../models/entities/minfactory-user.entity.js';

export class MinFactoryUserDomainMapper {
  public static domainToDto(domain: MinFactoryUser): MinFactoryUserDto {
    const dto: MinFactoryUserDto = new MinFactoryUserDto();

    dto.id = domain.id;
    dto.email = domain.email;
    dto.role = domain.role;
    dto.createdAt = domain.createdAt;

    return dto;
  }

  public static domainToEntity(domain: MinFactoryUser): MinFactoryUserEntity {
    const entity: MinFactoryUserEntity = new MinFactoryUserEntity();

    if (domain.createdAt.getTime() !== 0) {
      entity.createdAt = domain.createdAt;
    }
    entity.firebaseUid = domain.firebaseUid;
    entity.email = domain.email;
    entity.role = domain.role;

    return entity;
  }
}
