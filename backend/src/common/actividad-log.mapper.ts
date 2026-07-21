import { Prisma } from '../generated/prisma/client';
import {
  formatActividadFecha,
  formatActividadHora,
} from './actividad-log.format';

export const actividadLogSelect = {
  id: true,
  createdAt: true,
  usuarioId: true,
  usuarioNombre: true,
  accion: true,
  entidad: true,
  entidadId: true,
  referencia: true,
  detalle: true,
} satisfies Prisma.ActividadLogSelect;

export type ActividadLogRaw = Prisma.ActividadLogGetPayload<{
  select: typeof actividadLogSelect;
}>;

export function mapActividadLog(log: ActividadLogRaw) {
  return {
    id: log.id,
    fecha: formatActividadFecha(log.createdAt),
    hora: formatActividadHora(log.createdAt),
    createdAt: log.createdAt,
    usuarioId: log.usuarioId,
    usuarioNombre: log.usuarioNombre,
    accion: log.accion,
    entidad: log.entidad,
    entidadId: log.entidadId,
    referencia: log.referencia,
    detalle: log.detalle,
  };
}

export type ActividadLogMapped = ReturnType<typeof mapActividadLog>;
