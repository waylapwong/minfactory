import { Module } from '@nestjs/common';
import { MinPokerModule } from './minpoker/minpoker.module.js';
import { MinRpsModule } from './minrps/minrps.module.js';
import { MinFactoryModule } from './minfactory/minfactory.module.js';
import { MinAdventModule } from './minadvent/minadvent.module.js';

@Module({
  imports: [MinPokerModule, MinRpsModule, MinFactoryModule, MinAdventModule],
  exports: [MinPokerModule, MinRpsModule, MinFactoryModule, MinAdventModule],
})
export class FeaturesModule {}
