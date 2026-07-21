import { TipoLineaDetalle } from '../generated/prisma/client';
import {
  buildVentaAlertPayload,
  buildVentaEmail,
} from './venta-email.util';
import type { VentaMapped } from '../ventas/ventas.mapper';

function ventaEjemplo(): VentaMapped {
  return {
    id: 'v1',
    numero: 'VTA-0100',
    clienteId: 'c1',
    clienteCodigo: 'CLI-01',
    clienteNombre: 'Bar Central',
    clienteNombreComercial: 'Bar Central',
    fecha: new Date('2026-06-23T12:00:00.000Z'),
    fechaEntrega: new Date('2026-06-24T12:00:00.000Z'),
    ubicacionOrigenId: 'u1',
    ubicacionOrigenNombre: 'Depósito central',
    estado: 'CONFIRMADA',
    formaPago: 'CONTADO',
    medioPago: 'EFECTIVO',
    subtotalMercaderia: 12000,
    creditoEnvases: 500,
    subtotal: 11500,
    descuento: 0,
    descuentoPorcentaje: 0,
    total: 13915,
    estadoPago: 'PAGADO',
    observaciones: 'Retira por la tarde',
    createdAt: new Date(),
    updatedAt: new Date(),
    detalles: [
      {
        id: 'd1',
        productoId: 'p1',
        tipoLinea: TipoLineaDetalle.MERCADERIA,
        productoCodigo: 'MAL-01',
        productoNombre: 'Malbec Reserva 750ml',
        unidadBase: 'BOTELLA',
        cantidad: 10,
        precioUnitario: 1210,
        subtotal: 10000,
      },
      {
        id: 'd2',
        productoId: 'e1',
        tipoLinea: TipoLineaDetalle.ENVASE_VENDIDO,
        productoCodigo: 'BOT-01',
        productoNombre: 'Botella 750ml',
        unidadBase: 'BOTELLA',
        cantidad: 10,
        precioUnitario: 242,
        subtotal: 2000,
      },
      {
        id: 'd3',
        productoId: 'e1',
        tipoLinea: TipoLineaDetalle.ENVASE_RECIBIDO,
        productoCodigo: 'BOT-01',
        productoNombre: 'Botella 750ml',
        unidadBase: 'BOTELLA',
        cantidad: 5,
        precioUnitario: 121,
        subtotal: 500,
      },
    ],
  };
}

describe('venta-email', () => {
  it('incluye productos, envases y totales con IVA en el HTML', () => {
    const payload = buildVentaAlertPayload(ventaEjemplo(), 21);
    const email = buildVentaEmail(payload);

    expect(email.subject).toContain('VTA-0100');
    expect(email.subject).toContain('Bar Central');
    expect(email.html).toContain('Venta confirmada');
    expect(email.html).toContain('Malbec Reserva 750ml');
    expect(email.html).toContain('Envases vendidos');
    expect(email.html).toContain('Envases devueltos');
    expect(email.html).toContain('Crédito por envases');
    expect(email.html).toContain('Subtotal neto (s/IVA)');
    expect(email.html).toContain('IVA (21%)');
    expect(email.html).toContain('Total a cobrar');
    expect(email.html).toContain('Contado');
    expect(email.text).toContain('Total a cobrar');
  });
});
