import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { EncountersService } from './encounters.service';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('Encounters & Patient Journey')
@Controller('api/encounters')
export class EncountersController {
  constructor(private encountersService: EncountersService) {}

  @Get()
  @ApiOperation({ summary: 'List clinical encounters' })
  findAll(@Query('patientId') patientId?: string, @Query('doctorId') doctorId?: string) {
    return this.encountersService.findAll(patientId, doctorId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get encounter details with prescriptions, records, and lab tests' })
  findOne(@Param('id') id: string) {
    return this.encountersService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new clinical encounter' })
  create(@Body() body: any) {
    return this.encountersService.create(body);
  }

  @Get('patient-journey/:patientId')
  @ApiOperation({ summary: 'Get complete chronological Patient Journey (Registration -> Queue -> Doctor -> Lab -> Pharmacy -> Billing -> Discharge)' })
  getPatientJourney(@Param('patientId') patientId: string) {
    return this.encountersService.getPatientJourney(patientId);
  }
}
