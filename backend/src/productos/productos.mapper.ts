import { Prisma } from '../generated/prisma/client';
import { buildNombreProducto } from './producto.constants';

const productoSelect = {
  id: true,
  codigo: true,
  linea: true,
  sigla: true,
  proveedorId: true,
  codigoBarra: true,
  descripcion: true,
  presentacion: true,
  embalaje: true,
  nombre: true,
  precioCompra: true,
  precioVenta: true,
  precioDeposito: true,
  envaseRetornable: true,
  activo: true,
  categoriaId: true,
  createdAt: true,
  updatedAt: true,
  categoria: {
    select: { nombre: true },
  },
  proveedor: {
    select: { razonSocial: true },
  },
} satisfies Prisma.ProductoSelect;

export type ProductoResponse = Prisma.ProductoGetPayload<{
  select: typeof productoSelect;
}>;

export function mapProducto(producto: ProductoResponse) {
  return {
    id: producto.id,
    codigo: producto.codigo,
    linea: producto.linea,
    sigla: producto.sigla,
    proveedorId: producto.proveedorId,
    proveedorNombre: producto.proveedor.razonSocial,
    codigoBarra: producto.codigoBarra,
    descripcion: producto.descripcion,
    presentacion: producto.presentacion,
    embalaje: producto.embalaje,
    nombre: buildNombreProducto(
      producto.linea,
      producto.descripcion,
      producto.presentacion,
    ),
    precioCompra: Number(producto.precioCompra),
    precioVenta: Number(producto.precioVenta),
    precioDeposito:
      producto.precioDeposito !== null
        ? Number(producto.precioDeposito)
        : null,
    envaseRetornable: producto.envaseRetornable,
    activo: producto.activo,
    categoriaId: producto.categoriaId,
    categoriaNombre: producto.categoria?.nombre ?? null,
    createdAt: producto.createdAt,
    updatedAt: producto.updatedAt,
  };
}

export { productoSelect };
