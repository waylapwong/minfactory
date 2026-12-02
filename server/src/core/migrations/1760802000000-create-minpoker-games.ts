import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateMinPokerGames1760802000000 implements MigrationInterface {
  name = 'CreateMinPokerGames1760802000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE minpoker_games (
        id varchar(36) NOT NULL,
        bigBlind int NOT NULL DEFAULT 2,
        name varchar(32) NOT NULL,
        smallBlind int NOT NULL DEFAULT 1,
        tableSize int NOT NULL DEFAULT 6,
        visibility enum('private', 'public') NOT NULL DEFAULT 'private',
        createdAt datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
        creator_id varchar(36) NOT NULL,
        PRIMARY KEY (id),
        KEY IDX_minpoker_games_creator_id (creator_id),
        CONSTRAINT FK_minpoker_games_creator FOREIGN KEY (creator_id)
          REFERENCES minfactory_users(id)
      ) ENGINE=InnoDB
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE minpoker_games');
  }
}
