import { Prisma } from '../generated/prisma/client';

const productoSelect = {
  id: true,
  codigo: true,
  linea: true,
  sigla: true,
  bodega: true,
  codigoBarra: true,
  descripcion: true,
  presentacion: true,
  embalaje: true,
  nombre: true,
  precioCompra: true,
  precioVenta: true,
  activo: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.ProductoSelect;

export type ProductoResponse = Prisma.ProductoGetPayload<{
  select: typeof productoSelect;
}>;

export function mapProducto(producto: ProductoResponse) {
  return {
    ...producto,
    precioCompra: Number(producto.precioCompra),
    precioVenta: Number(producto.precioVenta),
  };
}

export { productoSelect };
