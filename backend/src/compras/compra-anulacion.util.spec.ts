import { MotivoCompraDiferencia, TipoLineaDetalle } from '../generated/prisma/client';
import { lineasStockAnulacionCompra } from './compra-anulacion.util';

describe('compra-anulacion.util', () => {
  it('revierte stock efectivo recibido como salida', () => {
    const detalles = [
      {
        productoId: 'p1',
        tipoLinea: TipoLineaDetalle.MERCADERIA,
        cantidad: 10,
      },
    ];
    const diferencias = [
      {
        productoId: 'p1',
        cantidad: 2,
        motivo: MotivoCompraDiferencia.FALTANTE,
      },
    ];

    const revertido = lineasStockAnulacionCompra(detalles, diferencias);
    expect(revertido.get('p1')).toBe(-8);
  });

  it('incluye sobrante en la reversión', () => {
    const detalles = [
      {
        productoId: 'p1',
        tipoLinea: TipoLineaDetalle.MERCADERIA,
        cantidad: 10,
      },
    ];
    const diferencias = [
      {
        productoId: 'p1',
        cantidad: 1,
        motivo: MotivoCompraDiferencia.SOBRANTE,
      },
    ];

    const revertido = lineasStockAnulacionCompra(detalles, diferencias);
    expect(revertido.get('p1')).toBe(-11);
  });
});
