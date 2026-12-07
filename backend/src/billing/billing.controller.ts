import { Controller, Get, Post, Put, Delete, Body, Param, Query } from '@nestjs/common';
import { BillingService } from './billing.service';
import { BillStatus } from '@prisma/client';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('Billing & Payments')
@Controller('api/billing')
export class BillingController {
  constructor(private billingService: BillingService) {}

  @Get()
  @ApiOperation({ summary: 'List all patient bills and invoices' })
  findAll(@Query('patientId') patientId?: string, @Query('status') status?: BillStatus) {
    return this.billingService.findAll({ patientId, status });
  }

  @Get('summary')
  @ApiOperation({ summary: 'Get total revenue, collections, and pending dues' })
  getRevenueSummary() {
    return this.billingService.getRevenueSummary();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get bill details with itemized charges and payment history' })
  findOne(@Param('id') id: string) {
    return this.billingService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Generate a new verified hospital bill' })
  createBill(@Body() body: any) {
    return this.billingService.createBill(body);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update bill items, discount, or status' })
  updateBill(@Param('id') id: string, @Body() body: any) {
    return this.billingService.updateBill(id, body);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete or cancel a hospital bill' })
  removeBill(@Param('id') id: string) {
    return this.billingService.removeBill(id);
  }

  @Post('pay')
  @ApiOperation({ summary: 'Record payment against bill and update financial ledger' })
  recordPayment(@Body() body: any) {
    return this.billingService.recordPayment(body);
  }
}
