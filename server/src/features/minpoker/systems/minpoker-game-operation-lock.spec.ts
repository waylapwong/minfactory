import { MinPokerGameOperationLock } from './minpoker-game-operation-lock.js';

describe('MinPokerGameOperationLock', () => {
  let lock: MinPokerGameOperationLock;

  beforeEach(() => {
    lock = new MinPokerGameOperationLock();
  });

  describe('runExclusive()', () => {
    it('serializes operations for the same game and releases after failure', async () => {
      let releaseFirstOperation: () => void = () => undefined;
      const firstOperationGate: Promise<void> = new Promise<void>((resolve) => {
        releaseFirstOperation = resolve;
      });
      const operations: string[] = [];
      const firstOperation: Promise<void> = lock.runExclusive('game-1', async () => {
        operations.push('first');
        await firstOperationGate;
      });
      const secondOperation: Promise<void> = lock.runExclusive('GAME-1', () => {
        operations.push('second');
      });

      await Promise.resolve();
      expect(operations).toEqual(['first']);

      releaseFirstOperation();
      await Promise.all([firstOperation, secondOperation]);
      expect(operations).toEqual(['first', 'second']);

      await expect(
        lock.runExclusive('game-1', () => {
          throw new Error('operation failed');
        }),
      ).rejects.toThrow('operation failed');
      await expect(lock.runExclusive('game-1', () => 'completed')).resolves.toBe('completed');
    });
  });
});
