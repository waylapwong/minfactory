import { Parser } from 'htmlparser2';
import { MigrationInterface, QueryRunner } from 'typeorm';

type LegacyBlock = {
  description: string | null;
  doorId: string;
  text: string | null;
  title: string | null;
  type: string;
  url: string | null;
};

export class SimplifyMinAdventDoorContent1760811000000 implements MigrationInterface {
  name = 'SimplifyMinAdventDoorContent1760811000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE minadvent_doors ADD COLUMN text longtext NULL');

    const doors: { id: string }[] = await queryRunner.query('SELECT id FROM minadvent_doors');
    const blocks: LegacyBlock[] = await queryRunner.query(`
      SELECT door_id AS doorId, type, text, title, url, description
      FROM minadvent_blocks
      ORDER BY door_id, position
    `);
    const blocksByDoor = new Map<string, LegacyBlock[]>();
    for (const block of blocks) {
      const current = blocksByDoor.get(block.doorId) ?? [];
      current.push(block);
      blocksByDoor.set(block.doorId, current);
    }

    for (const door of doors) {
      const text = (blocksByDoor.get(door.id) ?? []).map((block) => this.toPlainText(block)).join('\n\n');
      await queryRunner.query('UPDATE minadvent_doors SET text = ? WHERE id = ?', [text, door.id]);
    }

    await queryRunner.query('ALTER TABLE minadvent_doors MODIFY text longtext NOT NULL');
    await queryRunner.query('DROP TABLE minadvent_blocks');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE minadvent_blocks (
        id varchar(36) NOT NULL,
        door_id varchar(36) NOT NULL,
        position int NOT NULL,
        type varchar(10) NOT NULL,
        text longtext NULL,
        title varchar(50) NULL,
        url varchar(50) NULL,
        description varchar(200) NULL,
        PRIMARY KEY (id),
        UNIQUE KEY UQ_minadvent_blocks_door_position (door_id, position),
        CONSTRAINT CHK_minadvent_blocks_position CHECK (position BETWEEN 1 AND 10),
        CONSTRAINT FK_minadvent_blocks_door FOREIGN KEY (door_id)
          REFERENCES minadvent_doors(id) ON DELETE CASCADE
      ) ENGINE=InnoDB
    `);
    await queryRunner.query(`
      INSERT INTO minadvent_blocks (id, door_id, position, type, text)
      SELECT UUID(), id, 1, 'TEXT', text
      FROM minadvent_doors
      WHERE text <> ''
    `);
    await queryRunner.query('ALTER TABLE minadvent_doors DROP COLUMN text');
  }

  private toPlainText(block: LegacyBlock): string {
    if (block.type === 'TEXT') {
      return this.htmlToPlainText(block.text ?? '');
    }
    if (block.type === 'LINK') {
      return [block.title, block.url].filter((value) => value !== null).join('\n');
    }
    return [block.title, block.description].filter((value) => value !== null).join('\n');
  }

  private htmlToPlainText(html: string): string {
    let text = '';
    const parser = new Parser(
      {
        onclosetag: (tag) => {
          if (tag === 'p' || tag === 'li') {
            text += '\n';
          }
        },
        onopentag: (tag) => {
          if (tag === 'br') {
            text += '\n';
          }
        },
        ontext: (value) => {
          text += value;
        },
      },
      { decodeEntities: true },
    );
    parser.end(html);
    return text
      .replaceAll('\u00a0', ' ')
      .replace(/\r\n?/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .replace(/\n+$/, '');
  }
}
