import { Controller, Get, Post, Put, Delete, Body, Param, Query } from '@nestjs/common';
import { LaboratoryService } from './laboratory.service';
import { LabOrderStatus } from '@prisma/client';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('Laboratory')
@Controller('api/laboratory')
export class LaboratoryController {
  constructor(private laboratoryService: LaboratoryService) {}

  @Get('catalog')
  @ApiOperation({ summary: 'Get laboratory diagnostic test catalog' })
  getCatalog() {
    return this.laboratoryService.getCatalog();
  }

  @Get('orders')
  @ApiOperation({ summary: 'List all diagnostic orders with optional filters' })
  findAllOrders(@Query('patientId') patientId?: string, @Query('status') status?: LabOrderStatus) {
    return this.laboratoryService.findAllOrders({ patientId, status });
  }

  @Get('orders/:id')
  @ApiOperation({ summary: 'Get lab order details with samples and reports' })
  findOneOrder(@Param('id') id: string) {
    return this.laboratoryService.findOneOrder(id);
  }

  @Post('orders')
  @ApiOperation({ summary: 'Create a new laboratory order' })
  createOrder(@Body() body: any) {
    return this.laboratoryService.createOrder(body);
  }

  @Delete('orders/:id')
  @ApiOperation({ summary: 'Delete or cancel a laboratory order' })
  deleteOrder(@Param('id') id: string) {
    return this.laboratoryService.deleteOrder(id);
  }

  @Put('samples/:id/collect')
  @ApiOperation({ summary: 'Record specimen collection by lab staff' })
  collectSample(@Param('id') id: string, @Body('staffId') staffId: string) {
    return this.laboratoryService.collectSample(id, staffId);
  }

  @Post('reports')
  @ApiOperation({ summary: 'Submit diagnostic investigation report' })
  submitReport(@Body() body: any) {
    return this.laboratoryService.submitReport(body);
  }

  @Put('reports/:id/verify')
  @ApiOperation({ summary: 'Verify report and notify physician/patient' })
  verifyReport(@Param('id') id: string, @Body('staffId') staffId: string) {
    return this.laboratoryService.verifyReport(id, staffId);
  }
}
