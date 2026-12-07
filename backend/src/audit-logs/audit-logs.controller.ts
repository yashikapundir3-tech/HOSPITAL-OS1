import { Controller, Get, Post, Body, Query } from '@nestjs/common';
import { AuditLogsService } from './audit-logs.service';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('Audit Logs')
@Controller('api/audit-logs')
export class AuditLogsController {
  constructor(private auditLogsService: AuditLogsService) {}

  @Get()
  @ApiOperation({ summary: 'List immutable audit log trail' })
  findAll(@Query('entity') entity?: string, @Query('userId') userId?: string) {
    return this.auditLogsService.findAll({ entity, userId });
  }

  @Post()
  @ApiOperation({ summary: 'Record an audit log entry' })
  log(@Body() body: any) {
    return this.auditLogsService.log(body);
  }
}
