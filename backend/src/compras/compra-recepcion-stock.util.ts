import { MotivoCompraDiferencia, TipoLineaDetalle } from '../generated/prisma/client';

export interface CompraDiferenciaStockInput {
  productoId: string;
  cantidad: number;
  motivo: MotivoCompraDiferencia;
}

export interface CompraDetalleStockInput {
  productoId: string;
  tipoLinea: TipoLineaDetalle;
  cantidad: number;
}

const MOTIVOS_NO_INGRESAN_STOCK: ReadonlySet<MotivoCompraDiferencia> = new Set([
  MotivoCompraDiferencia.FALTANTE,
  MotivoCompraDiferencia.ROTURA,
]);

export function cantidadNoIngresaStock(
  productoId: string,
  diferencias: CompraDiferenciaStockInput[],
): number {
  return diferencias.reduce((total, diferencia) => {
    if (
      diferencia.productoId !== productoId ||
      !MOTIVOS_NO_INGRESAN_STOCK.has(diferencia.motivo)
    ) {
      return total;
    }

    return total + diferencia.cantidad;
  }, 0);
}

export function cantidadSobranteStock(
  productoId: string,
  diferencias: CompraDiferenciaStockInput[],
): number {
  return diferencias.reduce((total, diferencia) => {
    if (
      diferencia.productoId !== productoId ||
      diferencia.motivo !== MotivoCompraDiferencia.SOBRANTE
    ) {
      return total;
    }

    return total + diferencia.cantidad;
  }, 0);
}

export function calcularCantidadStockRecepcion(
  cantidadPedida: number,
  productoId: string,
  diferencias: CompraDiferenciaStockInput[],
): number {
  const noIngresa = cantidadNoIngresaStock(productoId, diferencias);
  const sobrante = cantidadSobranteStock(productoId, diferencias);

  return Math.max(0, cantidadPedida - noIngresa + sobrante);
}

export function calcularStockMercaderiaPorProducto(
  detalles: CompraDetalleStockInput[],
  diferencias: CompraDiferenciaStockInput[],
): Map<string, number> {
  const pedidoPorProducto = cantidadPedidaMercaderiaPorProducto(detalles);
  const stockPorProducto = new Map<string, number>();

  for (const [productoId, cantidadPedida] of pedidoPorProducto) {
    stockPorProducto.set(
      productoId,
      calcularCantidadStockRecepcion(cantidadPedida, productoId, diferencias),
    );
  }

  return stockPorProducto;
}

export function cantidadPedidaMercaderiaPorProducto(
  detalles: CompraDetalleStockInput[],
): Map<string, number> {
  const pedidoPorProducto = new Map<string, number>();

  for (const detalle of detalles) {
    if (detalle.tipoLinea !== TipoLineaDetalle.MERCADERIA) {
      continue;
    }

    pedidoPorProducto.set(
      detalle.productoId,
      (pedidoPorProducto.get(detalle.productoId) ?? 0) + detalle.cantidad,
    );
  }

  return pedidoPorProducto;
}

export function validarDiferenciasRecepcionStock(
  detalles: CompraDetalleStockInput[],
  diferencias: CompraDiferenciaStockInput[],
): string | null {
  const pedidoPorProducto = cantidadPedidaMercaderiaPorProducto(detalles);

  for (const diferencia of diferencias) {
    if (!pedidoPorProducto.has(diferencia.productoId)) {
      return 'Las diferencias solo pueden referirse a productos del pedido';
    }
  }

  for (const [productoId, cantidadPedida] of pedidoPorProducto) {
    const noIngresa = cantidadNoIngresaStock(productoId, diferencias);

    if (noIngresa > cantidadPedida) {
      return 'La cantidad faltante o en rotura no puede superar la cantidad pedida del producto';
    }
  }

  return null;
}
