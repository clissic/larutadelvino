import {
  buildCompraSolicitadaAlertPayload,
  buildCompraSolicitadaEmail,
} from './compra-solicitada-email.util';
import { TipoLineaDetalle } from '../generated/prisma/client';
import type { CompraMapped } from '../compras/compras.mapper';

function compraEjemplo(): CompraMapped {
  return {
    id: 'c1',
    numero: 'COM-0001',
    proveedorId: 'p1',
    proveedorCodigo: 'PROV-01',
    proveedorNombre: 'Bodega Sur',
    proveedorCredito: 5000,
    fecha: new Date('2026-06-23T12:00:00.000Z'),
    fechaRecepcion: null,
    ubicacionDestinoId: 'u1',
    ubicacionDestinoNombre: 'Depósito central',
    estado: 'SOLICITADA',
    subtotalMercaderia: 10000,
    creditoEnvases: 0,
    creditoNotas: 2000,
    subtotal: 8000,
    descuento: 500,
    descuentoPorcentaje: 10,
    total: 9075,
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
      {
        id: 'd2',
        productoId: 'env1',
        tipoLinea: TipoLineaDetalle.ENVASE_COMPRADO,
        productoCodigo: 'BOT-01',
        productoNombre: 'Botella 750ml',
        unidadBase: 'BOTELLA',
        cantidad: 10,
        precioUnitario: 60.5,
        subtotal: 500,
      },
    ],
    diferencias: [],
    pagos: [],
  };
}

describe('compra-solicitada-email', () => {
  it('incluye líneas de productos y totales en el HTML', () => {
    const payload = buildCompraSolicitadaAlertPayload(compraEjemplo(), 22);
    const email = buildCompraSolicitadaEmail(payload);

    expect(email.subject).toContain('COM-0001');
    expect(email.subject).toContain('Bodega Sur');
    expect(email.html).toContain('Malbec Reserva 750ml');
    expect(email.html).toContain('Envases comprados');
    expect(email.html).toContain('Botella 750ml');
    expect(email.html).toContain('Crédito por notas');
    expect(email.html).toContain('Total a pagar');
    expect(email.html).toContain('Depósito central');
    expect(email.text).toContain('Total a pagar');
  });
});
