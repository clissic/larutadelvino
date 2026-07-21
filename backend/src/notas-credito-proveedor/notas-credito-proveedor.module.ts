import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { NotasCreditoProveedorController } from './notas-credito-proveedor.controller';
import { NotasCreditoProveedorService } from './notas-credito-proveedor.service';

@Module({
  imports: [NotificationsModule],
  controllers: [NotasCreditoProveedorController],
  providers: [NotasCreditoProveedorService],
  exports: [NotasCreditoProveedorService],
})
export class NotasCreditoProveedorModule {}
