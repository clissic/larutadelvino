import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import {
  actividadLogSelect,
  mapActividadLog,
} from './actividad-log.mapper';
import {
  buildUsuarioNombre,
} from './actividad-log.format';
import type {
  ActividadLogQuery,
  RegistrarActividadDesdeUsuarioInput,
  RegistrarActividadInput,
} from './actividad-log.types';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ActividadLogService {
  private readonly logger = new Logger(ActividadLogService.name);

  constructor(private readonly prisma: PrismaService) {}

  async registrar(input: RegistrarActividadInput): Promise<void> {
    try {
      const usuarioNombre =
        input.usuarioNombre?.trim() ||
        (input.usuarioId
          ? await this.resolveUsuarioNombre(input.usuarioId)
          : 'Sistema');

      await this.prisma.actividadLog.create({
        data: {
          usuarioId: input.usuarioId ?? null,
          usuarioNombre,
          accion: input.accion,
          entidad: input.entidad,
          entidadId: input.entidadId ?? null,
          referencia: input.referencia?.trim() || null,
          detalle: input.detalle?.trim() || null,
        },
      });
    } catch (error) {
      this.logger.error('No se pudo registrar actividad', error);
    }
  }

  async registrarDesdeUsuario(
    usuarioId: string | undefined,
    input: RegistrarActividadDesdeUsuarioInput,
  ): Promise<void> {
    if (!usuarioId) {
      await this.registrar({
        ...input,
        usuarioNombre: 'Sistema',
      });
      return;
    }

    await this.registrar({
      ...input,
      usuarioId,
    });
  }

  async findPaginated(query: ActividadLogQuery) {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(100, Math.max(1, query.limit ?? 50));
    const skip = (page - 1) * limit;

    const where: Prisma.ActividadLogWhereInput = {};

    if (query.desde || query.hasta) {
      where.createdAt = {};
      if (query.desde) {
        where.createdAt.gte = new Date(`${query.desde}T00:00:00.000Z`);
      }
      if (query.hasta) {
        where.createdAt.lte = new Date(`${query.hasta}T23:59:59.999Z`);
      }
    }

    if (query.usuarioId) {
      where.usuarioId = query.usuarioId;
    }

    if (query.entidad) {
      where.entidad = query.entidad;
    }

    if (query.accion) {
      where.accion = query.accion;
    }

    if (query.busqueda?.trim()) {
      const term = query.busqueda.trim();
      where.OR = [
        { referencia: { contains: term, mode: 'insensitive' } },
        { detalle: { contains: term, mode: 'insensitive' } },
        { usuarioNombre: { contains: term, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.actividadLog.findMany({
        where,
        select: actividadLogSelect,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.actividadLog.count({ where }),
    ]);

    return {
      items: items.map(mapActividadLog),
      total,
      page,
      limit,
    };
  }

  private async resolveUsuarioNombre(usuarioId: string): Promise<string> {
    const usuario = await this.prisma.usuario.findUnique({
      where: { id: usuarioId },
      select: { nombre: true, apellido: true },
    });

    if (!usuario) {
      return 'Usuario desconocido';
    }

    return buildUsuarioNombre(usuario.nombre, usuario.apellido);
  }
}
