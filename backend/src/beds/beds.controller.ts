import { Controller, Get, Post, Put, Delete, Body, Param, Query } from '@nestjs/common';
import { BedsService } from './beds.service';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('Beds & Inpatient Admissions')
@Controller('api/beds')
export class BedsController {
  constructor(private bedsService: BedsService) {}

  @Get('rooms')
  @ApiOperation({ summary: 'List all hospital rooms with real-time bed occupancy' })
  findAllRooms(@Query('departmentId') departmentId?: string) {
    return this.bedsService.findAllRooms(departmentId);
  }

  @Post('rooms')
  @ApiOperation({ summary: 'Create a new hospital ward or room' })
  createRoom(@Body() body: any) {
    return this.bedsService.createRoom(body);
  }

  @Put('rooms/:id')
  @ApiOperation({ summary: 'Update hospital room details' })
  updateRoom(@Param('id') id: string, @Body() body: any) {
    return this.bedsService.updateRoom(id, body);
  }

  @Delete('rooms/:id')
  @ApiOperation({ summary: 'Delete hospital room' })
  deleteRoom(@Param('id') id: string) {
    return this.bedsService.deleteRoom(id);
  }

  @Post('beds')
  @ApiOperation({ summary: 'Add a new bed to a room' })
  createBed(@Body() body: any) {
    return this.bedsService.createBed(body);
  }

  @Put('beds/:id')
  @ApiOperation({ summary: 'Update bed status or details' })
  updateBed(@Param('id') id: string, @Body() body: any) {
    return this.bedsService.updateBed(id, body);
  }

  @Delete('beds/:id')
  @ApiOperation({ summary: 'Delete bed from room' })
  deleteBed(@Param('id') id: string) {
    return this.bedsService.deleteBed(id);
  }

  @Get('occupancy-stats')
  @ApiOperation({ summary: 'Get total, occupied, available bed counts and occupancy rate' })
  getBedOccupancyStats() {
    return this.bedsService.getBedOccupancyStats();
  }

  @Get('admissions/active')
  @ApiOperation({ summary: 'List currently admitted inpatients' })
  getActiveAdmissions() {
    return this.bedsService.getActiveAdmissions();
  }

  @Post('admissions')
  @ApiOperation({ summary: 'Admit a patient and allocate an available bed' })
  admitPatient(@Body() body: any) {
    return this.bedsService.admitPatient(body);
  }

  @Put('admissions/:id/transfer')
  @ApiOperation({ summary: 'Transfer admitted patient to another bed' })
  transferBed(@Param('id') id: string, @Body('newBedId') newBedId: string) {
    return this.bedsService.transferBed(id, newBedId);
  }

  @Post('admissions/discharge')
  @ApiOperation({ summary: 'Discharge inpatient, release bed, and record clinical discharge summary' })
  dischargePatient(@Body() body: any) {
    return this.bedsService.dischargePatient(body);
  }
}
