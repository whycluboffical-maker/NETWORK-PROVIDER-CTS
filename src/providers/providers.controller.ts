import { Controller, Get, Param, Query } from '@nestjs/common';
import { ProvidersService } from './providers.service';

@Controller('providers')
export class ProvidersController {
  constructor(private readonly providersService: ProvidersService) {}

  @Get()
  async getProviders(
    @Query('specialty') specialty?: string,
    @Query('minQuality') minQuality?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    const pageLimit = Math.min(parseInt(limit || '100'), 500000);
    const pageOffset = parseInt(offset || '0');
    return this.providersService.getProviders(specialty, minQuality, pageLimit, pageOffset);
  }

  @Get('diagnostic/distribution')
  async getProviderDistribution() {
    return this.providersService.getProviderDistribution();
  }

  @Get(':id')
  async getProviderById(@Param('id') id: string) {
    return this.providersService.getProviderById(id);
  }
}