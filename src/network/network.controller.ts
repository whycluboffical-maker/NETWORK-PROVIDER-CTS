import { Body, Controller, Get, Post } from '@nestjs/common';
import { NetworkService } from './network.service';
import { CoverageDto } from './dto/coverage.dto';

@Controller('network')
export class NetworkController {
  constructor(private readonly networkService: NetworkService) {}

  @Get('coverage')
  getCoverage() {
    return this.networkService.analyzeCoverage();
  }

  @Post('coverage/analyze')
  analyzeCoverage(@Body() coverageDto: CoverageDto) {
    return this.networkService.calculateCoverage(
      coverageDto.totalMembers,
      coverageDto.coveredMembers,
    );
  }
}