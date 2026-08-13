import { Module } from '@nestjs/common';
import { NetworkController } from './network.controller';
import { CoverageController } from './coverage.controller';
import { StateAnalyticsController } from './state-analytics.controller';
import { NetworkService } from './network.service';

@Module({
  controllers: [NetworkController, CoverageController, StateAnalyticsController],
  providers: [NetworkService],
})
export class NetworkModule {}