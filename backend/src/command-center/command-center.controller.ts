import { Controller, Get } from '@nestjs/common';
import { CommandCenterService } from './command-center.service';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('Hospital Command Center')
@Controller('api/command-center')
export class CommandCenterController {
  constructor(private commandCenterService: CommandCenterService) {}

  @Get()
  @ApiOperation({ summary: 'Get unified live operational summary for Hospital Command Center' })
  getCommandCenterData() {
    return this.commandCenterService.getCommandCenterData();
  }
}
