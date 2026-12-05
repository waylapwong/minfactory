import { MigrationInterface, QueryRunner } from 'typeorm';

export class ArchiveMinAdventCalendars1796466360000 implements MigrationInterface {
  name = 'ArchiveMinAdventCalendars1796466360000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query("UPDATE minadvent_calendars SET status = 'ARCHIVED' WHERE status = 'CLOSED'");
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query("UPDATE minadvent_calendars SET status = 'CLOSED' WHERE status = 'ARCHIVED'");
  }
}
