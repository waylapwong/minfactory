import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { CoreModule } from './core/core.module.js';
import { FeaturesModule } from './features/features.module.js';

@Module({
  imports: [CoreModule, FeaturesModule],
  controllers: [AppController],
})
export class AppModule {}
