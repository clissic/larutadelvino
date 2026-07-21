import { MedioPago } from '../generated/prisma/client';
import {
  buildCobranzaAlertPayload,
  buildCobranzaEmail,
} from './cobranza-email.util';
import {
  buildPagoProveedorAlertPayload,
  buildPagoProveedorEmail,
} from './pago-proveedor-email.util';
import { buildChequeClienteAcreditadoEmail } from './cheque-efectivizado-email.util';

describe('tesoreria emails', () => {
  it('incluye datos del cobro y aplicaciones', () => {
    const payload = buildCobranzaAlertPayload({
      id: 'c1',
      numeroRecibo: 'COB-0001',
      clienteId: 'cl1',
      clienteCodigo: 'CLI-01',
      clienteNombre: 'Bodega Norte',
      fecha: new Date('2026-06-23T12:00:00.000Z'),
      fechaCobroCheque: new Date('2026-06-30T12:00:00.000Z'),
      montoTotal: 15000,
      medioPago: MedioPago.CHEQUE,
      observaciones: 'Cheque a 7 días',
      createdAt: new Date(),
      updatedAt: new Date(),
      aplicaciones: [
        {
          id: 'a1',
          ventaId: 'v1',
          ventaNumero: 'VTA-0100',
          ventaFecha: new Date(),
          ventaTotal: 15000,
          montoAplicado: 15000,
        },
      ],
    });

    const email = buildCobranzaEmail(payload);

    expect(email.subject).toContain('COB-0001');
    expect(email.html).toContain('Bodega Norte');
    expect(email.html).toContain('VTA-0100');
    expect(email.html).toContain('Cheque');
    expect(email.html).toContain('Fecha de cobro del cheque');
  });

  it('incluye datos del pago a proveedor', () => {
    const payload = buildPagoProveedorAlertPayload({
      id: 'p1',
      numeroRecibo: 'PAG-0003',
      proveedorCodigo: 'PROV-02',
      proveedorNombre: 'Distribuidora Sur',
      fecha: new Date('2026-06-23T12:00:00.000Z'),
      monto: 25000,
      medioPago: MedioPago.TRANSFERENCIA,
      fechaCobroCheque: null,
      observaciones: null,
    });

    const email = buildPagoProveedorEmail(payload);

    expect(email.subject).toContain('PAG-0003');
    expect(email.html).toContain('Distribuidora Sur');
    expect(email.html).toContain('Transferencia');
  });

  it('informa efectivización de cheque de cliente', () => {
    const email = buildChequeClienteAcreditadoEmail({
      clienteNombre: 'Bodega Norte',
      numeroRecibo: 'COB-0001',
      monto: 15000,
      fechaEfectiva: '2026-06-30T12:00:00.000Z',
    });

    expect(email.subject).toContain('Cheque acreditado');
    expect(email.html).toContain('efectivizado');
    expect(email.html).toContain('COB-0001');
  });
});
