import { MigrationInterface, QueryRunner } from 'typeorm';

export class UseMinRpsGameNameDefaults1796847750125 implements MigrationInterface {
  name = 'UseMinRpsGameNameDefaults1796847750125';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE minrps_games
        MODIFY name VARCHAR(64) NOT NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE minrps_games
        MODIFY name VARCHAR(64) NOT NULL
    `);
  }
}
