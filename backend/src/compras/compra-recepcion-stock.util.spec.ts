import { MotivoCompraDiferencia, TipoLineaDetalle } from '../generated/prisma/client';
import {
  calcularCantidadStockRecepcion,
  calcularStockMercaderiaPorProducto,
  validarDiferenciasRecepcionStock,
} from './compra-recepcion-stock.util';

describe('compra-recepcion-stock', () => {
  const detalles = [
    {
      productoId: 'p1',
      tipoLinea: TipoLineaDetalle.MERCADERIA,
      cantidad: 10,
    },
  ];

  it('descuenta faltantes y roturas del stock ingresado', () => {
    const cantidad = calcularCantidadStockRecepcion(10, 'p1', [
      { productoId: 'p1', cantidad: 2, motivo: MotivoCompraDiferencia.FALTANTE },
      { productoId: 'p1', cantidad: 1, motivo: MotivoCompraDiferencia.ROTURA },
    ]);

    expect(cantidad).toBe(7);
  });

  it('suma sobrantes al stock ingresado sobre el pedido completo', () => {
    const cantidad = calcularCantidadStockRecepcion(10, 'p1', [
      { productoId: 'p1', cantidad: 3, motivo: MotivoCompraDiferencia.SOBRANTE },
    ]);

    expect(cantidad).toBe(13);
  });

  it('agrupa el pedido por producto al calcular sobrantes', () => {
    const stock = calcularStockMercaderiaPorProducto(
      [
        { productoId: 'p1', tipoLinea: TipoLineaDetalle.MERCADERIA, cantidad: 5 },
        { productoId: 'p1', tipoLinea: TipoLineaDetalle.MERCADERIA, cantidad: 5 },
      ],
      [{ productoId: 'p1', cantidad: 2, motivo: MotivoCompraDiferencia.SOBRANTE }],
    );

    expect(stock.get('p1')).toBe(12);
  });

  it('no altera stock por motivo OTRO', () => {
    const cantidad = calcularCantidadStockRecepcion(10, 'p1', [
      { productoId: 'p1', cantidad: 4, motivo: MotivoCompraDiferencia.OTRO },
    ]);

    expect(cantidad).toBe(10);
  });

  it('rechaza faltantes mayores al pedido', () => {
    const error = validarDiferenciasRecepcionStock(detalles, [
      { productoId: 'p1', cantidad: 11, motivo: MotivoCompraDiferencia.FALTANTE },
    ]);

    expect(error).toContain('no puede superar');
  });
});
