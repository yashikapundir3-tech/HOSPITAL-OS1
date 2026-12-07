import { Controller, Get, Post, Put, Delete, Body, Param, Query } from '@nestjs/common';
import { AppointmentsService } from './appointments.service';
import { AppointmentStatus } from '@prisma/client';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('Appointments')
@Controller('api/appointments')
export class AppointmentsController {
  constructor(private appointmentsService: AppointmentsService) {}

  @Get()
  @ApiOperation({ summary: 'List appointments with optional filters' })
  findAll(
    @Query('patientId') patientId?: string,
    @Query('doctorId') doctorId?: string,
    @Query('departmentId') departmentId?: string,
    @Query('date') date?: string,
    @Query('status') status?: AppointmentStatus,
  ) {
    return this.appointmentsService.findAll({ patientId, doctorId, departmentId, date, status });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get single appointment details' })
  findOne(@Param('id') id: string) {
    return this.appointmentsService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Book an appointment with slot conflict validation' })
  book(@Body() body: any) {
    return this.appointmentsService.book(body);
  }

  @Post(':id/check-in')
  @ApiOperation({ summary: 'Check in for appointment and issue queue ticket' })
  checkIn(@Param('id') id: string) {
    return this.appointmentsService.checkIn(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update an appointment' })
  update(@Param('id') id: string, @Body() body: any) {
    return this.appointmentsService.update(id, body);
  }

  @Put(':id/reschedule')
  @ApiOperation({ summary: 'Reschedule an existing appointment' })
  reschedule(@Param('id') id: string, @Body() body: any) {
    return this.appointmentsService.reschedule(id, body);
  }

  @Put(':id/cancel')
  @ApiOperation({ summary: 'Cancel an appointment' })
  cancel(@Param('id') id: string, @Body('reason') reason?: string) {
    return this.appointmentsService.cancel(id, reason);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an appointment' })
  remove(@Param('id') id: string) {
    return this.appointmentsService.remove(id);
  }
}
