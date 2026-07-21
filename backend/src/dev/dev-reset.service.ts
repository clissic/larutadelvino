import {
  ForbiddenException,
  Injectable,
  BadRequestException,
} from '@nestjs/common';
import {
  AccionActividad,
  EntidadActividad,
} from '../generated/prisma/client';
import { ActividadLogService } from '../common/actividad-log.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  ejecutarResetModulos,
  normalizeModulos,
  type ResetResult,
} from './dev-reset.operations';

@Injectable()
export class DevResetService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly actividadLog: ActividadLogService,
  ) {}

  async reset(
    modulos: string[],
    confirmacion: string,
    userId?: string,
  ): Promise<ResetResult> {
    if (process.env.NODE_ENV === 'production') {
      throw new ForbiddenException(
        'Las herramientas de desarrollo no están disponibles en producción',
      );
    }

    if (confirmacion !== 'confirmar') {
      throw new BadRequestException(
        'Debe enviar confirmacion: "confirmar" para ejecutar el reset',
      );
    }

    if (!modulos.length) {
      throw new BadRequestException('Debe indicar al menos un módulo a resetear');
    }

    const modulosOrdenados = normalizeModulos(modulos);

    const result = await this.prisma.$transaction(async (tx) =>
      ejecutarResetModulos(tx, modulosOrdenados),
    );

    void this.actividadLog.registrarDesdeUsuario(userId, {
      accion: AccionActividad.RESET_SISTEMA,
      entidad: EntidadActividad.SISTEMA,
      detalle: `Reinicio de módulos: ${modulosOrdenados.join(', ')}`,
    });

    return result;
  }
}
