import { Controller, Get, Post, Put, Delete, Query, Param, Body } from '@nestjs/common';
import { StaffService } from './staff.service';
import { StaffType } from '@prisma/client';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('Staff')
@Controller('api/staff')
export class StaffController {
  constructor(private staffService: StaffService) {}

  @Get()
  @ApiOperation({ summary: 'List other staff (Lab, Pharmacy, Billing, Reception, General)' })
  findAll(@Query('staffType') staffType?: StaffType) {
    return this.staffService.findAll(staffType);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get staff details' })
  findOne(@Param('id') id: string) {
    return this.staffService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Register a new staff member or receptionist with login account' })
  create(@Body() body: any) {
    return this.staffService.create(body);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update staff member profile' })
  update(@Param('id') id: string, @Body() body: any) {
    return this.staffService.update(id, body);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete staff member' })
  remove(@Param('id') id: string) {
    return this.staffService.remove(id);
  }
}
