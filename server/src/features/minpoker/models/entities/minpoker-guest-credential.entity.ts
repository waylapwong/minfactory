import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ name: 'minpoker_guest_credentials' })
@Index('UQ_minpoker_guest_credentials_token_hash', ['tokenHash'], { unique: true })
export class MinPokerGuestCredentialEntity {
  @CreateDateColumn({ name: 'createdAt' })
  public createdAt!: Date;

  @Column({ name: 'expires_at', type: 'datetime' })
  public expiresAt!: Date;

  @PrimaryGeneratedColumn('uuid')
  public id!: string;

  @Column({ name: 'revoked_at', type: 'datetime', nullable: true })
  public revokedAt!: Date | null;

  @Column({ name: 'token_hash', type: 'char', length: 64 })
  public tokenHash!: string;
}
