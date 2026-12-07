import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  type Relation,
} from 'typeorm';
import { MinAdventCalendarStatus } from '../enums/minadvent-calendar-status.enum.js';
import { MinAdventDoorEntity } from './minadvent-door.entity.js';

@Entity({ name: 'minadvent_calendars' })
export class MinAdventCalendarEntity {
  @Column({ name: 'active_token', type: 'varchar', length: 64, nullable: true, unique: true })
  public activeToken!: string | null;
  @Column({ type: 'text', nullable: true })
  public dedication!: string | null;
  @Column({ name: 'owner_id', type: 'varchar', length: 36 })
  public ownerId!: string;
  @Column({ name: 'recipient_name', type: 'varchar', length: 50 })
  public recipientName!: string;
  @Column({ type: 'varchar', length: 50 })
  public title!: string;
  @Column({ type: 'varchar', length: 10, default: MinAdventCalendarStatus.Draft })
  public status!: MinAdventCalendarStatus;
  @Column({ type: 'int', default: 1 })
  public version!: number;
  @Column({ type: 'int' })
  public year!: number;
  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  public createdAt!: Date;
  @OneToMany(() => MinAdventDoorEntity, (door) => door.calendar)
  public doors!: Relation<MinAdventDoorEntity[]>;
  @PrimaryGeneratedColumn('uuid')
  public id!: string;
  @UpdateDateColumn({ name: 'updated_at', type: 'datetime' })
  public updatedAt!: Date;
}
