import { Prisma, TipoMovimientoStock } from '../generated/prisma/client';

export const movimientoSelect = {
  id: true,
  fecha: true,
  productoId: true,
  ubicacionId: true,
  tipo: true,
  cantidad: true,
  motivo: true,
  referenciaId: true,
  createdAt: true,
  producto: {
    select: {
      codigo: true,
      nombre: true,
    },
  },
  ubicacion: {
    select: {
      nombre: true,
      tipo: true,
    },
  },
} satisfies Prisma.MovimientoStockSelect;

export type MovimientoRaw = Prisma.MovimientoStockGetPayload<{
  select: typeof movimientoSelect;
}>;

export function mapMovimiento(movimiento: MovimientoRaw) {
  return {
    id: movimiento.id,
    fecha: movimiento.fecha,
    productoId: movimiento.productoId,
    ubicacionId: movimiento.ubicacionId,
    productoCodigo: movimiento.producto.codigo,
    productoNombre: movimiento.producto.nombre,
    ubicacionNombre: movimiento.ubicacion.nombre,
    tipo: movimiento.tipo,
    cantidad: Number(movimiento.cantidad),
    motivo: movimiento.motivo,
    referenciaId: movimiento.referenciaId,
    createdAt: movimiento.createdAt,
  };
}

export function labelTipoMovimiento(tipo: TipoMovimientoStock): string {
  const labels: Record<TipoMovimientoStock, string> = {
    [TipoMovimientoStock.COMPRA]: 'Compra',
    [TipoMovimientoStock.VENTA]: 'Venta',
    [TipoMovimientoStock.AJUSTE]: 'Ajuste',
    [TipoMovimientoStock.INVENTARIO]: 'Inventario',
  };

  return labels[tipo];
}
