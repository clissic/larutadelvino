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

export interface SalesByLocationItem {
  locationId: string;
  locationName: string;
  total: number;
  orders: number;
  percentage: number;
}

export interface SalesByPaymentMethodItem {
  paymentMethod: string;
  paymentMethodLabel: string;
  total: number;
  orders: number;
  percentage: number;
}

export interface PurchasesByDayItem {
  date: string;
  day: number;
  total: number;
  purchases: number;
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

export interface StockByLocationItem {
  locationId: string;
  locationName: string;
  value: number;
  percentage: number;
}

export interface AccountsReceivableKpi {
  total: number;
  overdue: number;
}

export interface SupplierCreditItem {
  supplierId: string;
  supplierCode: string;
  supplierName: string;
  credit: number;
}

export interface SupplierCreditKpi {
  total: number;
  items: SupplierCreditItem[];
}

export interface SupplierPayableItem {
  supplierId: string;
  supplierCode: string;
  supplierName: string;
  balance: number;
}

export interface AccountsPayableKpi {
  total: number;
  overdue: number;
  items: SupplierPayableItem[];
  overdueItems: SupplierPayableItem[];
}

export interface CollectionsMonthKpi {
  total: number;
  count: number;
}

export interface CreditNotesMonthKpi {
  count: number;
  subtotal: number;
}

export interface PurchaseMonthItem {
  purchaseId: string;
  date: string;
  supplierName: string;
  total: number;
  creditApplied: number;
}

export interface PurchasesMonthKpi {
  count: number;
  subtotal: number;
  total: number;
  creditApplied: number;
  items: PurchaseMonthItem[];
}

export interface TopSupplierItem {
  supplierId: string;
  supplierCode: string;
  supplierName: string;
  total: number;
}

export interface MonthlyHistoryItem {
  mes: number;
  anio: number;
  label: string;
  salesTotal: number;
  grossProfit: number;
  accountsReceivable: number;
  isCurrentMonth: boolean;
}

export interface PeriodComparison {
  previousMes: number | null;
  previousAnio: number | null;
  salesChangePercent: number | null;
  profitChangePercent: number | null;
  accountsReceivableChangePercent: number | null;
}

export interface DashboardPeriod {
  mes: number;
  anio: number;
}

export interface CatalogMarginProductItem {
  productId: string;
  productCode: string;
  productName: string;
  precioCompra: number;
  precioVenta: number;
  marginPercent: number | null;
}

export interface CatalogMarginKpi {
  averageMarginPercent: number | null;
  productCount: number;
  eligibleCount: number;
  items: CatalogMarginProductItem[];
}

export interface DashboardData {
  period: DashboardPeriod;
  salesCurrentMonth: number;
  profitCurrentMonth: number;
  merchandiseNetSales: number;
  costOfGoodsSold: number;
  grossMarginPercent: number;
  averageTicket: number;
  ordersCurrentMonth: number;
  accountsReceivable: number;
  accountsReceivableDetail: AccountsReceivableKpi;
  accountsPayable: AccountsPayableKpi;
  collectionsThisMonth: CollectionsMonthKpi;
  supplierCredit: SupplierCreditKpi;
  creditAppliedThisMonth: number;
  creditNotesThisMonth: CreditNotesMonthKpi;
  purchasesThisMonth: PurchasesMonthKpi;
  periodComparison: PeriodComparison;
  stockValue: StockValueKpi;
  lowStock: LowStockKpi;
  overdueCustomers: OverdueCustomersKpi;
  monthlyOrders: MonthlyOrdersKpi;
  stockRotation: StockRotationKpi;
  salesByDay: SalesByDayItem[];
  purchasesByDay: PurchasesByDayItem[];
  topProducts: TopProductItem[];
  salesByCategory: SalesByCategoryItem[];
  salesByLocation: SalesByLocationItem[];
  salesByPaymentMethod: SalesByPaymentMethodItem[];
  stockByLocation: StockByLocationItem[];
  monthlyHistory: MonthlyHistoryItem[];
  topSuppliers: TopSupplierItem[];
  catalogMargin: CatalogMarginKpi;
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

export function formatPorcentaje(value: number): string {
  return `${new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value)}%`;
}

export function formatCambioPorcentual(value: number | null): string | null {
  if (value === null) {
    return null;
  }

  const sign = value > 0 ? '+' : '';
  return `${sign}${formatPorcentaje(value)}`;
}

export const STOCK_ROTATION_BADGE: Record<StockRotationLevel, string> = {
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

export function toMonthInputValue(mes: number, anio: number): string {
  return `${anio}-${String(mes).padStart(2, '0')}`;
}

export function fromMonthInputValue(value: string): DashboardPeriod | null {
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  if (!match) {
    return null;
  }

  const anio = Number(match[1]);
  const mes = Number(match[2]);

  if (mes < 1 || mes > 12) {
    return null;
  }

  return { mes, anio };
}
