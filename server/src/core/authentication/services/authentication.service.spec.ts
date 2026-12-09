import * as adminApp from 'firebase-admin/app';
import * as adminAuth from 'firebase-admin/auth';
import { AuthenticationService } from './authentication.service.js';

const firebaseMocks = vi.hoisted(() => {
  const apps: unknown[] = [];
  const auth = {
    deleteUser: vi.fn(),
    verifyIdToken: vi.fn(),
  };
  const app = {};

  return {
    app,
    apps,
    auth,
    cert: vi.fn((config) => config),
    getApp: vi.fn(() => app),
    getApps: vi.fn(() => apps),
    getAuth: vi.fn(() => auth),
    initializeApp: vi.fn(() => app),
  };
});

vi.mock('firebase-admin/app', () => ({
  cert: firebaseMocks.cert,
  getApp: firebaseMocks.getApp,
  getApps: firebaseMocks.getApps,
  initializeApp: firebaseMocks.initializeApp,
}));

vi.mock('firebase-admin/auth', () => ({
  getAuth: firebaseMocks.getAuth,
}));

describe('AuthenticationService', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.clearAllMocks();
    firebaseMocks.apps.length = 0;
    process.env = {
      ...originalEnv,
      FIREBASE_PROJECT_ID: 'minfactory-test',
      FIREBASE_CLIENT_EMAIL: 'firebase-admin@example.com',
      FIREBASE_PRIVATE_KEY: String.raw`line-1\nline-2`,
    };
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('should initialize firebase app once when no app exists', () => {
    const service = new AuthenticationService();

    expect(service).toBeInstanceOf(AuthenticationService);
    expect(adminApp.initializeApp).toHaveBeenCalledTimes(1);
    expect(adminApp.cert).toHaveBeenCalledWith({
      projectId: 'minfactory-test',
      clientEmail: 'firebase-admin@example.com',
      privateKey: 'line-1\nline-2',
    });
  });

  it('should reuse existing firebase app when one already exists', () => {
    firebaseMocks.apps.push({});

    const service = new AuthenticationService();

    expect(service).toBeInstanceOf(AuthenticationService);
    expect(adminApp.getApp).toHaveBeenCalledTimes(1);
    expect(adminApp.initializeApp).not.toHaveBeenCalled();
  });

  it('should throw when firebase project id is missing', () => {
    delete process.env.FIREBASE_PROJECT_ID;

    expect(() => new AuthenticationService()).toThrow('FIREBASE_PROJECT_ID is not configured');
  });

  it('should throw when firebase client email is missing', () => {
    delete process.env.FIREBASE_CLIENT_EMAIL;

    expect(() => new AuthenticationService()).toThrow('FIREBASE_CLIENT_EMAIL is not configured');
  });

  it('should throw when firebase private key is missing', () => {
    delete process.env.FIREBASE_PRIVATE_KEY;

    expect(() => new AuthenticationService()).toThrow('FIREBASE_PRIVATE_KEY is not configured');
  });

  describe('verifyFirebaseIdToken()', () => {
    it('should call verifyIdToken with the given token and return the decoded token', async () => {
      const service = new AuthenticationService();
      const mockAuth = adminAuth.getAuth(firebaseMocks.app as any) as any;
      const decodedToken = { uid: 'firebase-uid', email: 'user@example.com' };
      mockAuth.verifyIdToken.mockResolvedValue(decodedToken);

      const result = await service.verifyIdToken('test-token');

      expect(mockAuth.verifyIdToken).toHaveBeenCalledWith('test-token', false);
      expect(result).toBe(decodedToken);
    });
  });

  describe('deleteUser()', () => {
    it('should call auth deleteUser with the given uid', async () => {
      const service = new AuthenticationService();
      const mockAuth = adminAuth.getAuth(firebaseMocks.app as any) as any;
      mockAuth.deleteUser.mockResolvedValue(undefined);

      await service.deleteUser('firebase-uid-123');

      expect(mockAuth.deleteUser).toHaveBeenCalledWith('firebase-uid-123');
    });
  });
});
