import { Controller, Get, Post, Put, Delete, Body, Param, Query } from '@nestjs/common';
import { PharmacyService } from './pharmacy.service';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('Pharmacy & Inventory')
@Controller('api/pharmacy')
export class PharmacyController {
  constructor(private pharmacyService: PharmacyService) {}

  @Get('medicines')
  @ApiOperation({ summary: 'List all medicines with live aggregate stock levels' })
  findAllMedicines(@Query('search') search?: string) {
    return this.pharmacyService.findAllMedicines(search);
  }

  @Post('medicines')
  @ApiOperation({ summary: 'Add a new medicine to hospital formulary' })
  createMedicine(@Body() body: any) {
    return this.pharmacyService.createMedicine(body);
  }

  @Put('medicines/:id')
  @ApiOperation({ summary: 'Update medicine details and pricing' })
  updateMedicine(@Param('id') id: string, @Body() body: any) {
    return this.pharmacyService.updateMedicine(id, body);
  }

  @Delete('medicines/:id')
  @ApiOperation({ summary: 'Delete medicine from formulary' })
  deleteMedicine(@Param('id') id: string) {
    return this.pharmacyService.deleteMedicine(id);
  }

  @Get('inventory')
  @ApiOperation({ summary: 'List all batch-level inventory records' })
  getInventoryBatches() {
    return this.pharmacyService.getInventoryBatches();
  }

  @Get('alerts')
  @ApiOperation({ summary: 'Get low stock alerts and expiring batch warnings' })
  getStockAlerts() {
    return this.pharmacyService.getStockAlerts();
  }

  @Get('transactions')
  @ApiOperation({ summary: 'List recent pharmacy dispensing and restock transactions' })
  getTransactions() {
    return this.pharmacyService.getTransactions();
  }

  @Post('dispense')
  @ApiOperation({ summary: 'Dispense medicine against prescription with FIFO stock deduction' })
  dispenseMedicine(@Body() body: any) {
    return this.pharmacyService.dispenseMedicine(body);
  }

  @Post('restock')
  @ApiOperation({ summary: 'Restock medicine batch in inventory' })
  restock(@Body() body: any) {
    return this.pharmacyService.restock(body);
  }
}
