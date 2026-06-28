import { EstadoVenta, Prisma } from '../generated/prisma/client';
import type { PeriodRange } from './gross-profit.types';

export const VENTA_ESTADOS_VALIDOS: EstadoVenta[] = [
  EstadoVenta.CONFIRMADA,
  EstadoVenta.DESPACHADA,
  EstadoVenta.ENTREGADA,
];

export function resolvePeriod(mes?: number, anio?: number): PeriodRange {
  const now = new Date();
  const resolvedMes = mes ?? now.getMonth() + 1;
  const resolvedAnio = anio ?? now.getFullYear();
  const desde = new Date(Date.UTC(resolvedAnio, resolvedMes - 1, 1));
  const hasta = new Date(Date.UTC(resolvedAnio, resolvedMes, 0));
  const daysInMonth = hasta.getUTCDate();

  return {
    mes: resolvedMes,
    anio: resolvedAnio,
    desde,
    hasta,
    daysInMonth,
  };
}

export function buildVentaWhere(
  period: Pick<PeriodRange, 'desde' | 'hasta'>,
): Prisma.VentaWhereInput {
  return {
    fecha: { gte: period.desde, lte: period.hasta },
    estado: { in: VENTA_ESTADOS_VALIDOS },
  };
}

export function isDateInPeriod(date: Date, period: PeriodRange): boolean {
  const ms = toDateOnlyMs(date);
  return ms >= toDateOnlyMs(period.desde) && ms <= toDateOnlyMs(period.hasta);
}

export function toDateOnlyMs(date: Date): number {
  return Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
  );
}
