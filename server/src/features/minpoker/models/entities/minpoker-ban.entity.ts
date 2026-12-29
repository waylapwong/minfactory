import { CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Column } from 'typeorm';
import { MinPokerGameEntity } from './minpoker-game.entity.js';

@Entity({ name: 'minpoker_bans' })
@Index('UQ_minpoker_bans_game_principal', ['gameId', 'principalKey'], { unique: true })
export class MinPokerBanEntity {
  @CreateDateColumn({ name: 'createdAt' })
  public createdAt!: Date;

  @ManyToOne(() => MinPokerGameEntity, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'game_id' })
  public game!: MinPokerGameEntity;

  @Column({ name: 'game_id', type: 'varchar', length: 36 })
  public gameId!: string;

  @PrimaryGeneratedColumn('uuid')
  public id!: string;

  @Column({ type: 'varchar', length: 64 })
  public name!: string;

  @Column({ name: 'participant_id', type: 'varchar', length: 36, unique: true })
  public participantId!: string;

  @Column({ name: 'principal_key', type: 'varchar', length: 160 })
  public principalKey!: string;
}
