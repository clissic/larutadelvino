import { Module } from '@nestjs/common';
import { GrossProfitModule } from '../common/gross-profit.module';
import { CajaController } from './caja.controller';
import { CajaService } from './caja.service';

@Module({
  imports: [GrossProfitModule],
  controllers: [CajaController],
  providers: [CajaService],
  exports: [CajaService],
})
export class CajaModule {}
