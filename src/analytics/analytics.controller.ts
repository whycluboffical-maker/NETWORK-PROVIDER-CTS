import { Controller, Get, Query } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';

@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('history')
  async getHistory(@Query('months') months?: string) {
    const monthsNum = months ? parseInt(months) : 12;
    return this.analyticsService.getHistory(monthsNum);
  }
}
