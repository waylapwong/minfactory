import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateMinFactoryUsers1760800000000 implements MigrationInterface {
  name = 'CreateMinFactoryUsers1760800000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE minfactory_users (
        id varchar(36) NOT NULL,
        email varchar(255) NOT NULL,
        firebaseUid varchar(255) NOT NULL,
        role varchar(255) NOT NULL DEFAULT 'user',
        createdAt datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY UQ_minfactory_users_email (email),
        UNIQUE KEY UQ_minfactory_users_firebase_uid (firebaseUid)
      ) ENGINE=InnoDB
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE minfactory_users');
  }
}
