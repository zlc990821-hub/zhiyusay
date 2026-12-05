import { Module } from '@nestjs/common';
import { WaihaiController } from './waihai.controller';

@Module({
  controllers: [WaihaiController],
})
export class WaihaiModule {}
