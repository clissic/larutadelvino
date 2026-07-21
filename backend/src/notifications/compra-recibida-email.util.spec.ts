import {
  buildCompraRecibidaAlertPayload,
  buildCompraRecibidaEmail,
} from './compra-recibida-email.util';
import { TipoLineaDetalle } from '../generated/prisma/client';
import type { CompraMapped } from '../compras/compras.mapper';

function compraRecibidaEjemplo(): CompraMapped {
  return {
    id: 'c1',
    numero: 'COM-0002',
    proveedorId: 'p1',
    proveedorCodigo: 'PROV-01',
    proveedorNombre: 'Bodega Sur',
    proveedorCredito: 5000,
    fecha: new Date('2026-06-20T12:00:00.000Z'),
    fechaRecepcion: new Date('2026-06-23T15:30:00.000Z'),
    ubicacionDestinoId: 'u1',
    ubicacionDestinoNombre: 'Depósito central',
    estado: 'RECIBIDA',
    subtotalMercaderia: 10000,
    creditoEnvases: 0,
    creditoNotas: 0,
    subtotal: 10000,
    descuento: 0,
    descuentoPorcentaje: 0,
    total: 12100,
    estadoPago: 'PENDIENTE',
    observaciones: 'Entregar por la mañana',
    createdAt: new Date(),
    updatedAt: new Date(),
    detalles: [
      {
        id: 'd1',
        productoId: 'prod1',
        tipoLinea: TipoLineaDetalle.MERCADERIA,
        productoCodigo: 'MAL-01',
        productoNombre: 'Malbec Reserva 750ml',
        unidadBase: 'BOTELLA',
        cantidad: 10,
        precioUnitario: 1210,
        subtotal: 10000,
      },
    ],
    diferencias: [
      {
        id: 'dif1',
        productoId: 'prod1',
        productoCodigo: 'MAL-01',
        productoNombre: 'Malbec Reserva 750ml',
        cantidad: 2,
        motivo: 'FALTANTE',
        observaciones: 'Caja dañada en transporte',
        createdAt: new Date(),
      },
    ],
    pagos: [],
  };
}

describe('compra-recibida-email', () => {
  it('incluye productos recibidos, diferencias y observaciones en el HTML', () => {
    const payload = buildCompraRecibidaAlertPayload(compraRecibidaEjemplo(), 21);
    const email = buildCompraRecibidaEmail(payload);

    expect(email.subject).toContain('COM-0002');
    expect(email.subject).toContain('Bodega Sur');
    expect(email.html).toContain('Compra recibida');
    expect(email.html).toContain('Productos recibidos');
    expect(email.html).toContain('Malbec Reserva 750ml');
    expect(email.html).toContain('Diferencias en la recepción');
    expect(email.html).toContain('Faltante');
    expect(email.html).toContain('Caja dañada en transporte');
    expect(email.html).toContain('Entregar por la mañana');
    expect(email.html).toContain('Total a pagar');
    expect(email.text).toContain('Diferencias:');
    expect(email.text).toContain('Caja dañada en transporte');
  });
});
