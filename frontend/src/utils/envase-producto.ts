import type { Producto } from '../services/productos.service';

/** Presentaciones con envase registrado (1 L, 1,5 L, 2 L). */
export const PRESENTACIONES_ENVASE_RETORNABLE = [
  'BOT_1L',
  'BOT_1_5L',
  'BOT_2L',
] as const;

export type PresentacionEnvaseRetornable =
  (typeof PRESENTACIONES_ENVASE_RETORNABLE)[number];

export function esPresentacionConEnvaseRetornable(
  presentacion: string | null | undefined,
): presentacion is PresentacionEnvaseRetornable {
  return (
    !!presentacion &&
    (PRESENTACIONES_ENVASE_RETORNABLE as readonly string[]).includes(
      presentacion,
    )
  );
}

export function findEnvaseRetornablePorPresentacion(
  envases: Producto[],
  presentacion: string | null | undefined,
): Producto | undefined {
  if (!presentacion || !esPresentacionConEnvaseRetornable(presentacion)) {
    return undefined;
  }

  return envases.find(
    (envase) =>
      envase.presentacion === presentacion &&
      envase.activo &&
      (envase.precioVenta ?? 0) > 0,
  );
}

export function getPrecioVentaEnvase(envase: Producto | undefined): number {
  return envase?.precioVenta ?? 0;
}

export function findEnvaseRetornableCompraPorPresentacion(
  envases: Producto[],
  presentacion: string | null | undefined,
): Producto | undefined {
  if (!presentacion || !esPresentacionConEnvaseRetornable(presentacion)) {
    return undefined;
  }

  return envases.find(
    (envase) =>
      envase.presentacion === presentacion &&
      envase.activo &&
      (envase.precioCompra ?? 0) > 0,
  );
}

export function getPrecioCompraEnvase(envase: Producto | undefined): number {
  return envase?.precioCompra ?? 0;
}

export function tieneEnvaseRetornable(
  envases: Producto[],
  producto: Pick<Producto, 'presentacion' | 'envaseRetornable'> | undefined,
): boolean {
  if (!producto || producto.envaseRetornable === false) {
    return false;
  }

  return findEnvaseRetornablePorPresentacion(envases, producto.presentacion) !== undefined;
}

export interface LineaEnvaseCompradoAgregada {
  productoId: string;
  producto: Producto;
  cantidad: number;
  precioUnitario: number;
}

export interface LineaEnvaseVendidoAgregada {
  productoId: string;
  producto: Producto;
  cantidad: number;
  precioUnitario: number;
}

export function calcularEnvasesCompradosDesdeMercaderia(
  lineas: Array<{ productoId: string; cantidad: string | number }>,
  mercaderia: Producto[],
  envases: Producto[],
): LineaEnvaseCompradoAgregada[] {
  const cantidades = new Map<string, number>();

  for (const linea of lineas) {
    const cantidad = Number(linea.cantidad) || 0;

    if (cantidad <= 0 || !linea.productoId) {
      continue;
    }

    const producto = mercaderia.find((item) => item.id === linea.productoId);
    if (!producto || producto.envaseRetornable === false) {
      continue;
    }

    const envase = findEnvaseRetornableCompraPorPresentacion(
      envases,
      producto.presentacion,
    );

    if (!envase) {
      continue;
    }

    cantidades.set(envase.id, (cantidades.get(envase.id) ?? 0) + cantidad);
  }

  return Array.from(cantidades.entries())
    .map(([productoId, cantidad]) => {
      const producto = envases.find((item) => item.id === productoId)!;

      return {
        productoId,
        producto,
        cantidad,
        precioUnitario: producto.precioCompra ?? 0,
      };
    })
    .sort((a, b) =>
      formatProductoSortKey(a.producto).localeCompare(
        formatProductoSortKey(b.producto),
        'es',
      ),
    );
}

export function calcularEnvasesVendidosDesdeMercaderia(
  lineas: Array<{ productoId: string; cantidad: string | number }>,
  mercaderia: Producto[],
  envases: Producto[],
): LineaEnvaseVendidoAgregada[] {
  const cantidades = new Map<string, number>();

  for (const linea of lineas) {
    const cantidad = Number(linea.cantidad) || 0;

    if (cantidad <= 0 || !linea.productoId) {
      continue;
    }

    const producto = mercaderia.find((item) => item.id === linea.productoId);
    if (!producto || producto.envaseRetornable === false) {
      continue;
    }

    const envase = findEnvaseRetornablePorPresentacion(
      envases,
      producto.presentacion,
    );

    if (!envase) {
      continue;
    }

    cantidades.set(envase.id, (cantidades.get(envase.id) ?? 0) + cantidad);
  }

  return Array.from(cantidades.entries())
    .map(([productoId, cantidad]) => {
      const producto = envases.find((item) => item.id === productoId)!;

      return {
        productoId,
        producto,
        cantidad,
        precioUnitario: producto.precioVenta ?? 0,
      };
    })
    .sort((a, b) =>
      formatProductoSortKey(a.producto).localeCompare(
        formatProductoSortKey(b.producto),
        'es',
      ),
    );
}

export const PRESENTACIONES_BOTELLA_FIJAS = [
  'BOT_750ML',
  'BOT_1L',
  'BOT_1_5L',
  'BOT_2L',
] as const;

export type PresentacionBotellaFija =
  (typeof PRESENTACIONES_BOTELLA_FIJAS)[number];

export function getBotellasFijas(envases: Producto[]): Producto[] {
  return PRESENTACIONES_BOTELLA_FIJAS.map((presentacion) =>
    envases.find((envase) => envase.presentacion === presentacion),
  ).filter((producto): producto is Producto => producto !== undefined);
}

function formatProductoSortKey(producto: Producto): string {
  return `${producto.codigo} ${producto.nombre}`;
}

export function tieneEnvaseRetornableCompra(
  envases: Producto[],
  producto: Pick<Producto, 'presentacion' | 'envaseRetornable'> | undefined,
): boolean {
  if (!producto || producto.envaseRetornable === false) {
    return false;
  }

  return (
    findEnvaseRetornableCompraPorPresentacion(envases, producto.presentacion) !==
    undefined
  );
}
