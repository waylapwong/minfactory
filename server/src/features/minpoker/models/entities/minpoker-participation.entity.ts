import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { MinPokerGameEntity } from './minpoker-game.entity.js';

@Entity({ name: 'minpoker_participants' })
@Index('UQ_minpoker_participants_principal', ['principalKey'], { unique: true })
@Index('UQ_minpoker_participants_game_name', ['gameId', 'normalizedName'], { unique: true })
@Index('UQ_minpoker_participants_game_seat', ['gameId', 'seat'], { unique: true })
export class MinPokerParticipationEntity {
  @CreateDateColumn({ name: 'createdAt' })
  public createdAt!: Date;

  @ManyToOne(() => MinPokerGameEntity, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'game_id' })
  public game!: MinPokerGameEntity;

  @Column({ name: 'game_id', type: 'varchar', length: 36 })
  public gameId!: string;

  @Column({ type: 'varchar', length: 64 })
  public name!: string;

  @Column({ name: 'normalized_name', type: 'varchar', length: 64 })
  public normalizedName!: string;

  @Column({ name: 'participant_id', type: 'varchar', length: 36, unique: true })
  public participantId!: string;

  @Column({ name: 'principal_key', type: 'varchar', length: 160 })
  public principalKey!: string;

  @Column({ type: 'int', nullable: true })
  public seat!: number | null;

  @PrimaryGeneratedColumn('uuid')
  public id!: string;
}
