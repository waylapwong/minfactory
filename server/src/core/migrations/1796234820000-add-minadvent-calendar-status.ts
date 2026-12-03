import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddMinAdventCalendarStatus1796234820000 implements MigrationInterface {
  name = 'AddMinAdventCalendarStatus1796234820000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query("ALTER TABLE minadvent_calendars ADD COLUMN status varchar(10) NOT NULL DEFAULT 'DRAFT'");
    await queryRunner.query(`
      UPDATE minadvent_calendars
      SET status = CASE WHEN is_published = 1 THEN 'PUBLISHED' ELSE 'DRAFT' END
    `);
    await queryRunner.query('ALTER TABLE minadvent_calendars DROP COLUMN is_published');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE minadvent_calendars ADD COLUMN is_published tinyint NOT NULL DEFAULT 0');
    await queryRunner.query(`
      UPDATE minadvent_calendars
      SET is_published = CASE WHEN status IN ('PUBLISHED', 'CLOSED') THEN 1 ELSE 0 END
    `);
    await queryRunner.query('ALTER TABLE minadvent_calendars DROP COLUMN status');
  }
}
