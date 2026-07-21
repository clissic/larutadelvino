import { TipoLineaDetalle } from '../generated/prisma/client';
import {
  cantidadMovimientoAnulacionVenta,
  lineasStockAnulacionVenta,
} from './venta-anulacion.util';

describe('venta-anulacion.util', () => {
  it('invierte mercadería (entrada positiva)', () => {
    expect(
      cantidadMovimientoAnulacionVenta(TipoLineaDetalle.MERCADERIA, 5),
    ).toBe(5);
  });

  it('invierte envase recibido (salida negativa)', () => {
    expect(
      cantidadMovimientoAnulacionVenta(TipoLineaDetalle.ENVASE_RECIBIDO, 3),
    ).toBe(-3);
  });

  it('ignora envase vendido', () => {
    expect(
      cantidadMovimientoAnulacionVenta(TipoLineaDetalle.ENVASE_VENDIDO, 2),
    ).toBeNull();
  });

  it('agrupa líneas de reversión', () => {
    const lineas = lineasStockAnulacionVenta([
      {
        productoId: 'p1',
        tipoLinea: TipoLineaDetalle.MERCADERIA,
        cantidad: 10,
      },
      {
        productoId: 'p2',
        tipoLinea: TipoLineaDetalle.ENVASE_RECIBIDO,
        cantidad: 4,
      },
    ]);

    expect(lineas).toEqual([
      { productoId: 'p1', cantidad: 10 },
      { productoId: 'p2', cantidad: -4 },
    ]);
  });
});
