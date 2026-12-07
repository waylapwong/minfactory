import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, type Relation } from 'typeorm';
import { MinAdventCalendarEntity } from './minadvent-calendar.entity.js';
import { MinAdventDoorStatus } from '../enums/minadvent-door-status.enum.js';
import { MinAdventReaction } from '../enums/minadvent-reaction.enum.js';

@Entity({ name: 'minadvent_doors' })
export class MinAdventDoorEntity {
  @Column({ name: 'calendar_id', type: 'varchar', length: 36 })
  public calendarId!: string;
  @Column({ type: 'int' })
  public day!: number;
  @Column({ type: 'varchar', length: 10, default: MinAdventDoorStatus.Empty })
  public status!: MinAdventDoorStatus;
  @Column({ type: 'longtext' })
  public text!: string;
  @Column({ name: 'opened_at', type: 'datetime', precision: 3, nullable: true })
  public openedAt!: Date | null;
  @Column({ type: 'varchar', length: 10, nullable: true })
  public reaction!: MinAdventReaction | null;
  @ManyToOne(() => MinAdventCalendarEntity, (calendar) => calendar.doors, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'calendar_id' })
  public calendar!: Relation<MinAdventCalendarEntity>;
  @PrimaryGeneratedColumn('uuid')
  public id!: string;
}
