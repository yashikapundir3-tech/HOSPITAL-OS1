import { Module } from '@nestjs/common';
import { DigitalTwinService } from './digital-twin.service';
import { DigitalTwinController } from './digital-twin.controller';

@Module({
  providers: [DigitalTwinService],
  controllers: [DigitalTwinController],
  exports: [DigitalTwinService],
})
export class DigitalTwinModule {}
