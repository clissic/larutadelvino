import type { Producto } from '../../services/productos.service';
import {
  formatPrecio,
  labelEmbalaje,
  labelPresentacion,
} from '../../types/producto';

export interface ProductoTableFilters {
  codigo: string;
  proveedorNombre: string;
  linea: string;
  descripcion: string;
  categoriaNombre: string;
  presentacion: string;
  embalaje: string;
  precioCompra: string;
  precioVenta: string;
  activo: string;
}

export const EMPTY_PRODUCTO_FILTERS: ProductoTableFilters = {
  codigo: '',
  proveedorNombre: '',
  linea: '',
  descripcion: '',
  categoriaNombre: '',
  presentacion: '',
  embalaje: '',
  precioCompra: '',
  precioVenta: '',
  activo: '',
};

export const DESCRIPCION_SIN_VALOR = '__sin_descripcion__';

function sortStrings(
  values: string[],
  compare?: (a: string, b: string) => number,
): string[] {
  return [...values].sort(compare ?? ((a, b) => a.localeCompare(b, 'es')));
}

function uniqueValues(
  productos: Producto[],
  getValue: (producto: Producto) => string | null | undefined,
): string[] {
  const values = new Set<string>();

  for (const producto of productos) {
    const value = getValue(producto)?.trim();
    if (value) {
      values.add(value);
    }
  }

  return sortStrings([...values]);
}

export function buildProductoFilterOptions(productos: Producto[]) {
  const descripciones = uniqueValues(productos, (p) => p.descripcion);
  const tieneSinDescripcion = productos.some((p) => !p.descripcion?.trim());

  return {
    codigos: uniqueValues(productos, (p) => p.codigo),
    bodegas: uniqueValues(productos, (p) => p.proveedorNombre),
    lineas: uniqueValues(productos, (p) => p.linea),
    descripciones,
    tieneSinDescripcion,
    categorias: uniqueValues(productos, (p) => p.categoriaNombre ?? undefined),
    presentaciones: sortStrings([
      ...new Set(productos.map((p) => p.presentacion)),
    ]),
    embalajes: sortStrings([...new Set(productos.map((p) => p.embalaje))]),
    preciosCompra: sortStrings(
      [...new Set(productos.map((p) => String(p.precioCompra)))],
      (a, b) => Number(a) - Number(b),
    ),
    preciosVenta: sortStrings(
      [...new Set(productos.map((p) => String(p.precioVenta)))],
      (a, b) => Number(a) - Number(b),
    ),
  };
}

export function filterProductos(
  productos: Producto[],
  filters: ProductoTableFilters,
): Producto[] {
  return productos.filter((producto) => {
    if (filters.codigo && producto.codigo !== filters.codigo) {
      return false;
    }

    if (
      filters.proveedorNombre &&
      producto.proveedorNombre !== filters.proveedorNombre
    ) {
      return false;
    }

    if (filters.linea && producto.linea !== filters.linea) {
      return false;
    }

    if (filters.descripcion) {
      const descripcion = producto.descripcion?.trim() ?? '';

      if (filters.descripcion === DESCRIPCION_SIN_VALOR) {
        if (descripcion) {
          return false;
        }
      } else if (descripcion !== filters.descripcion) {
        return false;
      }
    }

    if (
      filters.categoriaNombre &&
      (producto.categoriaNombre ?? '') !== filters.categoriaNombre
    ) {
      return false;
    }

    if (filters.presentacion && producto.presentacion !== filters.presentacion) {
      return false;
    }

    if (filters.embalaje && producto.embalaje !== filters.embalaje) {
      return false;
    }

    if (
      filters.precioCompra &&
      String(producto.precioCompra) !== filters.precioCompra
    ) {
      return false;
    }

    if (
      filters.precioVenta &&
      String(producto.precioVenta) !== filters.precioVenta
    ) {
      return false;
    }

    if (filters.activo) {
      const activo = filters.activo === 'true';
      if (producto.activo !== activo) {
        return false;
      }
    }

    return true;
  });
}

export function hasActiveProductoFilters(filters: ProductoTableFilters): boolean {
  return Object.values(filters).some((value) => value !== '');
}

export function labelPrecioFilter(value: string): string {
  return formatPrecio(Number(value));
}

export function labelDescripcionFilter(value: string): string {
  return value === DESCRIPCION_SIN_VALOR ? '— (sin descripción)' : value;
}

export function labelPresentacionFilter(value: string): string {
  return labelPresentacion(value);
}

export function labelEmbalajeFilter(value: string): string {
  return labelEmbalaje(value);
}
