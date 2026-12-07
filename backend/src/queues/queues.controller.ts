import { Controller, Get, Post, Put, Delete, Body, Param } from '@nestjs/common';
import { QueuesService } from './queues.service';
import { QueueTicketStatus } from '@prisma/client';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('Queues')
@Controller('api/queues')
export class QueuesController {
  constructor(private queuesService: QueuesService) {}

  @Get()
  @ApiOperation({ summary: 'Get operational status of all active department queues' })
  getAllActiveQueues() {
    return this.queuesService.getAllActiveQueues();
  }

  @Get('department/:departmentId')
  @ApiOperation({ summary: 'Get live queue tickets for a specific department' })
  getDepartmentQueue(@Param('departmentId') departmentId: string) {
    return this.queuesService.getDepartmentQueue(departmentId);
  }

  @Post('ticket')
  @ApiOperation({ summary: 'Issue walk-in queue ticket' })
  issueWalkInTicket(@Body() body: any) {
    return this.queuesService.issueWalkInTicket(body);
  }

  @Put('ticket/:id')
  @ApiOperation({ summary: 'Update queue ticket priority, assigned doctor, or status' })
  updateTicket(@Param('id') id: string, @Body() body: any) {
    return this.queuesService.updateTicket(id, body);
  }

  @Put('ticket/:id/call')
  @ApiOperation({ summary: 'Doctor calls next patient ticket (triggers live notification & broadcast)' })
  callNext(@Param('id') id: string, @Body('doctorId') doctorId: string) {
    return this.queuesService.callNext(id, doctorId);
  }

  @Put('ticket/:id/status')
  @ApiOperation({ summary: 'Update ticket status (WAITING, IN_PROGRESS, COMPLETED, NO_SHOW, CANCELLED)' })
  updateTicketStatus(@Param('id') id: string, @Body('status') status: QueueTicketStatus) {
    return this.queuesService.updateTicketStatus(id, status);
  }

  @Delete('ticket/:id')
  @ApiOperation({ summary: 'Delete queue ticket' })
  deleteTicket(@Param('id') id: string) {
    return this.queuesService.deleteTicket(id);
  }
}
