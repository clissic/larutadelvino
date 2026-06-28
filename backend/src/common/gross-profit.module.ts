import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { GrossProfitService } from './gross-profit.service';

@Module({
  imports: [ConfigModule],
  providers: [GrossProfitService],
  exports: [GrossProfitService],
})
export class GrossProfitModule {}
