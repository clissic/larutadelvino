import { ALERTA_TIPOS } from './notifications.types';
import { buildInstantEmail } from './instant-template.util';
import {
  buildVentaAlertPayload,
} from './venta-email.util';
import { TipoLineaDetalle } from '../generated/prisma/client';
import type { VentaMapped } from '../ventas/ventas.mapper';

function ventaPayloadEjemplo(): ReturnType<typeof buildVentaAlertPayload> {
  const venta: VentaMapped = {
    id: 'v1',
    numero: 'VTA-0001',
    clienteId: 'c1',
    clienteCodigo: 'CLI-01',
    clienteNombre: 'Bar Central',
    clienteNombreComercial: null,
    fecha: new Date('2026-06-23T12:00:00.000Z'),
    fechaEntrega: null,
    ubicacionOrigenId: 'u1',
    ubicacionOrigenNombre: 'Depósito',
    estado: 'CONFIRMADA',
    formaPago: 'CONTADO',
    medioPago: 'EFECTIVO',
    subtotalMercaderia: 10000,
    creditoEnvases: 0,
    subtotal: 10000,
    descuento: 0,
    descuentoPorcentaje: 0,
    total: 12100,
    estadoPago: 'PAGADO',
    observaciones: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    detalles: [
      {
        id: 'd1',
        productoId: 'p1',
        tipoLinea: TipoLineaDetalle.MERCADERIA,
        productoCodigo: 'MAL-01',
        productoNombre: 'Malbec Reserva',
        unidadBase: 'BOTELLA',
        cantidad: 10,
        precioUnitario: 1210,
        subtotal: 10000,
      },
    ],
  };

  return buildVentaAlertPayload(venta, 21);
}

describe('buildInstantEmail', () => {
  it('genera asunto y cuerpo para venta confirmada', () => {
    const email = buildInstantEmail(
      ALERTA_TIPOS.VENTA_CONFIRMADA,
      ventaPayloadEjemplo() as unknown as Record<string, unknown>,
    );

    expect(email.subject).toContain('VTA-0001');
    expect(email.html).toContain('Bar Central');
    expect(email.html).toContain('Total a cobrar');
    expect(email.text).toContain('Bar Central');
  });

  it('genera recordatorio de bajo stock', () => {
    const email = buildInstantEmail(ALERTA_TIPOS.STOCK_BAJO, {
      productoNombre: 'Malbec Reserva',
      ubicacionNombre: 'Depósito',
      cantidad: 5,
      umbral: 12,
    });

    expect(email.subject).toContain('Bajo stock');
    expect(email.html).toContain('Malbec Reserva');
  });
});
