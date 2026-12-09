import { cert, getApp, getApps, initializeApp, type App } from 'firebase-admin/app';
import { Injectable } from '@nestjs/common';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';

@Injectable()
export class AuthenticationService {
  private readonly firebaseApp: App;

  constructor() {
    const projectId: string = this.getRequiredEnvironmentVariable('FIREBASE_PROJECT_ID');
    const clientEmail: string = this.getRequiredEnvironmentVariable('FIREBASE_CLIENT_EMAIL');
    const privateKey: string = this.getRequiredPrivateKey();

    this.firebaseApp =
      getApps().length > 0
        ? getApp()
        : initializeApp({
            credential: cert({
              projectId,
              clientEmail,
              privateKey,
            }),
          });
  }

  public async deleteUser(uid: string): Promise<void> {
    await getAuth(this.firebaseApp).deleteUser(uid);
  }

  public async verifyIdToken(firebaseIdToken: string, checkRevoked: boolean = false): Promise<DecodedIdToken> {
    return await getAuth(this.firebaseApp).verifyIdToken(firebaseIdToken, checkRevoked);
  }

  private getRequiredEnvironmentVariable(name: string): string {
    const value: string | undefined = process.env[name]?.trim();
    if (!value) {
      throw new Error(`${name} is not configured`);
    }
    return value;
  }

  private getRequiredPrivateKey(): string {
    const escapedNewLine: string = String.raw`\n`;
    const privateKey: string | undefined = process.env.FIREBASE_PRIVATE_KEY?.replaceAll(escapedNewLine, '\n');
    if (!privateKey) {
      throw new Error('FIREBASE_PRIVATE_KEY is not configured');
    }
    return privateKey;
  }
}
