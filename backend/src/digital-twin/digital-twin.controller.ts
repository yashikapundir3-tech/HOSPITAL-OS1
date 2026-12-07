import { Controller, Get, Post, Put, Delete, Body, Param } from '@nestjs/common';
import { DigitalTwinService } from './digital-twin.service';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('Digital Twin')
@Controller('api/digital-twin')
export class DigitalTwinController {
  constructor(private digitalTwinService: DigitalTwinService) {}

  @Get()
  @ApiOperation({ summary: 'Get live operational Hospital Digital Twin hierarchical state' })
  getHospitalDigitalTwin() {
    return this.digitalTwinService.getHospitalDigitalTwin();
  }

  @Post('equipment')
  @ApiOperation({ summary: 'Register biomedical equipment in digital twin' })
  createEquipment(@Body() body: any) {
    return this.digitalTwinService.createEquipment(body);
  }

  @Put('equipment/:id')
  @ApiOperation({ summary: 'Update equipment operational telemetry or status' })
  updateEquipment(@Param('id') id: string, @Body() body: any) {
    return this.digitalTwinService.updateEquipment(id, body);
  }

  @Delete('equipment/:id')
  @ApiOperation({ summary: 'Decommission biomedical equipment' })
  deleteEquipment(@Param('id') id: string) {
    return this.digitalTwinService.deleteEquipment(id);
  }

  @Post('resources')
  @ApiOperation({ summary: 'Register campus resource' })
  createResource(@Body() body: any) {
    return this.digitalTwinService.createResource(body);
  }

  @Put('resources/:id')
  @ApiOperation({ summary: 'Update campus resource metrics' })
  updateResource(@Param('id') id: string, @Body() body: any) {
    return this.digitalTwinService.updateResource(id, body);
  }

  @Delete('resources/:id')
  @ApiOperation({ summary: 'Remove campus resource' })
  deleteResource(@Param('id') id: string) {
    return this.digitalTwinService.deleteResource(id);
  }
}
