import { TipoMovimientoStock } from '../generated/prisma/client';
import { esMovimientoEditable } from './stock.mapper';

describe('esMovimientoEditable', () => {
  it('permite movimientos manuales sin referencia', () => {
    expect(esMovimientoEditable(TipoMovimientoStock.COMPRA, null)).toBe(true);
    expect(esMovimientoEditable(TipoMovimientoStock.AJUSTE, null)).toBe(true);
  });

  it('bloquea movimientos vinculados a documentos', () => {
    expect(
      esMovimientoEditable(TipoMovimientoStock.VENTA, 'venta-id'),
    ).toBe(false);
    expect(
      esMovimientoEditable(TipoMovimientoStock.TRANSFERENCIA, 'tra-id'),
    ).toBe(false);
  });
});
