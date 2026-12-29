import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { IsNull, MoreThan, Repository } from 'typeorm';
import { MinPokerGuestCredentialEntity } from '../models/entities/minpoker-guest-credential.entity.js';

export const MINPOKER_GUEST_COOKIE_NAME = 'minpoker_guest';

@Injectable()
export class MinPokerGuestCredentialRepository {
  private static readonly CREDENTIAL_TTL_MS: number = 30 * 24 * 60 * 60 * 1000;

  constructor(
    @InjectRepository(MinPokerGuestCredentialEntity)
    private readonly repository: Repository<MinPokerGuestCredentialEntity>,
  ) {}

  public async create(): Promise<{ credentialId: string; token: string }> {
    const token: string = randomBytes(32).toString('base64url');
    const credentialId: string = randomUUID();
    const entity: MinPokerGuestCredentialEntity = this.repository.create({
      id: credentialId,
      expiresAt: new Date(Date.now() + MinPokerGuestCredentialRepository.CREDENTIAL_TTL_MS),
      revokedAt: null,
      tokenHash: this.hash(token),
    });
    await this.repository.save(entity);
    return { credentialId, token };
  }

  public async findActive(token: string): Promise<MinPokerGuestCredentialEntity | null> {
    if (!token) {
      return null;
    }

    return await this.repository.findOne({
      where: {
        expiresAt: MoreThan(new Date()),
        revokedAt: IsNull(),
        tokenHash: this.hash(token),
      },
    });
  }

  public static readCookieToken(cookieHeader: string | undefined): string | null {
    const cookie: string | undefined = cookieHeader
      ?.split(';')
      .map((part: string) => part.trim())
      .find((part: string) => part.startsWith(`${MINPOKER_GUEST_COOKIE_NAME}=`));
    if (!cookie) {
      return null;
    }

    return cookie.slice(MINPOKER_GUEST_COOKIE_NAME.length + 1) || null;
  }

  public async revoke(credentialId: string): Promise<void> {
    await this.repository.update({ id: credentialId, revokedAt: IsNull() }, { revokedAt: new Date() });
  }

  private hash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
