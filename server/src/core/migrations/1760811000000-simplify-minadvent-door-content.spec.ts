import { QueryRunner } from 'typeorm';
import { SimplifyMinAdventDoorContent1760811000000 } from './1760811000000-simplify-minadvent-door-content';

describe('SimplifyMinAdventDoorContent1760811000000', () => {
  it('converts ordered text, link, voucher and overlong legacy content without changing door states', async () => {
    const longText = 'x'.repeat(513);
    const query = jest.fn().mockImplementation((sql: string) => {
      if (sql === 'SELECT id FROM minadvent_doors') {
        return Promise.resolve([{ id: 'door-content' }, { id: 'door-long' }, { id: 'door-empty' }]);
      }
      if (sql.includes('FROM minadvent_blocks')) {
        return Promise.resolve([
          {
            doorId: 'door-content',
            type: 'TEXT',
            text: '<p>Erste &amp; Zeile</p><p>Zweite</p>',
            title: null,
            url: null,
            description: null,
          },
          {
            doorId: 'door-content',
            type: 'LINK',
            text: null,
            title: 'Lied',
            url: 'https://example.org/song',
            description: null,
          },
          {
            doorId: 'door-content',
            type: 'VOUCHER',
            text: null,
            title: 'Kaffee',
            url: null,
            description: 'Gemeinsam trinken',
          },
          {
            doorId: 'door-long',
            type: 'TEXT',
            text: longText,
            title: null,
            url: null,
            description: null,
          },
        ]);
      }
      return Promise.resolve([]);
    });
    const queryRunner = { query } as unknown as QueryRunner;

    await new SimplifyMinAdventDoorContent1760811000000().up(queryRunner);

    expect(query).toHaveBeenCalledWith('UPDATE minadvent_doors SET text = ? WHERE id = ?', [
      'Erste & Zeile\nZweite\n\nLied\nhttps://example.org/song\n\nKaffee\nGemeinsam trinken',
      'door-content',
    ]);
    expect(query).toHaveBeenCalledWith('UPDATE minadvent_doors SET text = ? WHERE id = ?', [longText, 'door-long']);
    expect(query).toHaveBeenCalledWith('UPDATE minadvent_doors SET text = ? WHERE id = ?', ['', 'door-empty']);
    expect(query).toHaveBeenLastCalledWith('DROP TABLE minadvent_blocks');
    expect(query.mock.calls.some(([sql]) => String(sql).includes('UPDATE minadvent_doors SET status'))).toBe(false);
  });

  it('restores legacy text blocks when rolled back', async () => {
    const query = jest.fn().mockResolvedValue([]);

    await new SimplifyMinAdventDoorContent1760811000000().down({ query } as unknown as QueryRunner);

    expect(query.mock.calls[0][0]).toContain('CREATE TABLE minadvent_blocks');
    expect(query.mock.calls[1][0]).toContain("SELECT UUID(), id, 1, 'TEXT', text");
    expect(query).toHaveBeenLastCalledWith('ALTER TABLE minadvent_doors DROP COLUMN text');
  });
});
