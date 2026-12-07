import { Module } from '@nestjs/common';
import { AuthorizationModule } from '@nestjs/authorization';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthenticationModule } from './authentication/authentication.module.js';

@Module({
  imports: [
    ConfigModule.forRoot(),
    AuthenticationModule,
    AuthorizationModule.forRoot({
      globalGuard: false,
      getUser: (context) => context.switchToHttp().getRequest<{ user?: unknown }>().user,
    }),
    TypeOrmModule.forRoot({
      database: process.env.DB_DATABASE,
      entities: [import.meta.dirname + '/../**/*.entity{.ts,.js}'],
      migrations: [import.meta.dirname + '/migrations/*{.ts,.js}'],
      migrationsRun: false,
      host: process.env.DB_HOST,
      password: process.env.DB_PASSWORD,
      port: +process.env.DB_PORT!,
      synchronize: false,
      type: process.env.DB_TYPE as 'mariadb',
      username: process.env.DB_USERNAME,
    }),
  ],
})
export class CoreModule {}
