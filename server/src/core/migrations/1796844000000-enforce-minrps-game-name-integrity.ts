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
    const games: Array<{ id: string; name: string }> = await queryRunner.query('SELECT id, name FROM minrps_games');
    const longName: { id: string; name: string } | undefined = games.find((game) => game.name.length > 16);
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
    const columnDefaults: Array<{ columnCollation: string | null; tableCollation: string | null }> =
      await queryRunner.query(`
        SELECT
          C.COLLATION_NAME AS columnCollation,
          T.TABLE_COLLATION AS tableCollation
        FROM INFORMATION_SCHEMA.COLUMNS C
        JOIN INFORMATION_SCHEMA.TABLES T
          ON T.TABLE_SCHEMA = C.TABLE_SCHEMA
          AND T.TABLE_NAME = C.TABLE_NAME
        WHERE C.TABLE_SCHEMA = DATABASE()
          AND C.TABLE_NAME = 'minrps_games'
          AND C.COLUMN_NAME = 'name'
          AND T.TABLE_TYPE = 'BASE TABLE'
      `);
    const nameColumnDefaults = columnDefaults[0];
    if (!nameColumnDefaults?.columnCollation || !nameColumnDefaults.tableCollation) {
      throw new Error('Could not determine minrps_games name defaults; migration aborted.');
    }

    if (nameColumnDefaults.columnCollation !== nameColumnDefaults.tableCollation) {
      throw new Error('The minrps_games name column does not use the table default comparison; migration aborted.');
    }

    const conflicts: Array<{ name: string }> = await queryRunner.query(`
      SELECT name
      FROM minrps_games
      GROUP BY name
      HAVING COUNT(*) > 1
      LIMIT 1
    `);
    if (conflicts.length > 0) {
      throw new Error(
        'Existing minRPS names conflict under the table default comparison; migration aborted without changing data.',
      );
    }
  }
}
