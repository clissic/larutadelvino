import {
  AccionActividad,
  EntidadActividad,
} from '../generated/prisma/client';

export interface RegistrarActividadInput {
  usuarioId?: string | null;
  usuarioNombre?: string;
  accion: AccionActividad;
  entidad: EntidadActividad;
  entidadId?: string | null;
  referencia?: string | null;
  detalle?: string | null;
}

export type RegistrarActividadDesdeUsuarioInput = Omit<
  RegistrarActividadInput,
  'usuarioId' | 'usuarioNombre'
>;

export interface ActividadLogQuery {
  page?: number;
  limit?: number;
  desde?: string;
  hasta?: string;
  usuarioId?: string;
  entidad?: EntidadActividad;
  accion?: AccionActividad;
  busqueda?: string;
}
