import { Controller, Get, Query, Param } from '@nestjs/common';
import { MlService } from './ml.service';

@Controller('api/ml')
export class MlController {
  constructor(private mlService: MlService) {}

  @Get('health')
  async health() {
    return { status: 'healthy', service: 'ML Integration' };
  }

  @Get('network/optimized')
  async getOptimizedNetwork(
    @Query('limit') limit: number = 100,
    @Query('offset') offset: number = 0,
  ) {
    return this.mlService.getOptimizedNetwork(limit, offset);
  }

  @Get('providers/status/:status')
  async getProvidersByStatus(
    @Param('status') status: string,
    @Query('limit') limit: number = 50,
  ) {
    return this.mlService.getProvidersByStatus(status, limit);
  }

  @Get('provider/:id')
  async getProvider(@Param('id') id: string) {
    return this.mlService.getProviderWithPredictions(parseInt(id));
  }

  @Get('search')
  async searchProviders(
    @Query('state') state: string,
    @Query('specialty') specialty?: number,
    @Query('limit') limit: number = 50,
  ) {
    return this.mlService.searchProviders(state, specialty, limit);
  }

  @Get('analytics')
  async getAnalytics() {
    return this.mlService.getNetworkAnalytics();
  }
}
