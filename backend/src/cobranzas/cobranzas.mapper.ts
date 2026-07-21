import { Prisma } from '../generated/prisma/client';

export const cobranzaSelect = {
  id: true,
  numeroRecibo: true,
  clienteId: true,
  fecha: true,
  fechaCobroCheque: true,
  montoTotal: true,
  estado: true,
  medioPago: true,
  observaciones: true,
  createdAt: true,
  updatedAt: true,
  cliente: {
    select: { id: true, codigo: true, razonSocial: true },
  },
  aplicaciones: {
    select: {
      id: true,
      ventaId: true,
      montoAplicado: true,
      venta: {
        select: { id: true, numero: true, fecha: true, total: true },
      },
    },
    orderBy: { createdAt: 'asc' as const },
  },
} satisfies Prisma.CobranzaSelect;

export type CobranzaRaw = Prisma.CobranzaGetPayload<{
  select: typeof cobranzaSelect;
}>;

export function mapCobranza(cobranza: CobranzaRaw) {
  return {
    id: cobranza.id,
    numeroRecibo: cobranza.numeroRecibo,
    clienteId: cobranza.clienteId,
    clienteCodigo: cobranza.cliente.codigo,
    clienteNombre: cobranza.cliente.razonSocial,
    fecha: cobranza.fecha,
    fechaCobroCheque: cobranza.fechaCobroCheque,
    montoTotal: Number(cobranza.montoTotal),
    estado: cobranza.estado,
    medioPago: cobranza.medioPago,
    observaciones: cobranza.observaciones,
    createdAt: cobranza.createdAt,
    updatedAt: cobranza.updatedAt,
    aplicaciones: cobranza.aplicaciones.map((aplicacion) => ({
      id: aplicacion.id,
      ventaId: aplicacion.ventaId,
      ventaNumero: aplicacion.venta.numero,
      ventaFecha: aplicacion.venta.fecha,
      ventaTotal: Number(aplicacion.venta.total),
      montoAplicado: Number(aplicacion.montoAplicado),
    })),
  };
}

export type CobranzaMapped = ReturnType<typeof mapCobranza>;
