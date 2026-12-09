import { MigrationInterface, QueryRunner } from 'typeorm';

const NAME_INDEX = 'uq_minrps_games_name';

export class EnforceMinRpsGameNameIntegrity1796844000000 implements MigrationInterface {
  name = 'EnforceMinRpsGameNameIntegrity1796844000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await this.verifyExistingNames(queryRunner);

    await queryRunner.query(`
      ALTER TABLE minrps_games
        MODIFY name VARCHAR(64) NOT NULL,
        ADD CONSTRAINT ${NAME_INDEX} UNIQUE (name)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const longNames: Array<{ id: string }> = await queryRunner.query(`
      SELECT id
      FROM minrps_games
      WHERE CHAR_LENGTH(name) > 16
      LIMIT 1
    `);
    const longName = longNames[0];
    if (longName) {
      throw new Error(`Cannot restore minrps_games.name to VARCHAR(16); game ${longName.id} exceeds the old limit.`);
    }

    await queryRunner.query(`
      ALTER TABLE minrps_games
        DROP INDEX ${NAME_INDEX},
        MODIFY name VARCHAR(16) NOT NULL
    `);
  }

  private async verifyExistingNames(queryRunner: QueryRunner): Promise<void> {
    const conflicts: Array<{ name: string }> = await queryRunner.query(`
      SELECT name
      FROM minrps_games
      GROUP BY name
      HAVING COUNT(*) > 1
      LIMIT 1
    `);
    if (conflicts.length > 0) {
      throw new Error('Existing minRPS names conflict under the database default comparison; migration aborted.');
    }
  }
}
