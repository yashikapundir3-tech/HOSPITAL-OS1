import { Controller, Get, Post, Put, Delete, Query, Param, Patch, Body } from '@nestjs/common';
import { DoctorsService } from './doctors.service';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('Doctors')
@Controller('api/doctors')
export class DoctorsController {
  constructor(private doctorsService: DoctorsService) {}

  @Get()
  @ApiOperation({ summary: 'List all doctors, optionally filtered by department' })
  findAll(@Query('departmentId') departmentId?: string) {
    return this.doctorsService.findAll(departmentId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get doctor details and recent schedule' })
  findOne(@Param('id') id: string) {
    return this.doctorsService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Register a new doctor with login account' })
  create(@Body() body: any) {
    return this.doctorsService.create(body);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update doctor information and credentials' })
  update(@Param('id') id: string, @Body() body: any) {
    return this.doctorsService.update(id, body);
  }

  @Patch(':id/availability')
  @ApiOperation({ summary: 'Update doctor operational availability' })
  updateAvailability(@Param('id') id: string, @Body('isAvailable') isAvailable: boolean) {
    return this.doctorsService.updateAvailability(id, isAvailable);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete or archive doctor profile' })
  remove(@Param('id') id: string) {
    return this.doctorsService.remove(id);
  }
}
