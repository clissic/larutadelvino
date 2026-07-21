import { Prisma, TipoMovimientoStock, TipoProveedor } from '../generated/prisma/client';
import { buildNombreProducto } from '../productos/producto.constants';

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
      linea: true,
      descripcion: true,
      presentacion: true,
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

export type MovimientoContraparte = {
  razonSocial: string;
  detalle: string | null;
};

const TIPOS_MOVIMIENTO_EDITABLES: TipoMovimientoStock[] = [
  TipoMovimientoStock.COMPRA,
  TipoMovimientoStock.VENTA,
  TipoMovimientoStock.AJUSTE,
  TipoMovimientoStock.INVENTARIO,
];

export function esMovimientoEditable(
  tipo: TipoMovimientoStock,
  referenciaId: string | null,
): boolean {
  return referenciaId === null && TIPOS_MOVIMIENTO_EDITABLES.includes(tipo);
}

export function mapMovimiento(
  movimiento: MovimientoRaw,
  contraparte?: MovimientoContraparte | null,
) {
  return {
    id: movimiento.id,
    fecha: movimiento.fecha,
    productoId: movimiento.productoId,
    ubicacionId: movimiento.ubicacionId,
    productoCodigo: movimiento.producto.codigo,
    productoNombre: buildNombreProducto(
      movimiento.producto.linea,
      movimiento.producto.descripcion,
      movimiento.producto.presentacion,
    ),
    ubicacionNombre: movimiento.ubicacion.nombre,
    tipo: movimiento.tipo,
    cantidad: Number(movimiento.cantidad),
    motivo: movimiento.motivo,
    referenciaId: movimiento.referenciaId,
    contraparteNombre: contraparte?.razonSocial ?? null,
    contraparteDetalle: contraparte?.detalle ?? null,
    esEditable: esMovimientoEditable(movimiento.tipo, movimiento.referenciaId),
    createdAt: movimiento.createdAt,
  };
}

const TIPO_PROVEEDOR_LABELS: Record<TipoProveedor, string> = {
  [TipoProveedor.BODEGA]: 'Bodega',
  [TipoProveedor.BOTELLERO]: 'Botellero',
};

export function labelTipoProveedor(tipo: TipoProveedor): string {
  return TIPO_PROVEEDOR_LABELS[tipo];
}

export function labelTipoMovimiento(tipo: TipoMovimientoStock): string {
  const labels: Record<TipoMovimientoStock, string> = {
    [TipoMovimientoStock.COMPRA]: 'Compra',
    [TipoMovimientoStock.VENTA]: 'Venta',
    [TipoMovimientoStock.AJUSTE]: 'Ajuste',
    [TipoMovimientoStock.INVENTARIO]: 'Inventario',
    [TipoMovimientoStock.NOTA_CREDITO_PROVEEDOR]: 'Nota de crédito',
    [TipoMovimientoStock.TRANSFERENCIA]: 'Transferencia',
  };

  return labels[tipo];
}
