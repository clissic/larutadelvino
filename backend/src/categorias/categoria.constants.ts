/** Categorías fijas del catálogo de productos. */
export const CATEGORIAS_PRODUCTO = [
  'Tintos',
  'Blancos',
  'Rosados',
  'Espumantes',
  'Botellas',
  'Accesorios',
] as const;

export type CategoriaProductoNombre = (typeof CATEGORIAS_PRODUCTO)[number];

export const CATEGORIA_BOTELLAS: CategoriaProductoNombre = 'Botellas';

export function isCategoriaBotellas(nombre: string | null | undefined): boolean {
  return nombre === CATEGORIA_BOTELLAS;
}

export function sortCategoriasPorOrdenFijo<
  T extends { nombre: string },
>(categorias: T[]): T[] {
  const orden = new Map(
    CATEGORIAS_PRODUCTO.map((nombre, index) => [nombre, index]),
  );

  return [...categorias].sort(
    (a, b) =>
      (orden.get(a.nombre as CategoriaProductoNombre) ?? 999) -
      (orden.get(b.nombre as CategoriaProductoNombre) ?? 999),
  );
}
