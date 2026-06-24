export interface SalesByDayItem {
  date: string;
  day: number;
  total: number;
  orders: number;
}

export interface TopProductItem {
  productId: string;
  productCode: string;
  productName: string;
  quantitySold: number;
  totalSold: number;
  rank: number;
}

export interface SalesByCategoryItem {
  categoryId: string | null;
  categoryName: string;
  total: number;
  percentage: number;
}

export type StockRotationLevel = 'high' | 'medium' | 'low' | 'none';

export interface StockRotationKpi {
  value: number;
  level: StockRotationLevel;
  levelLabel: string;
  costOfGoodsSold: number;
  averageInventory: number;
  levelThresholds: {
    high: number;
    low: number;
  };
}

export interface LowStockProductItem {
  productId: string;
  ubicacionId: string;
  ubicacionNombre: string;
  linea: string;
  descripcion: string | null;
  presentacion: string;
  quantity: number;
}

export interface LowStockKpi {
  count: number;
  threshold: number;
  items: LowStockProductItem[];
}

export interface OverdueCustomerItem {
  clientId: string;
  clientCode: string;
  clientName: string;
  overdueBalance: number;
}

export interface OverdueCustomersKpi {
  count: number;
  creditDays: number;
  items: OverdueCustomerItem[];
}

export interface MonthlyOrderItem {
  orderId: string;
  date: string;
  clientName: string;
  locationName: string;
  total: number;
}

export interface MonthlyOrdersKpi {
  count: number;
  items: MonthlyOrderItem[];
}

export interface StockValueItem {
  productId: string;
  productCode: string;
  productName: string;
  linea: string;
  descripcion: string | null;
  presentacion: string;
  stockActual: number;
  averageCost: number;
  value: number;
}

export interface StockValueKpi {
  total: number;
  items: StockValueItem[];
}

export interface DashboardData {
  salesCurrentMonth: number;
  profitCurrentMonth: number;
  accountsReceivable: number;
  stockValue: StockValueKpi;
  lowStock: LowStockKpi;
  overdueCustomers: OverdueCustomersKpi;
  monthlyOrders: MonthlyOrdersKpi;
  stockRotation: StockRotationKpi;
  salesByDay: SalesByDayItem[];
  topProducts: TopProductItem[];
  salesByCategory: SalesByCategoryItem[];
}

export function formatMoneda(value: number): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatCantidad(value: number): string {
  return new Intl.NumberFormat('es-AR', {
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatRotacion(value: number): string {
  return `${new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)}×`;
}

export const STOCK_ROTATION_BADGE: Record<
  StockRotationLevel,
  string
> = {
  high: 'text-bg-success',
  medium: 'text-bg-warning',
  low: 'text-bg-danger',
  none: 'text-bg-secondary',
};

export function formatMesAnio(mes: number, anio: number): string {
  const fecha = new Date(anio, mes - 1, 1);
  return new Intl.DateTimeFormat('es-AR', {
    month: 'long',
    year: 'numeric',
  }).format(fecha);
}
