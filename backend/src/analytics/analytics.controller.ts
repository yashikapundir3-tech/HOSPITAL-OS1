import { Controller, Get } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('Operational Analytics')
@Controller('api/analytics')
export class AnalyticsController {
  constructor(private analyticsService: AnalyticsService) {}

  @Get()
  @ApiOperation({ summary: 'Get hospital operational analytics, waiting times, and bottleneck metrics' })
  getOperationalAnalytics() {
    return this.analyticsService.getOperationalAnalytics();
  }
}
