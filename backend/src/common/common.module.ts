import { Global, Module } from '@nestjs/common';
import { ActividadLogService } from './actividad-log.service';
import { DocumentoSecuenciaService } from './documento-secuencia.service';

@Global()
@Module({
  providers: [DocumentoSecuenciaService, ActividadLogService],
  exports: [DocumentoSecuenciaService, ActividadLogService],
})
export class CommonModule {}
