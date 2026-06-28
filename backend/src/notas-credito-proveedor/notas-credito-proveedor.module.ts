import { Module } from '@nestjs/common';
import { NotasCreditoProveedorController } from './notas-credito-proveedor.controller';
import { NotasCreditoProveedorService } from './notas-credito-proveedor.service';

@Module({
  controllers: [NotasCreditoProveedorController],
  providers: [NotasCreditoProveedorService],
  exports: [NotasCreditoProveedorService],
})
export class NotasCreditoProveedorModule {}
