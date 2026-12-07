import { Controller, Get, Post, Put, Delete, Body, Param } from '@nestjs/common';
import { DepartmentsService } from './departments.service';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('Departments')
@Controller('api/departments')
export class DepartmentsController {
  constructor(private departmentsService: DepartmentsService) {}

  @Get()
  @ApiOperation({ summary: 'List all hospital departments' })
  findAll() {
    return this.departmentsService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get department details with staff and facilities' })
  findOne(@Param('id') id: string) {
    return this.departmentsService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Add a new hospital department' })
  create(@Body() body: any) {
    return this.departmentsService.create(body);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update an existing hospital department' })
  update(@Param('id') id: string, @Body() body: any) {
    return this.departmentsService.update(id, body);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete or deactivate a department' })
  remove(@Param('id') id: string) {
    return this.departmentsService.remove(id);
  }
}
