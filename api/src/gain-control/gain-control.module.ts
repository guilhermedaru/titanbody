import { Module } from '@nestjs/common';
import { GainControlService } from './gain-control.service';
import { GainControlController } from './gain-control.controller';

@Module({
  controllers: [GainControlController],
  providers: [GainControlService],
  exports: [GainControlService],
})
export class GainControlModule {}
