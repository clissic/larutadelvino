import { Prisma } from '../generated/prisma/client';

export const clienteSelect = {
  id: true,
  codigo: true,
  razonSocial: true,
  nombreFantasia: true,
  documento: true,
  direccion: true,
  telefono: true,
  email: true,
  limiteCredito: true,
  saldoCuentaCorriente: true,
  activo: true,
  observaciones: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.ClienteSelect;

export type ClienteResponse = Prisma.ClienteGetPayload<{
  select: typeof clienteSelect;
}>;

export function mapCliente(cliente: ClienteResponse) {
  return {
    id: cliente.id,
    codigo: cliente.codigo,
    razonSocial: cliente.razonSocial,
    nombreComercial: cliente.nombreFantasia,
    rut: cliente.documento,
    direccion: cliente.direccion,
    telefono: cliente.telefono,
    email: cliente.email,
    limiteCredito:
      cliente.limiteCredito !== null ? Number(cliente.limiteCredito) : null,
    saldoCuentaCorriente: Number(cliente.saldoCuentaCorriente),
    activo: cliente.activo,
    observaciones: cliente.observaciones,
    createdAt: cliente.createdAt,
    updatedAt: cliente.updatedAt,
  };
}

export type ClienteMapped = ReturnType<typeof mapCliente>;
