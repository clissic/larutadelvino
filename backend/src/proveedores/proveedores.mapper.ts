import { Prisma } from '../generated/prisma/client';

export const proveedorSelect = {
  id: true,
  codigo: true,
  razonSocial: true,
  tipo: true,
  documento: true,
  direccion: true,
  telefono: true,
  email: true,
  activo: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.ProveedorSelect;

export type ProveedorResponse = Prisma.ProveedorGetPayload<{
  select: typeof proveedorSelect;
}>;

export function mapProveedor(proveedor: ProveedorResponse) {
  return {
    id: proveedor.id,
    codigo: proveedor.codigo,
    razonSocial: proveedor.razonSocial,
    tipo: proveedor.tipo,
    rut: proveedor.documento,
    direccion: proveedor.direccion,
    telefono: proveedor.telefono,
    email: proveedor.email,
    activo: proveedor.activo,
    createdAt: proveedor.createdAt,
    updatedAt: proveedor.updatedAt,
  };
}

export type ProveedorMapped = ReturnType<typeof mapProveedor>;
