import { MigrationInterface, QueryRunner } from 'typeorm';
import { normalizeNameForComparison, trimName } from '../../shared/utils/name-utils.js';

const NAME_COLLATION = 'utf8mb4_uca1400_as_ci';
const NAME_INDEX = 'uq_minrps_games_name';
const COMPARISON_PROBES: Array<[string, string]> = [
  [' Éloïse ', 'e\u0301loi\u0308se'],
  ['Name', 'name'],
  ['e', 'é'],
  ['ΟΣ', 'ος'],
  ['Straße', 'Strasse'],
  ['Ada  Lovelace', 'Ada Lovelace'],
];

export class EnforceMinRpsGameNameIntegrity1796844000000 implements MigrationInterface {
  name = 'EnforceMinRpsGameNameIntegrity1796844000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const supportedCollations: Array<{ COLLATION_NAME: string }> = await queryRunner.query(
      'SELECT COLLATION_NAME FROM information_schema.COLLATIONS WHERE COLLATION_NAME = ?',
      [NAME_COLLATION],
    );
    if (supportedCollations.length === 0) {
      throw new Error(
        `MariaDB collation ${NAME_COLLATION} is unavailable; verify the database version and comparison semantics before migrating.`,
      );
    }

    await this.verifyComparisonSemantics(queryRunner);
    await this.verifyExistingNames(queryRunner);

    await queryRunner.query(`
      ALTER TABLE minrps_games
        MODIFY name VARCHAR(64) CHARACTER SET utf8mb4 COLLATE ${NAME_COLLATION} NOT NULL,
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
        MODIFY name VARCHAR(16) CHARACTER SET utf8mb4 COLLATE ${NAME_COLLATION} NOT NULL
    `);
  }

  private async verifyComparisonSemantics(queryRunner: QueryRunner): Promise<void> {
    for (const [left, right] of COMPARISON_PROBES) {
      const expected: boolean = normalizeNameForComparison(left) === normalizeNameForComparison(right);
      const results: Array<{ matches: number }> = await queryRunner.query(
        `
          SELECT
            (
              TRIM(CONVERT(? USING utf8mb4)) COLLATE ${NAME_COLLATION}
              =
              TRIM(CONVERT(? USING utf8mb4)) COLLATE ${NAME_COLLATION}
            ) AS matches
        `,
        [left, right],
      );

      if (Number(results[0]?.matches) !== Number(expected)) {
        throw new Error(
          `MariaDB collation ${NAME_COLLATION} does not match minFactory name comparison semantics; migration aborted.`,
        );
      }
    }
  }

  private async verifyExistingNames(queryRunner: QueryRunner): Promise<void> {
    const games: Array<{ id: string; name: string }> = await queryRunner.query('SELECT id, name FROM minrps_games');
    const namesByComparisonKey: Map<string, string> = new Map();
    for (const game of games) {
      if (trimName(game.name) !== game.name) {
        throw new Error(
          `Game ${game.id} has surrounding whitespace that cannot be changed automatically; migration aborted.`,
        );
      }

      const comparisonKey: string = normalizeNameForComparison(game.name);
      const conflictingId: string | undefined = namesByComparisonKey.get(comparisonKey);
      if (conflictingId) {
        throw new Error(
          `Games ${conflictingId} and ${game.id} have equivalent names; migration aborted without changing data.`,
        );
      }
      namesByComparisonKey.set(comparisonKey, game.id);
    }

    const databaseConflicts: Array<{ name: string }> = await queryRunner.query(`
      SELECT name
      FROM minrps_games
      GROUP BY CONVERT(name USING utf8mb4) COLLATE ${NAME_COLLATION}
      HAVING COUNT(*) > 1
      LIMIT 1
    `);
    if (databaseConflicts.length > 0) {
      throw new Error(
        `Existing minRPS names conflict under MariaDB collation ${NAME_COLLATION}; migration aborted without changing data.`,
      );
    }
  }
}
