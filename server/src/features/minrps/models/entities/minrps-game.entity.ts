import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ name: 'minrps_games' })
@Index('uq_minrps_games_name', ['name'], { unique: true })
export class MinRpsGameEntity {
  @Column({ type: 'varchar', length: 64, charset: 'utf8mb4', collation: 'utf8mb4_uca1400_as_ci' })
  public name: string;
  @CreateDateColumn()
  public createdAt: Date;
  @PrimaryGeneratedColumn('uuid')
  public id: string;
}
