export type TipoMovimientoStock = 'COMPRA' | 'VENTA' | 'AJUSTE' | 'INVENTARIO';

export type TipoMovimientoStockListado =
  | TipoMovimientoStock
  | 'TRANSFERENCIA'
  | 'NOTA_CREDITO_PROVEEDOR';

export const TIPO_MOVIMIENTO_OPTIONS = [
  { value: 'COMPRA' as const, label: 'Compra', icon: 'bi-cart-plus', sign: '+' },
  { value: 'VENTA' as const, label: 'Venta', icon: 'bi-receipt', sign: '-' },
  { value: 'AJUSTE' as const, label: 'Ajuste', icon: 'bi-sliders', sign: '±' },
  { value: 'INVENTARIO' as const, label: 'Inventario', icon: 'bi-clipboard-check', sign: '=' },
];

export function labelTipoMovimiento(tipo: TipoMovimientoStockListado): string {
  if (tipo === 'TRANSFERENCIA') {
    return 'Transferencia';
  }
  if (tipo === 'NOTA_CREDITO_PROVEEDOR') {
    return 'Nota de crédito';
  }
  return TIPO_MOVIMIENTO_OPTIONS.find((o) => o.value === tipo)?.label ?? tipo;
}

export function formatCantidad(value: number): string {
  return new Intl.NumberFormat('es-AR', {
    maximumFractionDigits: 0,
  }).format(value);
}

export interface StockActualItem {
  productoId: string;
  ubicacionId: string;
  productoCodigo: string;
  linea: string;
  descripcion: string | null;
  presentacion: string;
  unidadBase: string;
  categoriaNombre: string | null;
  ubicacionNombre: string;
  ubicacionTipo: string;
  cantidad: number;
}

export interface MovimientoStockItem {
  id: string;
  fecha: string;
  productoId: string;
  ubicacionId: string;
  productoCodigo: string;
  productoNombre: string;
  ubicacionNombre: string;
  tipo: TipoMovimientoStockListado;
  cantidad: number;
  motivo: string | null;
  referenciaId: string | null;
  esEditable: boolean;
  contraparteNombre: string | null;
  contraparteDetalle: string | null;
  createdAt: string;
}

export interface UbicacionOption {
  id: string;
  nombre: string;
  tipo: string;
}

export interface MovimientoPayload {
  productoId: string;
  ubicacionId: string;
  tipo: TipoMovimientoStock;
  cantidad?: number;
  cantidadContada?: number;
  motivo?: string;
}

export interface StockFilters {
  productoId?: string;
  ubicacionId?: string;
  tipo?: TipoMovimientoStock;
}

export function parseCantidadContadaFromMotivo(motivo: string | null): string | null {
  const match = motivo?.match(/Inventario físico:\s*(\d+)\s*unidades/i);
  return match?.[1] ?? null;
}

export function cantidadFormDesdeMovimiento(mov: MovimientoStockItem): string {
  if (mov.tipo === 'INVENTARIO') {
    return parseCantidadContadaFromMotivo(mov.motivo) ?? '';
  }
  if (mov.tipo === 'AJUSTE') {
    return String(mov.cantidad);
  }
  return String(Math.abs(mov.cantidad));
}
