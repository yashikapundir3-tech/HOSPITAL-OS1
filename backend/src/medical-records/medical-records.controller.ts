import { Controller, Get, Post, Put, Delete, Body, Param, Query } from '@nestjs/common';
import { MedicalRecordsService } from './medical-records.service';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('Medical Records')
@Controller('api/medical-records')
export class MedicalRecordsController {
  constructor(private medicalRecordsService: MedicalRecordsService) {}

  @Get()
  @ApiOperation({ summary: 'List medical records with optional patient or doctor filter' })
  findAll(@Query('patientId') patientId?: string, @Query('doctorId') doctorId?: string) {
    return this.medicalRecordsService.findAll(patientId, doctorId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get single medical record' })
  findOne(@Param('id') id: string) {
    return this.medicalRecordsService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create medical record with clinical notes, diagnosis, and vitals' })
  create(@Body() body: any) {
    return this.medicalRecordsService.create(body);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update medical record clinical notes or diagnosis' })
  update(@Param('id') id: string, @Body() body: any) {
    return this.medicalRecordsService.update(id, body);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete medical record' })
  remove(@Param('id') id: string) {
    return this.medicalRecordsService.remove(id);
  }
}
