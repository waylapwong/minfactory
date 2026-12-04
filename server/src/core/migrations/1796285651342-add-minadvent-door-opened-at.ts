import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddMinAdventDoorOpenedAt1796285651342 implements MigrationInterface {
  name = 'AddMinAdventDoorOpenedAt1796285651342';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE minadvent_doors ADD COLUMN opened_at datetime(3) NULL');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE minadvent_doors DROP COLUMN opened_at');
  }
}
