import { api } from './api';
import type { EmbalajeProducto, PresentacionProducto } from '../types/producto';

export interface Producto {
  id: string;
  codigo: string;
  linea: string;
  sigla: string;
  proveedorId: string;
  proveedorNombre: string;
  codigoBarra: string | null;
  descripcion: string | null;
  presentacion: PresentacionProducto;
  embalaje: EmbalajeProducto;
  nombre: string;
  precioCompra: number;
  precioVenta: number;
  precioDeposito: number | null;
  envaseRetornable: boolean;
  activo: boolean;
  categoriaId: string | null;
  categoriaNombre: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProductoPayload {
  codigo: string;
  linea: string;
  sigla: string;
  proveedorId: string;
  codigoBarra?: string;
  descripcion?: string;
  presentacion: PresentacionProducto;
  embalaje: EmbalajeProducto;
  precioCompra: number;
  precioVenta: number;
  precioDeposito?: number;
  envaseRetornable?: boolean;
  activo?: boolean;
  categoriaId: string;
}

export const productosService = {
  list(): Promise<Producto[]> {
    return api.get<Producto[]>('/productos');
  },

  create(payload: ProductoPayload): Promise<Producto> {
    return api.post<Producto>('/productos', payload);
  },

  update(id: string, payload: Partial<ProductoPayload>): Promise<Producto> {
    return api.patch<Producto>(`/productos/${id}`, payload);
  },

  remove(id: string): Promise<{ message: string }> {
    return api.delete<{ message: string }>(`/productos/${id}`);
  },
};
