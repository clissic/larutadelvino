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

export const BODEGA_OPTIONS = [
  { value: 'VUDU', label: 'VUDU' },
  { value: 'VZ', label: 'VZ' },
] as const;

export type PresentacionProducto =
  (typeof PRESENTACION_OPTIONS)[number]['value'];
export type EmbalajeProducto = (typeof EMBALAJE_OPTIONS)[number]['value'];
export type BodegaProducto = (typeof BODEGA_OPTIONS)[number]['value'];

export function labelPresentacion(value: string): string {
  return PRESENTACION_OPTIONS.find((o) => o.value === value)?.label ?? value;
}

export function labelEmbalaje(value: string): string {
  return EMBALAJE_OPTIONS.find((o) => o.value === value)?.label ?? value;
}

export function labelBodega(value: string): string {
  return BODEGA_OPTIONS.find((o) => o.value === value)?.label ?? value;
}

export function formatPrecio(value: number): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
  }).format(value);
}
