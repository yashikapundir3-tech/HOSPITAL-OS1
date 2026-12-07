import { Controller, Get, Post, Put, Delete, Body, Param, Query } from '@nestjs/common';
import { PatientsService } from './patients.service';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('Patients')
@Controller('api/patients')
export class PatientsController {
  constructor(private patientsService: PatientsService) {}

  @Get()
  @ApiOperation({ summary: 'List patients with search and pagination' })
  findAll(
    @Query('search') search?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.patientsService.findAll({ search, page, limit });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get patient profile and complete medical history' })
  findOne(@Param('id') id: string) {
    return this.patientsService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Register a new patient and generate MRN' })
  create(@Body() body: any) {
    return this.patientsService.create(body);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update patient demographic information' })
  update(@Param('id') id: string, @Body() body: any) {
    return this.patientsService.update(id, body);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete or archive patient record' })
  remove(@Param('id') id: string) {
    return this.patientsService.remove(id);
  }
}
