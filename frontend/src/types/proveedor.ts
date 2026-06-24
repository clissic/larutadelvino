export const TIPO_PROVEEDOR_OPTIONS = [
  { value: 'BODEGA', label: 'Bodega' },
  { value: 'BOTELLERO', label: 'Botellero' },
] as const;

export type TipoProveedor = (typeof TIPO_PROVEEDOR_OPTIONS)[number]['value'];

export function labelTipoProveedor(value: string): string {
  return TIPO_PROVEEDOR_OPTIONS.find((o) => o.value === value)?.label ?? value;
}
