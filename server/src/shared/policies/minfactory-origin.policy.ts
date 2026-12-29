import { ForbiddenException } from '@nestjs/common';

export class MinFactoryOriginPolicy {
  public static assertAllowed(origin: string | undefined): void {
    if (!origin || !MinFactoryOriginPolicy.getAllowedOrigins().includes(origin)) {
      throw new ForbiddenException('Origin is not allowed');
    }
  }

  public static getAllowedOrigins(): string[] {
    const configuredOrigins: string | undefined = process.env.MINFACTORY_ALLOWED_ORIGINS;
    const origins: string[] = (configuredOrigins ?? 'http://localhost:4200')
      .split(',')
      .map((origin: string) => origin.trim())
      .filter((origin: string) => origin.length > 0);

    if (origins.includes('*')) {
      throw new Error('MINFACTORY_ALLOWED_ORIGINS must contain explicit origins');
    }

    return origins;
  }
}
