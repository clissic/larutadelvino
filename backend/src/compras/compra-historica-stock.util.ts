import {
  calcularStockMercaderiaPorProducto,
  type CompraDetalleStockInput,
  type CompraDiferenciaStockInput,
} from './compra-recepcion-stock.util';

export type { CompraDetalleStockInput, CompraDiferenciaStockInput };

/** Cantidades negativas de VENTA para dar de baja el stock ingresado (compra histórica). */
export function lineasStockVentaHistorica(
  detalles: CompraDetalleStockInput[],
  diferencias: CompraDiferenciaStockInput[] = [],
): Map<string, number> {
  const stockPorProducto = calcularStockMercaderiaPorProducto(
    detalles,
    diferencias,
  );
  const resultado = new Map<string, number>();

  for (const [productoId, cantidad] of stockPorProducto) {
    if (cantidad > 0) {
      resultado.set(productoId, -cantidad);
    }
  }

  return resultado;
}

/** Cantidades positivas de VENTA para revertir la baja de stock al anular compra histórica. */
export function lineasStockAnulacionVentaHistorica(
  detalles: CompraDetalleStockInput[],
  diferencias: CompraDiferenciaStockInput[] = [],
): Map<string, number> {
  const stockPorProducto = calcularStockMercaderiaPorProducto(
    detalles,
    diferencias,
  );
  const resultado = new Map<string, number>();

  for (const [productoId, cantidad] of stockPorProducto) {
    if (cantidad > 0) {
      resultado.set(productoId, cantidad);
    }
  }

  return resultado;
}
