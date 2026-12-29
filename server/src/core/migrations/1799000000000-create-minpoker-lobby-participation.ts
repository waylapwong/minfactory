import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateMinPokerLobbyParticipation1799000000000 implements MigrationInterface {
  name = 'CreateMinPokerLobbyParticipation1799000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE minpoker_guest_credentials (
        id varchar(36) NOT NULL,
        token_hash char(64) NOT NULL,
        expires_at datetime NOT NULL,
        revoked_at datetime NULL,
        createdAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        PRIMARY KEY (id),
        UNIQUE KEY UQ_minpoker_guest_credentials_token_hash (token_hash)
      ) ENGINE=InnoDB
    `);
    await queryRunner.query(`
      CREATE TABLE minpoker_participants (
        id varchar(36) NOT NULL,
        game_id varchar(36) NOT NULL,
        participant_id varchar(36) NOT NULL,
        principal_key varchar(160) NOT NULL,
        name varchar(64) NOT NULL,
        normalized_name varchar(64) NOT NULL,
        seat int NULL,
        createdAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        PRIMARY KEY (id),
        UNIQUE KEY UQ_minpoker_participants_principal (principal_key),
        UNIQUE KEY UQ_minpoker_participants_participant (participant_id),
        UNIQUE KEY UQ_minpoker_participants_game_name (game_id, normalized_name),
        UNIQUE KEY UQ_minpoker_participants_game_seat (game_id, seat),
        CONSTRAINT FK_minpoker_participants_game FOREIGN KEY (game_id)
          REFERENCES minpoker_games(id) ON DELETE CASCADE
      ) ENGINE=InnoDB
    `);
    await queryRunner.query(`
      CREATE TABLE minpoker_bans (
        id varchar(36) NOT NULL,
        game_id varchar(36) NOT NULL,
        participant_id varchar(36) NOT NULL,
        principal_key varchar(160) NOT NULL,
        name varchar(64) NOT NULL,
        createdAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        PRIMARY KEY (id),
        UNIQUE KEY UQ_minpoker_bans_game_principal (game_id, principal_key),
        UNIQUE KEY UQ_minpoker_bans_participant (participant_id),
        CONSTRAINT FK_minpoker_bans_game FOREIGN KEY (game_id)
          REFERENCES minpoker_games(id) ON DELETE CASCADE
      ) ENGINE=InnoDB
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE minpoker_bans');
    await queryRunner.query('DROP TABLE minpoker_participants');
    await queryRunner.query('DROP TABLE minpoker_guest_credentials');
  }
}
