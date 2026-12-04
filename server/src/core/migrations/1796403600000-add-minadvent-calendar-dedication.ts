import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddMinAdventCalendarDedication1796403600000 implements MigrationInterface {
  name = 'AddMinAdventCalendarDedication1796403600000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE minadvent_calendars ADD COLUMN dedication text NULL');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE minadvent_calendars DROP COLUMN dedication');
  }
}
