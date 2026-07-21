import {
  ReferenciaCuentaCorriente,
  TipoMovimientoStock,
} from '../generated/prisma/client';
import { resetVentas } from './dev-reset.operations';

function createTxMock() {
  const counts = {
    cobranzaAplicacion: 2,
    cobranza: 1,
    movimientoCuentaCorriente: 3,
    movimientoStock: 4,
    ventaDetalle: 5,
    venta: 6,
  };

  return {
    cobranzaAplicacion: {
      deleteMany: jest.fn().mockResolvedValue({ count: counts.cobranzaAplicacion }),
    },
    cobranza: {
      deleteMany: jest.fn().mockResolvedValue({ count: counts.cobranza }),
    },
    movimientoCuentaCorriente: {
      deleteMany: jest.fn().mockResolvedValue({ count: counts.movimientoCuentaCorriente }),
    },
    movimientoStock: {
      deleteMany: jest.fn().mockResolvedValue({ count: counts.movimientoStock }),
    },
    cliente: {
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
    ventaDetalle: {
      deleteMany: jest.fn().mockResolvedValue({ count: counts.ventaDetalle }),
    },
    venta: {
      deleteMany: jest.fn().mockResolvedValue({ count: counts.venta }),
    },
  };
}

describe('resetVentas', () => {
  it('elimina dependencias antes de borrar ventas', async () => {
    const tx = createTxMock();
    const order: string[] = [];

    for (const key of Object.keys(tx) as Array<keyof typeof tx>) {
      const model = tx[key];
      const method = 'deleteMany' in model ? model.deleteMany : model.updateMany;
      method.mockImplementation(async () => {
        order.push(String(key));
        return { count: 1 };
      });
    }

    await resetVentas(tx as never);

    expect(order).toEqual([
      'cobranzaAplicacion',
      'cobranza',
      'movimientoCuentaCorriente',
      'movimientoStock',
      'cliente',
      'ventaDetalle',
      'venta',
    ]);

    expect(tx.movimientoCuentaCorriente.deleteMany).toHaveBeenCalledWith({
      where: {
        referenciaTipo: {
          in: [
            ReferenciaCuentaCorriente.VENTA,
            ReferenciaCuentaCorriente.COBRANZA,
          ],
        },
      },
    });

    expect(tx.movimientoStock.deleteMany).toHaveBeenCalledWith({
      where: { tipo: TipoMovimientoStock.VENTA },
    });
  });
});
