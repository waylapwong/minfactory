import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateMinRpsGames1760801000000 implements MigrationInterface {
  name = 'CreateMinRpsGames1760801000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE minrps_games (
        id varchar(36) NOT NULL,
        name varchar(16) NOT NULL,
        createdAt datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id)
      ) ENGINE=InnoDB
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE minrps_games');
  }
}
