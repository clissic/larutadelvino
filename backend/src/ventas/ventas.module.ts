import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { VentasController } from './ventas.controller';
import { VentasService } from './ventas.service';

@Module({
  imports: [NotificationsModule],
  controllers: [VentasController],
  providers: [VentasService],
  exports: [VentasService],
})
export class VentasModule {}
