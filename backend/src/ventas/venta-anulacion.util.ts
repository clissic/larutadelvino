import { TipoLineaDetalle } from '../generated/prisma/client';
import { cantidadMovimientoVenta } from '../common/detalle-linea.utils';

export interface VentaDetalleAnulacionInput {
  productoId: string;
  tipoLinea: TipoLineaDetalle;
  cantidad: number;
}

export function cantidadMovimientoAnulacionVenta(
  tipoLinea: TipoLineaDetalle,
  cantidad: number,
): number | null {
  const factor = cantidadMovimientoVenta(tipoLinea);
  if (factor === null) {
    return null;
  }
  return factor === -1 ? cantidad : -cantidad;
}

export function lineasStockAnulacionVenta(
  detalles: VentaDetalleAnulacionInput[],
): Array<{ productoId: string; cantidad: number }> {
  const lineas: Array<{ productoId: string; cantidad: number }> = [];

  for (const detalle of detalles) {
    const cantidad = cantidadMovimientoAnulacionVenta(
      detalle.tipoLinea,
      detalle.cantidad,
    );
    if (cantidad !== null && cantidad !== 0) {
      lineas.push({ productoId: detalle.productoId, cantidad });
    }
  }

  return lineas;
}
