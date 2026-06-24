export const PRESENTACION_OPTIONS = [
  { value: 'BOT_750ML', label: 'Bot. 750ml' },
  { value: 'BOT_1L', label: 'Bot. 1L' },
  { value: 'BOT_1_5L', label: 'Bot. 1.5L' },
  { value: 'BOT_2L', label: 'Bot. 2L' },
  { value: 'PET_3L', label: 'PET 3L' },
  { value: 'BIB_5L', label: 'BIB 5L' },
  { value: 'BIB_10L', label: 'BIB 10L' },
  { value: 'TETRA_1L', label: 'Tetra 1L' },
] as const;

export const EMBALAJE_OPTIONS = [
  { value: 'FUNDA_6_UN', label: 'Funda 6 Un.' },
  { value: 'FUNDA_4_UN', label: 'Funda 4 Un.' },
  { value: 'UNIDAD', label: 'Unidad' },
  { value: 'CAJA_12_UN', label: 'Caja de 12 Un.' },
] as const;

export type PresentacionProducto =
  (typeof PRESENTACION_OPTIONS)[number]['value'];
export type EmbalajeProducto = (typeof EMBALAJE_OPTIONS)[number]['value'];

export function labelPresentacion(value: string): string {
  return PRESENTACION_OPTIONS.find((o) => o.value === value)?.label ?? value;
}

export function labelEmbalaje(value: string): string {
  return EMBALAJE_OPTIONS.find((o) => o.value === value)?.label ?? value;
}

export interface ProductoNombreParts {
  linea: string;
  descripcion?: string | null;
  presentacion: PresentacionProducto | string;
}

export function formatNombreProducto(producto: ProductoNombreParts): string {
  return [
    producto.linea.trim(),
    producto.descripcion?.trim(),
    labelPresentacion(producto.presentacion),
  ]
    .filter(Boolean)
    .join(' ');
}

export function formatProductoOption(
  codigo: string,
  producto: ProductoNombreParts,
): string {
  return `${codigo} — ${formatNombreProducto(producto)}`;
}

export function formatPrecio(value: number): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
  }).format(value);
}
