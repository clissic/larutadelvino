import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { ProveedoresController } from './proveedores.controller';import { ProveedoresService } from './proveedores.service';

@Module({
  imports: [NotificationsModule],
  controllers: [ProveedoresController],
  providers: [ProveedoresService],
  exports: [ProveedoresService],
})
export class ProveedoresModule {}
