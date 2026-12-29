import { MigrationInterface, QueryRunner } from 'typeorm';

export class ResetMinPokerGamesForPublicLobby1798547625482 implements MigrationInterface {
  name = 'ResetMinPokerGamesForPublicLobby1798547625482';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DELETE FROM minpoker_games');
    await queryRunner.query(`
      ALTER TABLE minpoker_games
        DROP FOREIGN KEY FK_minpoker_games_creator,
        MODIFY name varchar(64) NOT NULL,
        DROP COLUMN visibility,
        ADD status enum('waiting', 'active', 'paused') NOT NULL DEFAULT 'waiting',
        ADD CONSTRAINT FK_minpoker_games_creator_public_lobby FOREIGN KEY (creator_id)
          REFERENCES minfactory_users(id) ON DELETE CASCADE
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE minpoker_games
        DROP FOREIGN KEY FK_minpoker_games_creator_public_lobby,
        DROP COLUMN status,
        ADD visibility enum('private', 'public') NOT NULL DEFAULT 'private',
        MODIFY name varchar(32) NOT NULL,
        ADD CONSTRAINT FK_minpoker_games_creator FOREIGN KEY (creator_id)
          REFERENCES minfactory_users(id)
    `);
  }
}
