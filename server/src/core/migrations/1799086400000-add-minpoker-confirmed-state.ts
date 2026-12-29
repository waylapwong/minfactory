import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddMinPokerConfirmedState1799086400000 implements MigrationInterface {
  name = 'AddMinPokerConfirmedState1799086400000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE minpoker_games
        ADD COLUMN confirmed_state longtext NULL,
        ADD COLUMN confirmed_state_version int NOT NULL DEFAULT 0
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE minpoker_games
        DROP COLUMN confirmed_state,
        DROP COLUMN confirmed_state_version
    `);
  }
}
