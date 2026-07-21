import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { CobranzasController } from './cobranzas.controller';
import { CobranzasService } from './cobranzas.service';

@Module({
  imports: [NotificationsModule],
  controllers: [CobranzasController],
  providers: [CobranzasService],
  exports: [CobranzasService],
})
export class CobranzasModule {}
