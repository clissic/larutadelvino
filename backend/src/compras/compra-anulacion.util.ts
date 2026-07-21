import {
  calcularStockMercaderiaPorProducto,
  type CompraDiferenciaStockInput,
  type CompraDetalleStockInput,
} from '../compras/compra-recepcion-stock.util';

export function lineasStockAnulacionCompra(
  detalles: CompraDetalleStockInput[],
  diferencias: CompraDiferenciaStockInput[],
): Map<string, number> {
  const stockPorProducto = calcularStockMercaderiaPorProducto(
    detalles,
    diferencias,
  );
  const revertido = new Map<string, number>();

  for (const [productoId, cantidad] of stockPorProducto) {
    if (cantidad > 0) {
      revertido.set(productoId, -cantidad);
    }
  }

  return revertido;
}
