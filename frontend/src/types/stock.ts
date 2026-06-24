export type TipoMovimientoStock = 'COMPRA' | 'VENTA' | 'AJUSTE' | 'INVENTARIO';

export const TIPO_MOVIMIENTO_OPTIONS = [
  { value: 'COMPRA' as const, label: 'Compra', icon: 'bi-cart-plus', sign: '+' },
  { value: 'VENTA' as const, label: 'Venta', icon: 'bi-receipt', sign: '-' },
  { value: 'AJUSTE' as const, label: 'Ajuste', icon: 'bi-sliders', sign: '±' },
  { value: 'INVENTARIO' as const, label: 'Inventario', icon: 'bi-clipboard-check', sign: '=' },
];

export function labelTipoMovimiento(tipo: TipoMovimientoStock): string {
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
  tipo: TipoMovimientoStock;
  cantidad: number;
  motivo: string | null;
  referenciaId: string | null;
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
