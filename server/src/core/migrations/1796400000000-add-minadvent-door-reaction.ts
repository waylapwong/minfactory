import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddMinAdventDoorReaction1796400000000 implements MigrationInterface {
  name = 'AddMinAdventDoorReaction1796400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE minadvent_doors ADD COLUMN reaction varchar(10) NULL');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE minadvent_doors DROP COLUMN reaction');
  }
}
