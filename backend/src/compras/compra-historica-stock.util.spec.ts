import { MotivoCompraDiferencia, TipoLineaDetalle } from '../generated/prisma/client';
import {
  lineasStockAnulacionVentaHistorica,
  lineasStockVentaHistorica,
} from './compra-historica-stock.util';

describe('compra-historica-stock.util', () => {
  const detalles = [
    {
      productoId: 'p1',
      tipoLinea: TipoLineaDetalle.MERCADERIA,
      cantidad: 10,
    },
    {
      productoId: 'p2',
      tipoLinea: TipoLineaDetalle.ENVASE_COMPRADO,
      cantidad: 5,
    },
  ];

  it('genera cantidades VENTA negativas solo para mercadería', () => {
    const resultado = lineasStockVentaHistorica(detalles);
    expect(resultado.get('p1')).toBe(-10);
    expect(resultado.has('p2')).toBe(false);
  });

  it('respeta diferencias al generar VENTA negativa', () => {
    const diferencias = [
      {
        productoId: 'p1',
        cantidad: 2,
        motivo: MotivoCompraDiferencia.FALTANTE,
      },
    ];

    const resultado = lineasStockVentaHistorica(detalles, diferencias);
    expect(resultado.get('p1')).toBe(-8);
  });

  it('genera cantidades VENTA positivas para anular compra histórica', () => {
    const resultado = lineasStockAnulacionVentaHistorica(detalles);
    expect(resultado.get('p1')).toBe(10);
    expect(resultado.has('p2')).toBe(false);
  });

  it('respeta diferencias al anular VENTA histórica', () => {
    const diferencias = [
      {
        productoId: 'p1',
        cantidad: 1,
        motivo: MotivoCompraDiferencia.SOBRANTE,
      },
    ];

    const resultado = lineasStockAnulacionVentaHistorica(detalles, diferencias);
    expect(resultado.get('p1')).toBe(11);
  });
});
