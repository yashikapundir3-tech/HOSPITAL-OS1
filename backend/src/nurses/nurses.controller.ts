import { Controller, Get, Post, Put, Delete, Query, Param, Patch, Body } from '@nestjs/common';
import { NursesService } from './nurses.service';
import { Shift } from '@prisma/client';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('Nurses')
@Controller('api/nurses')
export class NursesController {
  constructor(private nursesService: NursesService) {}

  @Get()
  @ApiOperation({ summary: 'List nurses filtered by department or shift' })
  findAll(@Query('departmentId') departmentId?: string, @Query('shift') shift?: Shift) {
    return this.nursesService.findAll(departmentId, shift);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get nurse details' })
  findOne(@Param('id') id: string) {
    return this.nursesService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Register a new nurse with login credentials' })
  create(@Body() body: any) {
    return this.nursesService.create(body);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update nurse information' })
  update(@Param('id') id: string, @Body() body: any) {
    return this.nursesService.update(id, body);
  }

  @Patch(':id/shift')
  @ApiOperation({ summary: 'Update nurse shift assignment' })
  updateShift(@Param('id') id: string, @Body('shift') shift: Shift) {
    return this.nursesService.updateShift(id, shift);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete or archive nurse profile' })
  remove(@Param('id') id: string) {
    return this.nursesService.remove(id);
  }
}
