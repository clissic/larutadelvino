import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  EstadoCompra,
  EstadoNotaCreditoProveedor,
  EstadoPago,
  EstadoVenta,
  FormaPagoVenta,
  Prisma,
  TipoLineaDetalle,
} from '../generated/prisma/client';
import { isCategoriaBotellas } from '../categorias/categoria.constants';
import {
  averageCatalogMarginPercent,
  calcCatalogMarginPercent,
} from '../common/catalog-margin.utils';
import { GrossProfitService } from '../common/gross-profit.service';
import type { PeriodRange } from '../common/gross-profit.types';
import { getFechaEfectivaCobranza } from '../common/caja-fecha.utils';
import {
  buildVentaWhere,
  isDateInPeriod,
  resolvePeriod,
  toDateOnlyMs,
  VENTA_ESTADOS_VALIDOS,
} from '../common/period.utils';
import { buildNombreProducto } from '../productos/producto.constants';
import { PrismaService } from '../prisma/prisma.service';
import {
  AccountsPayableKpi,
  AccountsReceivableKpi,
  CollectionsMonthKpi,
  CreditNotesMonthKpi,
  CatalogMarginKpi,
  DashboardResponse,
  MonthlyFinancialSummary,
  MonthlyHistoryItem,
  PeriodComparison,
  PurchasesByDayItem,
  PurchasesMonthKpi,
  SalesByCategoryItem,
  SalesByDayItem,
  SalesByLocationItem,
  SalesByPaymentMethodItem,
  StockByLocationItem,
  StockValueItem,
  StockValueByProduct,
  StockValueResult,
  StockRotationKpi,
  StockRotationLevel,
  LowStockKpi,
  OverdueCustomersKpi,
  SupplierCreditKpi,
  TopProductItem,
  TopSupplierItem,
} from './dashboard.types';

interface DetalleMesRow {
  productoId: string;
  cantidad: Prisma.Decimal;
  subtotal: Prisma.Decimal;
  producto: {
    codigo: string;
    linea: string;
    descripcion: string | null;
    presentacion: Parameters<typeof buildNombreProducto>[2];
    precioCompra: Prisma.Decimal;
    categoriaId: string | null;
    categoria: { id: string; nombre: string } | null;
  };
}

const FORMA_PAGO_LABELS: Record<FormaPagoVenta, string> = {
  [FormaPagoVenta.CONTADO]: 'Contado',
  [FormaPagoVenta.CUENTA_CORRIENTE]: 'Cuenta corriente',
};

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly grossProfitService: GrossProfitService,
  ) {}

  async getDashboard(mes?: number, anio?: number): Promise<DashboardResponse> {
    const period = resolvePeriod(mes, anio);
    const ventaWhere = buildVentaWhere(period);
    const compraWhere = this.buildCompraWhere(period);

    const [
      ventaMetrics,
      detallesMes,
      grossProfit,
      accountsReceivable,
      stockMetrics,
      overdueCustomers,
      monthlyOrders,
      purchasesMonth,
      purchasesByDay,
      collectionsThisMonth,
      supplierCredit,
      accountsPayable,
      creditNotesThisMonth,
      salesByLocation,
      salesByPaymentMethod,
      topSuppliers,
      stockByLocation,
      monthlyHistory,
      catalogMargin,
    ] = await Promise.all([
      this.getVentaMetrics(ventaWhere, period),
      this.getDetallesMes(ventaWhere, period),
      this.grossProfitService.calculateGrossProfit(ventaWhere),
      this.getAccountsReceivable(),
      this.getStockMetrics(),
      this.getOverdueCustomers(),
      this.getMonthlyOrders(ventaWhere),
      this.getPurchasesMonth(compraWhere),
      this.getPurchasesByDay(compraWhere, period),
      this.getCollectionsThisMonth(period),
      this.getSupplierCredit(),
      this.getAccountsPayable(),
      this.getCreditNotesThisMonth(period),
      this.getSalesByLocation(ventaWhere),
      this.getSalesByPaymentMethod(ventaWhere),
      this.getTopSuppliers(compraWhere),
      this.getStockByLocation(),
      this.getMonthlyHistory(period),
      this.getCatalogMargin(),
    ]);

    const { topProducts, salesByCategory } =
      this.aggregateDetallesMes(detallesMes);

    const stockRotation = await this.calculateStockRotation(
      period,
      grossProfit.costOfGoodsSold,
    );

    const overdueTotal = overdueCustomers.items.reduce(
      (acc, item) => acc + item.overdueBalance,
      0,
    );

    const accountsReceivableDetail: AccountsReceivableKpi = {
      total: accountsReceivable,
      overdue: this.roundMoney(overdueTotal),
    };

    const grossMarginPercent =
      grossProfit.merchandiseNetSales > 0
        ? this.roundRatio(
            (grossProfit.grossProfit / grossProfit.merchandiseNetSales) * 100,
          )
        : 0;

    const averageTicket =
      ventaMetrics.ordersCurrentMonth > 0
        ? this.roundMoney(
            ventaMetrics.salesCurrentMonth / ventaMetrics.ordersCurrentMonth,
          )
        : 0;

    const periodComparison = await this.getPeriodComparison(
      period,
      grossProfit.salesTotal,
      grossProfit.grossProfit,
      accountsReceivable,
    );

    return {
      period: { mes: period.mes, anio: period.anio },
      salesCurrentMonth: ventaMetrics.salesCurrentMonth,
      salesByDay: ventaMetrics.salesByDay,
      profitCurrentMonth: grossProfit.grossProfit,
      merchandiseNetSales: grossProfit.merchandiseNetSales,
      costOfGoodsSold: grossProfit.costOfGoodsSold,
      grossMarginPercent,
      averageTicket,
      ordersCurrentMonth: ventaMetrics.ordersCurrentMonth,
      accountsReceivable,
      accountsReceivableDetail,
      accountsPayable,
      collectionsThisMonth,
      supplierCredit,
      creditAppliedThisMonth: purchasesMonth.creditApplied,
      creditNotesThisMonth,
      purchasesThisMonth: purchasesMonth,
      periodComparison,
      stockValue: stockMetrics.stockValue,
      lowStock: stockMetrics.lowStock,
      overdueCustomers,
      monthlyOrders,
      stockRotation,
      topProducts,
      salesByCategory,
      purchasesByDay,
      salesByLocation,
      salesByPaymentMethod,
      stockByLocation,
      monthlyHistory,
      topSuppliers,
      catalogMargin,
    };
  }

  /**
   * Relación compra–venta del catálogo: margen sobre costo por producto activo
   * y promedio simple de esos porcentajes.
   */
  async getCatalogMargin(): Promise<CatalogMarginKpi> {
    const productos = await this.prisma.producto.findMany({
      where: { deletedAt: null, activo: true },
      select: {
        id: true,
        codigo: true,
        linea: true,
        descripcion: true,
        presentacion: true,
        precioCompra: true,
        precioVenta: true,
      },
      orderBy: [{ linea: 'asc' }, { codigo: 'asc' }],
    });

    const items = productos.map((producto) => {
      const precioCompra = Number(producto.precioCompra);
      const precioVenta = Number(producto.precioVenta);

      return {
        productId: producto.id,
        productCode: producto.codigo,
        productName: buildNombreProducto(
          producto.linea,
          producto.descripcion,
          producto.presentacion,
        ),
        precioCompra,
        precioVenta,
        marginPercent: calcCatalogMarginPercent(precioCompra, precioVenta),
      };
    });

    const eligibleCount = items.filter(
      (item) => item.marginPercent !== null,
    ).length;

    return {
      averageMarginPercent: averageCatalogMarginPercent(
        items.map((item) => item.marginPercent),
      ),
      productCount: items.length,
      eligibleCount,
      items,
    };
  }

  private async getMonthlyOrders(ventaWhere: Prisma.VentaWhereInput) {
    const ventas = await this.prisma.venta.findMany({
      where: ventaWhere,
      select: {
        id: true,
        fecha: true,
        total: true,
        cliente: { select: { razonSocial: true } },
        ubicacionOrigen: { select: { nombre: true } },
      },
      orderBy: [{ fecha: 'desc' }, { createdAt: 'desc' }],
    });

    const items = ventas.map((venta) => ({
      orderId: venta.id,
      date: this.formatDateKey(venta.fecha),
      clientName: venta.cliente.razonSocial,
      locationName: venta.ubicacionOrigen.nombre,
      total: Number(venta.total),
    }));

    return {
      count: items.length,
      items,
    };
  }

  /**
   * Métricas financieras de un mes calendario cerrado (ventas, ganancia, deudas).
   * Usado para persistir el historial mensual.
   */
  async getMonthlyFinancialSummary(
    mes: number,
    anio: number,
  ): Promise<MonthlyFinancialSummary> {
    const period = resolvePeriod(mes, anio);
    const ventaWhere = buildVentaWhere(period);

    const [grossProfit, accountsReceivable] = await Promise.all([
      this.grossProfitService.calculateGrossProfit(ventaWhere),
      this.getAccountsReceivable(),
    ]);

    return {
      ventasTotal: grossProfit.salesTotal,
      gananciaBruta: grossProfit.grossProfit,
      cuentasPorCobrar: accountsReceivable,
    };
  }

  private buildCompraWhere(period: PeriodRange): Prisma.CompraWhereInput {
    return {
      estado: EstadoCompra.RECIBIDA,
      fechaRecepcion: { gte: period.desde, lte: period.hasta },
    };
  }

  private async getVentaMetrics(
    ventaWhere: Prisma.VentaWhereInput,
    period: PeriodRange,
  ) {
    const [aggregate, porFecha, historicas] = await Promise.all([
      this.prisma.venta.aggregate({
        where: ventaWhere,
        _sum: { total: true },
        _count: true,
      }),
      this.prisma.venta.groupBy({
        by: ['fecha'],
        where: ventaWhere,
        _sum: { total: true },
        _count: true,
        orderBy: { fecha: 'asc' },
      }),
      this.grossProfitService.getHistoricasSalesInRange(
        period.desde,
        period.hasta,
      ),
    ]);

    const totalsByDay = new Map<
      string,
      { total: number; orders: number }
    >();

    for (const row of porFecha) {
      const key = this.formatDateKey(row.fecha);
      totalsByDay.set(key, {
        total: Number(row._sum.total ?? 0),
        orders: row._count,
      });
    }

    for (const [key, values] of historicas.byDay) {
      const existing = totalsByDay.get(key) ?? { total: 0, orders: 0 };
      existing.total += values.total;
      existing.orders += values.count;
      totalsByDay.set(key, existing);
    }

    const salesByDay: SalesByDayItem[] = [];

    for (let day = 1; day <= period.daysInMonth; day += 1) {
      const date = new Date(Date.UTC(period.anio, period.mes - 1, day));
      const dateKey = this.formatDateKey(date);
      const values = totalsByDay.get(dateKey) ?? { total: 0, orders: 0 };

      salesByDay.push({
        date: dateKey,
        day,
        total: this.roundMoney(values.total),
        orders: values.orders,
      });
    }

    return {
      salesCurrentMonth: this.roundMoney(
        Number(aggregate._sum.total ?? 0) + historicas.salesTotal,
      ),
      ordersCurrentMonth: aggregate._count + historicas.count,
      salesByDay,
    };
  }

  private async getDetallesMes(
    ventaWhere: Prisma.VentaWhereInput,
    period: PeriodRange,
  ): Promise<DetalleMesRow[]> {
    const [detallesVenta, detallesHistoricas] = await Promise.all([
      this.prisma.ventaDetalle.findMany({
        where: {
          venta: ventaWhere,
          tipoLinea: TipoLineaDetalle.MERCADERIA,
        },
        select: {
          productoId: true,
          cantidad: true,
          subtotal: true,
          producto: {
            select: {
              codigo: true,
              linea: true,
              descripcion: true,
              presentacion: true,
              precioCompra: true,
              categoriaId: true,
              categoria: {
                select: { id: true, nombre: true },
              },
            },
          },
        },
      }),
      this.prisma.compraDetalle.findMany({
        where: {
          tipoLinea: TipoLineaDetalle.MERCADERIA,
          compra: {
            esHistorica: true,
            estado: EstadoCompra.RECIBIDA,
            fechaRecepcion: { gte: period.desde, lte: period.hasta },
          },
        },
        select: {
          productoId: true,
          cantidad: true,
          subtotal: true,
          producto: {
            select: {
              codigo: true,
              linea: true,
              descripcion: true,
              presentacion: true,
              precioCompra: true,
              categoriaId: true,
              categoria: {
                select: { id: true, nombre: true },
              },
            },
          },
        },
      }),
    ]);

    return [...detallesVenta, ...detallesHistoricas];
  }

  private aggregateDetallesMes(detalles: DetalleMesRow[]) {
    const productTotals = new Map<
      string,
      {
        productCode: string;
        productName: string;
        quantitySold: number;
        totalSold: number;
      }
    >();

    const categoryTotals = new Map<
      string,
      { categoryId: string | null; categoryName: string; total: number }
    >();

    let categorySalesTotal = 0;

    for (const detalle of detalles) {
      if (isCategoriaBotellas(detalle.producto.categoria?.nombre)) {
        continue;
      }

      const cantidad = Number(detalle.cantidad);
      const subtotal = Number(detalle.subtotal);
      categorySalesTotal += subtotal;

      const productName = buildNombreProducto(
        detalle.producto.linea,
        detalle.producto.descripcion,
        detalle.producto.presentacion,
      );

      const existingProduct = productTotals.get(detalle.productoId);
      if (existingProduct) {
        existingProduct.quantitySold += cantidad;
        existingProduct.totalSold += subtotal;
      } else {
        productTotals.set(detalle.productoId, {
          productCode: detalle.producto.codigo,
          productName,
          quantitySold: cantidad,
          totalSold: subtotal,
        });
      }

      const categoryKey = detalle.producto.categoriaId ?? '__sin_categoria__';
      const categoryName =
        detalle.producto.categoria?.nombre ?? 'Sin categoría';
      const existingCategory = categoryTotals.get(categoryKey);

      if (existingCategory) {
        existingCategory.total += subtotal;
      } else {
        categoryTotals.set(categoryKey, {
          categoryId: detalle.producto.categoriaId,
          categoryName,
          total: subtotal,
        });
      }
    }

    const topProducts: TopProductItem[] = [...productTotals.entries()]
      .sort((a, b) => b[1].quantitySold - a[1].quantitySold)
      .slice(0, 10)
      .map(([productId, product], index) => ({
        productId,
        productCode: product.productCode,
        productName: product.productName,
        quantitySold: product.quantitySold,
        totalSold: product.totalSold,
        rank: index + 1,
      }));

    const salesByCategory: SalesByCategoryItem[] = [...categoryTotals.values()]
      .sort((a, b) => b.total - a.total)
      .map((category) => ({
        categoryId: category.categoryId,
        categoryName: category.categoryName,
        total: category.total,
        percentage:
          categorySalesTotal > 0
            ? Math.round((category.total / categorySalesTotal) * 1000) / 10
            : 0,
      }));

    return {
      topProducts,
      salesByCategory,
    };
  }

  private async getAccountsReceivable(): Promise<number> {
    const result = await this.prisma.cliente.aggregate({
      where: {
        deletedAt: null,
        saldoCuentaCorriente: { gt: 0 },
      },
      _sum: { saldoCuentaCorriente: true },
    });

    return Number(result._sum.saldoCuentaCorriente ?? 0);
  }

  private async getStockMetrics() {
    const stockUmbral = this.configService.get<number>(
      'dashboard.stockUmbral',
      12,
    );

    const { stockValue: stockValueTotal, byProduct } =
      await this.calculateStockValue();

    const stockValueItems = await this.buildStockValueItems(byProduct);

    const stockGrouped = await this.prisma.movimientoStock.groupBy({
      by: ['productoId', 'ubicacionId'],
      _sum: { cantidad: true },
    });

    const lowStockByLocation = stockGrouped
      .map((item) => ({
        productId: item.productoId,
        ubicacionId: item.ubicacionId,
        quantity: Number(item._sum.cantidad ?? 0),
      }))
      .filter((item) => item.quantity > 0 && item.quantity < stockUmbral);

    const productoIds = [
      ...new Set(lowStockByLocation.map((item) => item.productId)),
    ];
    const ubicacionIds = [
      ...new Set(lowStockByLocation.map((item) => item.ubicacionId)),
    ];

    const [productos, ubicaciones] =
      lowStockByLocation.length > 0
        ? await Promise.all([
            this.prisma.producto.findMany({
              where: {
                id: { in: productoIds },
                deletedAt: null,
                activo: true,
              },
              select: {
                id: true,
                linea: true,
                descripcion: true,
                presentacion: true,
              },
            }),
            this.prisma.ubicacion.findMany({
              where: { id: { in: ubicacionIds }, deletedAt: null },
              select: { id: true, nombre: true },
            }),
          ])
        : [[], []];

    const productoMap = new Map(productos.map((producto) => [producto.id, producto]));
    const ubicacionMap = new Map(
      ubicaciones.map((ubicacion) => [ubicacion.id, ubicacion]),
    );

    const items = lowStockByLocation
      .map((item) => {
        const producto = productoMap.get(item.productId);
        const ubicacion = ubicacionMap.get(item.ubicacionId);

        if (!producto || !ubicacion) {
          return null;
        }

        return {
          productId: item.productId,
          ubicacionId: item.ubicacionId,
          ubicacionNombre: ubicacion.nombre,
          linea: producto.linea,
          descripcion: producto.descripcion,
          presentacion: producto.presentacion,
          quantity: item.quantity,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => {
        const byQuantity = a.quantity - b.quantity;
        if (byQuantity !== 0) {
          return byQuantity;
        }

        const byLinea = a.linea.localeCompare(b.linea);
        if (byLinea !== 0) {
          return byLinea;
        }

        return a.ubicacionNombre.localeCompare(b.ubicacionNombre);
      });

    const count = new Set(items.map((item) => item.productId)).size;

    return {
      stockValue: {
        total: this.roundMoney(stockValueTotal),
        items: stockValueItems,
      },
      lowStock: {
        count,
        threshold: stockUmbral,
        items,
      },
    };
  }

  /**
   * Calcula el valor total del inventario a partir de movimientos de stock
   * y costo promedio ponderado por producto.
   *
   * ## Fórmula
   *
   * **Stock actual** (por producto `p`):
   * ```
   * stockActual(p) = Σ movimientoStock.cantidad
   * ```
   * El saldo se obtiene sumando todos los movimientos (compras, ventas,
   * ajustes e inventarios). No existe una columna de stock manual.
   *
   * **Costo promedio ponderado** (por producto `p`):
   * ```
   * costoPromedio(p) = costo acumulado de compras recibidas / cantidad acumulada
   * ```
   * Los subtotales de línea se ajustan con descuentos/créditos de cabecera de la
   * compra (misma lógica que el CPV). Solo compras `RECIBIDA`.
   * Si no hay historial, se usa `precioCompra` del catálogo convertido a s/IVA.
   *
   * **Valor del stock** (total):
   * ```
   * valorStock = Σ [ stockActual(p) × costoPromedio(p) ]
   * ```
   * Solo productos activos con `stockActual(p) > 0`.
   */
  async calculateStockValue(): Promise<StockValueResult> {
    const stockGrouped = await this.prisma.movimientoStock.groupBy({
      by: ['productoId'],
      _sum: { cantidad: true },
    });

    if (stockGrouped.length === 0) {
      return { stockValue: 0, byProduct: [] };
    }

    const productoIds = stockGrouped.map((item) => item.productoId);

    const [purchaseHistory, productos] = await Promise.all([
      this.grossProfitService.getPurchaseHistoryForProducts(productoIds),
      this.prisma.producto.findMany({
        where: {
          id: { in: productoIds },
          deletedAt: null,
          activo: true,
        },
        select: {
          id: true,
          precioCompra: true,
          categoria: { select: { nombre: true } },
        },
      }),
    ]);

    const costAsOf = new Date();
    const byProduct: StockValueByProduct[] = [];
    let stockValue = 0;

    for (const item of stockGrouped) {
      const producto = productos.find((p) => p.id === item.productoId);
      if (!producto || isCategoriaBotellas(producto.categoria?.nombre)) {
        continue;
      }

      const stockActual = Number(item._sum.cantidad ?? 0);
      if (stockActual <= 0) {
        continue;
      }

      const history = purchaseHistory.get(item.productoId) ?? [];
      const averageCost = this.grossProfitService.getAverageCostAtDate(
        history,
        costAsOf,
        Number(producto.precioCompra),
      );
      const value = stockActual * averageCost;

      stockValue += value;
      byProduct.push({
        productId: item.productoId,
        stockActual,
        averageCost,
        value,
      });
    }

    return { stockValue, byProduct };
  }

  private async buildStockValueItems(
    byProduct: StockValueByProduct[],
  ): Promise<StockValueItem[]> {
    if (byProduct.length === 0) {
      return [];
    }

    const productoIds = byProduct.map((item) => item.productId);
    const productos = await this.prisma.producto.findMany({
      where: {
        id: { in: productoIds },
        deletedAt: null,
        activo: true,
      },
      select: {
        id: true,
        codigo: true,
        linea: true,
        descripcion: true,
        presentacion: true,
      },
    });

    const productoMap = new Map(productos.map((producto) => [producto.id, producto]));

    const items = byProduct
      .map((item) => {
        const producto = productoMap.get(item.productId);
        if (!producto) {
          return null;
        }

        return {
          productId: item.productId,
          productCode: producto.codigo,
          productName: buildNombreProducto(
            producto.linea,
            producto.descripcion,
            producto.presentacion,
          ),
          linea: producto.linea,
          descripcion: producto.descripcion,
          presentacion: producto.presentacion,
          stockActual: item.stockActual,
          averageCost: this.roundMoney(item.averageCost),
          value: this.roundMoney(item.value),
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => {
        const byValue = b.value - a.value;
        if (byValue !== 0) {
          return byValue;
        }

        return a.productName.localeCompare(b.productName);
      });

    return items;
  }

  /**
   * Rotación de stock del período.
   *
   * ```
   * Rotación = CPV del período / Inventario promedio
   * Inventario promedio = (Valor stock inicio período + Valor stock al cierre) / 2
   * ```
   *
   * El valor de inventario se calcula desde movimientos de stock y costo promedio
   * vigente en cada fecha de referencia.
   */
  async calculateStockRotation(
    period: PeriodRange,
    costOfGoodsSold: number,
  ): Promise<StockRotationKpi> {
    const levelThresholds = {
      high: this.configService.get<number>(
        'dashboard.stockRotationHigh',
        0.67,
      ),
      low: this.configService.get<number>(
        'dashboard.stockRotationLow',
        0.25,
      ),
    };

    const now = new Date();
    const periodEnd =
      toDateOnlyMs(now) <= toDateOnlyMs(period.hasta)
        ? now
        : period.hasta;

    const [inventoryStart, inventoryEnd] = await Promise.all([
      this.calculateInventoryValueBefore(period.desde),
      this.calculateInventoryValueAt(periodEnd),
    ]);

    const averageInventory = (inventoryStart + inventoryEnd) / 2;

    if (averageInventory <= 0 || costOfGoodsSold <= 0) {
      return {
        value: 0,
        level: 'none',
        levelLabel: 'Sin datos',
        costOfGoodsSold,
        averageInventory: this.roundMoney(averageInventory),
        levelThresholds,
      };
    }

    const value = this.roundRatio(costOfGoodsSold / averageInventory);
    const level = this.resolveStockRotationLevel(value);

    return {
      value,
      level,
      levelLabel: this.stockRotationLevelLabel(level),
      costOfGoodsSold,
      averageInventory: this.roundMoney(averageInventory),
      levelThresholds,
    };
  }

  private async calculateInventoryValueBefore(before: Date): Promise<number> {
    return this.calculateInventoryValue({ fecha: { lt: before } }, before);
  }

  private async calculateInventoryValueAt(at: Date): Promise<number> {
    const endOfDay = new Date(
      Date.UTC(
        at.getUTCFullYear(),
        at.getUTCMonth(),
        at.getUTCDate(),
        23,
        59,
        59,
        999,
      ),
    );

    return this.calculateInventoryValue({ fecha: { lte: endOfDay } }, at);
  }

  private async calculateInventoryValue(
    movementWhere: Prisma.MovimientoStockWhereInput,
    costAsOf: Date,
  ): Promise<number> {
    const stockGrouped = await this.prisma.movimientoStock.groupBy({
      by: ['productoId'],
      where: movementWhere,
      _sum: { cantidad: true },
    });

    if (stockGrouped.length === 0) {
      return 0;
    }

    const productoIds = stockGrouped.map((item) => item.productoId);

    const [purchaseHistory, productos] = await Promise.all([
      this.grossProfitService.getPurchaseHistoryForProducts(productoIds),
      this.prisma.producto.findMany({
        where: {
          id: { in: productoIds },
          deletedAt: null,
          activo: true,
        },
        select: {
          id: true,
          precioCompra: true,
          categoria: { select: { nombre: true } },
        },
      }),
    ]);

    let totalValue = 0;

    for (const item of stockGrouped) {
      const producto = productos.find((p) => p.id === item.productoId);
      if (!producto || isCategoriaBotellas(producto.categoria?.nombre)) {
        continue;
      }

      const stockActual = Number(item._sum.cantidad ?? 0);
      if (stockActual <= 0) {
        continue;
      }

      const history = purchaseHistory.get(item.productoId) ?? [];
      const averageCost = this.grossProfitService.getAverageCostAtDate(
        history,
        costAsOf,
        Number(producto.precioCompra),
      );

      totalValue += stockActual * averageCost;
    }

    return this.roundMoney(totalValue);
  }

  private resolveStockRotationLevel(value: number): StockRotationLevel {
    const high = this.configService.get<number>(
      'dashboard.stockRotationHigh',
      0.67,
    );
    const low = this.configService.get<number>(
      'dashboard.stockRotationLow',
      0.25,
    );

    if (value >= high) {
      return 'high';
    }

    if (value >= low) {
      return 'medium';
    }

    return 'low';
  }

  private stockRotationLevelLabel(level: StockRotationLevel): string {
    const labels: Record<StockRotationLevel, string> = {
      high: 'Rotación alta',
      medium: 'Rotación media',
      low: 'Rotación baja',
      none: 'Sin datos',
    };

    return labels[level];
  }

  private roundRatio(value: number): number {
    return Math.round(value * 100) / 100;
  }

  private async getOverdueCustomers(): Promise<OverdueCustomersKpi> {
    const diasCredito = this.configService.get<number>(
      'dashboard.diasCredito',
      30,
    );

    const fechaLimite = new Date();
    fechaLimite.setHours(0, 0, 0, 0);
    fechaLimite.setDate(fechaLimite.getDate() - diasCredito);

    const ventas = await this.prisma.venta.findMany({
      where: {
        estado: { in: VENTA_ESTADOS_VALIDOS },
        formaPago: FormaPagoVenta.CUENTA_CORRIENTE,
        estadoPago: { in: [EstadoPago.PENDIENTE, EstadoPago.PARCIAL] },
        fecha: { lt: fechaLimite },
      },
      select: {
        clienteId: true,
        total: true,
        cobranzasAplicadas: {
          select: { montoAplicado: true },
        },
      },
    });

    const balanceByClient = new Map<string, number>();

    for (const venta of ventas) {
      const montoPagado = venta.cobranzasAplicadas.reduce(
        (acc, aplicacion) => acc + Number(aplicacion.montoAplicado),
        0,
      );
      const saldoPendiente = Number(venta.total) - montoPagado;

      if (saldoPendiente > 0) {
        balanceByClient.set(
          venta.clienteId,
          (balanceByClient.get(venta.clienteId) ?? 0) + saldoPendiente,
        );
      }
    }

    const clientIds = Array.from(balanceByClient.keys());

    const clientes =
      clientIds.length > 0
        ? await this.prisma.cliente.findMany({
            where: {
              id: { in: clientIds },
              deletedAt: null,
            },
            select: { id: true, codigo: true, razonSocial: true },
          })
        : [];

    const items = clientes
      .map((cliente) => ({
        clientId: cliente.id,
        clientCode: cliente.codigo,
        clientName: cliente.razonSocial,
        overdueBalance: balanceByClient.get(cliente.id) ?? 0,
      }))
      .sort((a, b) => b.overdueBalance - a.overdueBalance);

    return {
      count: items.length,
      creditDays: diasCredito,
      items,
    };
  }

  private async getPurchasesMonth(
    compraWhere: Prisma.CompraWhereInput,
  ): Promise<PurchasesMonthKpi> {
    const compras = await this.prisma.compra.findMany({
      where: compraWhere,
      select: {
        id: true,
        fechaRecepcion: true,
        subtotal: true,
        total: true,
        creditoAplicado: true,
        proveedor: { select: { razonSocial: true } },
      },
      orderBy: [{ fechaRecepcion: 'desc' }, { createdAt: 'desc' }],
    });

    let subtotal = 0;
    let total = 0;
    let creditApplied = 0;

    const items = compras.map((compra) => {
      const compraSubtotal = Number(compra.subtotal);
      const compraTotal = Number(compra.total);
      const compraCredito = Number(compra.creditoAplicado);

      subtotal += compraSubtotal;
      total += compraTotal;
      creditApplied += compraCredito;

      return {
        purchaseId: compra.id,
        date: this.formatDateKey(compra.fechaRecepcion ?? new Date()),
        supplierName: compra.proveedor.razonSocial,
        total: compraTotal,
        creditApplied: compraCredito,
      };
    });

    return {
      count: items.length,
      subtotal: this.roundMoney(subtotal),
      total: this.roundMoney(total),
      creditApplied: this.roundMoney(creditApplied),
      items,
    };
  }

  private async getPurchasesByDay(
    compraWhere: Prisma.CompraWhereInput,
    period: PeriodRange,
  ): Promise<PurchasesByDayItem[]> {
    const porFecha = await this.prisma.compra.groupBy({
      by: ['fechaRecepcion'],
      where: compraWhere,
      _sum: { total: true },
      _count: true,
      orderBy: { fechaRecepcion: 'asc' },
    });

    const totalsByDay = new Map<
      string,
      { total: number; purchases: number }
    >();

    for (const row of porFecha) {
      if (!row.fechaRecepcion) {
        continue;
      }

      const key = this.formatDateKey(row.fechaRecepcion);
      totalsByDay.set(key, {
        total: Number(row._sum.total ?? 0),
        purchases: row._count,
      });
    }

    const purchasesByDay: PurchasesByDayItem[] = [];

    for (let day = 1; day <= period.daysInMonth; day += 1) {
      const date = new Date(Date.UTC(period.anio, period.mes - 1, day));
      const dateKey = this.formatDateKey(date);
      const values = totalsByDay.get(dateKey) ?? { total: 0, purchases: 0 };

      purchasesByDay.push({
        date: dateKey,
        day,
        total: values.total,
        purchases: values.purchases,
      });
    }

    return purchasesByDay;
  }

  private async getCollectionsThisMonth(
    period: PeriodRange,
  ): Promise<CollectionsMonthKpi> {
    const cobros = await this.prisma.cobranza.findMany({
      select: {
        fecha: true,
        fechaCobroCheque: true,
        medioPago: true,
        montoTotal: true,
      },
    });

    const enPeriodo = cobros.filter((cobro) =>
      isDateInPeriod(getFechaEfectivaCobranza(cobro), period),
    );

    return {
      total: enPeriodo.reduce((acc, cobro) => acc + Number(cobro.montoTotal), 0),
      count: enPeriodo.length,
    };
  }

  private async getSupplierCredit(): Promise<SupplierCreditKpi> {
    const proveedores = await this.prisma.proveedor.findMany({
      where: {
        deletedAt: null,
        activo: true,
        credito: { gt: 0 },
      },
      select: {
        id: true,
        codigo: true,
        razonSocial: true,
        credito: true,
      },
      orderBy: { credito: 'desc' },
    });

    const items = proveedores.map((proveedor) => ({
      supplierId: proveedor.id,
      supplierCode: proveedor.codigo,
      supplierName: proveedor.razonSocial,
      credit: Number(proveedor.credito),
    }));

    const total = items.reduce((acc, item) => acc + item.credit, 0);

    return {
      total: this.roundMoney(total),
      items,
    };
  }

  private async getAccountsPayable(): Promise<AccountsPayableKpi> {
    const diasCredito = this.configService.get<number>(
      'dashboard.diasCredito',
      30,
    );

    const proveedores = await this.prisma.proveedor.findMany({
      where: {
        deletedAt: null,
        saldoCuentaCorriente: { gt: 0 },
      },
      select: {
        id: true,
        codigo: true,
        razonSocial: true,
        saldoCuentaCorriente: true,
      },
      orderBy: { saldoCuentaCorriente: 'desc' },
    });

    const items = proveedores.map((proveedor) => ({
      supplierId: proveedor.id,
      supplierCode: proveedor.codigo,
      supplierName: proveedor.razonSocial,
      balance: Number(proveedor.saldoCuentaCorriente),
    }));

    const total = items.reduce((acc, item) => acc + item.balance, 0);

    const fechaLimite = new Date();
    fechaLimite.setHours(0, 0, 0, 0);
    fechaLimite.setDate(fechaLimite.getDate() - diasCredito);

    const comprasVencidas = await this.prisma.compra.findMany({
      where: {
        estado: EstadoCompra.RECIBIDA,
        OR: [
          { fechaRecepcion: { lt: fechaLimite } },
          { fechaRecepcion: null, fecha: { lt: fechaLimite } },
        ],
        proveedor: {
          deletedAt: null,
          saldoCuentaCorriente: { gt: 0 },
        },
      },
      select: { proveedorId: true },
      distinct: ['proveedorId'],
    });

    const overdueSupplierIds = comprasVencidas.map(
      (compra) => compra.proveedorId,
    );
    const overdueProveedores =
      overdueSupplierIds.length > 0
        ? await this.prisma.proveedor.findMany({
            where: { id: { in: overdueSupplierIds }, deletedAt: null },
            select: {
              id: true,
              codigo: true,
              razonSocial: true,
              saldoCuentaCorriente: true,
            },
          })
        : [];

    const overdueItems = overdueProveedores
      .map((proveedor) => ({
        supplierId: proveedor.id,
        supplierCode: proveedor.codigo,
        supplierName: proveedor.razonSocial,
        balance: Number(proveedor.saldoCuentaCorriente),
      }))
      .filter((item) => item.balance > 0)
      .sort((a, b) => b.balance - a.balance);

    const overdue = overdueItems.reduce((acc, item) => acc + item.balance, 0);

    return {
      total: this.roundMoney(total),
      overdue: this.roundMoney(overdue),
      items,
      overdueItems,
    };
  }

  private async getCreditNotesThisMonth(
    period: PeriodRange,
  ): Promise<CreditNotesMonthKpi> {
    const result = await this.prisma.notaCreditoProveedor.aggregate({
      where: {
        estado: EstadoNotaCreditoProveedor.CONFIRMADA,
        fecha: { gte: period.desde, lte: period.hasta },
      },
      _sum: { subtotal: true },
      _count: true,
    });

    return {
      count: result._count,
      subtotal: Number(result._sum.subtotal ?? 0),
    };
  }

  private async getSalesByLocation(
    ventaWhere: Prisma.VentaWhereInput,
  ): Promise<SalesByLocationItem[]> {
    const porUbicacion = await this.prisma.venta.groupBy({
      by: ['ubicacionOrigenId'],
      where: ventaWhere,
      _sum: { total: true },
      _count: true,
    });

    if (porUbicacion.length === 0) {
      return [];
    }

    const ubicacionIds = porUbicacion.map((row) => row.ubicacionOrigenId);
    const ubicaciones = await this.prisma.ubicacion.findMany({
      where: { id: { in: ubicacionIds }, deletedAt: null },
      select: { id: true, nombre: true },
    });

    const ubicacionMap = new Map(
      ubicaciones.map((ubicacion) => [ubicacion.id, ubicacion.nombre]),
    );

    const items = porUbicacion
      .map((row) => ({
        locationId: row.ubicacionOrigenId,
        locationName:
          ubicacionMap.get(row.ubicacionOrigenId) ?? 'Sin ubicación',
        total: Number(row._sum.total ?? 0),
        orders: row._count,
        percentage: 0,
      }))
      .sort((a, b) => b.total - a.total);

    const salesTotal = items.reduce((acc, item) => acc + item.total, 0);

    return items.map((item) => ({
      ...item,
      percentage:
        salesTotal > 0
          ? this.roundRatio((item.total / salesTotal) * 100)
          : 0,
    }));
  }

  private async getSalesByPaymentMethod(
    ventaWhere: Prisma.VentaWhereInput,
  ): Promise<SalesByPaymentMethodItem[]> {
    const porFormaPago = await this.prisma.venta.groupBy({
      by: ['formaPago'],
      where: {
        ...ventaWhere,
        formaPago: { not: null },
      },
      _sum: { total: true },
      _count: true,
    });

    const items = porFormaPago
      .filter((row) => row.formaPago !== null)
      .map((row) => ({
        paymentMethod: row.formaPago!,
        paymentMethodLabel: FORMA_PAGO_LABELS[row.formaPago!],
        total: Number(row._sum.total ?? 0),
        orders: row._count,
        percentage: 0,
      }))
      .sort((a, b) => b.total - a.total);

    const salesTotal = items.reduce((acc, item) => acc + item.total, 0);

    return items.map((item) => ({
      ...item,
      percentage:
        salesTotal > 0
          ? this.roundRatio((item.total / salesTotal) * 100)
          : 0,
    }));
  }

  private async getTopSuppliers(
    compraWhere: Prisma.CompraWhereInput,
  ): Promise<TopSupplierItem[]> {
    const compras = await this.prisma.compra.findMany({
      where: compraWhere,
      select: {
        total: true,
        proveedorId: true,
        proveedor: { select: { codigo: true, razonSocial: true } },
      },
    });

    const totalsBySupplier = new Map<
      string,
      { supplierCode: string; supplierName: string; total: number }
    >();

    for (const compra of compras) {
      const existing = totalsBySupplier.get(compra.proveedorId);

      if (existing) {
        existing.total += Number(compra.total);
      } else {
        totalsBySupplier.set(compra.proveedorId, {
          supplierCode: compra.proveedor.codigo,
          supplierName: compra.proveedor.razonSocial,
          total: Number(compra.total),
        });
      }
    }

    return [...totalsBySupplier.entries()]
      .map(([supplierId, supplier]) => ({
        supplierId,
        supplierCode: supplier.supplierCode,
        supplierName: supplier.supplierName,
        total: this.roundMoney(supplier.total),
      }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 10);
  }

  private async getStockByLocation(): Promise<StockByLocationItem[]> {
    const stockGrouped = await this.prisma.movimientoStock.groupBy({
      by: ['productoId', 'ubicacionId'],
      _sum: { cantidad: true },
    });

    if (stockGrouped.length === 0) {
      return [];
    }

    const productoIds = [...new Set(stockGrouped.map((item) => item.productoId))];
    const ubicacionIds = [
      ...new Set(stockGrouped.map((item) => item.ubicacionId)),
    ];

    const [purchaseHistory, productos, ubicaciones] = await Promise.all([
      this.grossProfitService.getPurchaseHistoryForProducts(productoIds),
      this.prisma.producto.findMany({
        where: {
          id: { in: productoIds },
          deletedAt: null,
          activo: true,
        },
        select: {
          id: true,
          precioCompra: true,
          categoria: { select: { nombre: true } },
        },
      }),
      this.prisma.ubicacion.findMany({
        where: { id: { in: ubicacionIds }, deletedAt: null },
        select: { id: true, nombre: true },
      }),
    ]);

    const costAsOf = new Date();
    const ubicacionMap = new Map(
      ubicaciones.map((ubicacion) => [ubicacion.id, ubicacion.nombre]),
    );

    const valueByLocation = new Map<string, number>();

    for (const item of stockGrouped) {
      const producto = productos.find((p) => p.id === item.productoId);
      if (!producto || isCategoriaBotellas(producto.categoria?.nombre)) {
        continue;
      }

      const stockActual = Number(item._sum.cantidad ?? 0);
      if (stockActual <= 0) {
        continue;
      }

      const history = purchaseHistory.get(item.productoId) ?? [];
      const averageCost = this.grossProfitService.getAverageCostAtDate(
        history,
        costAsOf,
        Number(producto.precioCompra),
      );
      const value = stockActual * averageCost;

      valueByLocation.set(
        item.ubicacionId,
        (valueByLocation.get(item.ubicacionId) ?? 0) + value,
      );
    }

    const items = [...valueByLocation.entries()]
      .map(([locationId, value]) => ({
        locationId,
        locationName: ubicacionMap.get(locationId) ?? 'Sin ubicación',
        value: this.roundMoney(value),
        percentage: 0,
      }))
      .sort((a, b) => b.value - a.value);

    const totalValue = items.reduce((acc, item) => acc + item.value, 0);

    return items.map((item) => ({
      ...item,
      percentage:
        totalValue > 0 ? this.roundRatio((item.value / totalValue) * 100) : 0,
    }));
  }

  private async getMonthlyHistory(
    period: PeriodRange,
  ): Promise<MonthlyHistoryItem[]> {
    const monthsToShow = 12;
    const anchor = new Date(Date.UTC(period.anio, period.mes - 1, 1));
    const monthRanges: { mes: number; anio: number; desde: Date; hasta: Date }[] =
      [];

    for (let offset = monthsToShow - 1; offset >= 0; offset -= 1) {
      const date = new Date(anchor);
      date.setUTCMonth(date.getUTCMonth() - offset);
      const mes = date.getUTCMonth() + 1;
      const anio = date.getUTCFullYear();
      const desde = new Date(Date.UTC(anio, mes - 1, 1));
      const hasta = new Date(Date.UTC(anio, mes, 0));

      monthRanges.push({ mes, anio, desde, hasta });
    }

    const snapshots = await this.prisma.resumenMensual.findMany({
      where: {
        OR: monthRanges.map((range) => ({ mes: range.mes, anio: range.anio })),
      },
    });

    const snapshotMap = new Map(
      snapshots.map((snapshot) => [
        `${snapshot.anio}-${snapshot.mes}`,
        snapshot,
      ]),
    );

    const history: MonthlyHistoryItem[] = [];

    for (const range of monthRanges) {
      const isCurrentMonth =
        range.mes === period.mes && range.anio === period.anio;
      const key = `${range.anio}-${range.mes}`;
      const snapshot = snapshotMap.get(key);

      if (isCurrentMonth) {
        const ventaWhere = buildVentaWhere({
          ...period,
          desde: range.desde,
          hasta: range.hasta,
        });
        const [grossProfit, accountsReceivable] = await Promise.all([
          this.grossProfitService.calculateGrossProfit(ventaWhere),
          this.getAccountsReceivable(),
        ]);

        history.push({
          mes: range.mes,
          anio: range.anio,
          label: this.formatMonthLabel(range.mes, range.anio),
          salesTotal: grossProfit.salesTotal,
          grossProfit: grossProfit.grossProfit,
          accountsReceivable,
          isCurrentMonth: true,
        });
        continue;
      }

      if (snapshot) {
        const historicas = await this.grossProfitService.getHistoricasSalesInRange(
          range.desde,
          range.hasta,
        );

        history.push({
          mes: range.mes,
          anio: range.anio,
          label: this.formatMonthLabel(range.mes, range.anio),
          salesTotal: this.roundMoney(
            Number(snapshot.ventasTotal) + historicas.salesTotal,
          ),
          grossProfit: this.roundMoney(
            Number(snapshot.gananciaBruta) + historicas.grossProfit,
          ),
          accountsReceivable: Number(snapshot.cuentasPorCobrar),
          isCurrentMonth: false,
        });
        continue;
      }

      const ventaWhere = {
        fecha: { gte: range.desde, lte: range.hasta },
        estado: { in: VENTA_ESTADOS_VALIDOS },
      };
      const grossProfit = await this.grossProfitService.calculateGrossProfit(ventaWhere);

      history.push({
        mes: range.mes,
        anio: range.anio,
        label: this.formatMonthLabel(range.mes, range.anio),
        salesTotal: grossProfit.salesTotal,
        grossProfit: grossProfit.grossProfit,
        accountsReceivable: 0,
        isCurrentMonth: false,
      });
    }

    return history;
  }

  private async getPeriodComparison(
    period: PeriodRange,
    salesTotal: number,
    grossProfit: number,
    accountsReceivable: number,
  ): Promise<PeriodComparison> {
    const previousAnchor = new Date(
      Date.UTC(period.anio, period.mes - 1, 1),
    );
    previousAnchor.setUTCMonth(previousAnchor.getUTCMonth() - 1);

    const previousMes = previousAnchor.getUTCMonth() + 1;
    const previousAnio = previousAnchor.getUTCFullYear();

    const snapshot = await this.prisma.resumenMensual.findUnique({
      where: { mes_anio: { mes: previousMes, anio: previousAnio } },
    });

    if (!snapshot) {
      const previousPeriod = resolvePeriod(previousMes, previousAnio);
      const ventaWhere = buildVentaWhere(previousPeriod);
      const previousGrossProfit =
        await this.grossProfitService.calculateGrossProfit(ventaWhere);

      return {
        previousMes,
        previousAnio,
        salesChangePercent: this.calcChangePercent(
          salesTotal,
          previousGrossProfit.salesTotal,
        ),
        profitChangePercent: this.calcChangePercent(
          grossProfit,
          previousGrossProfit.grossProfit,
        ),
        accountsReceivableChangePercent: null,
      };
    }

    const previousPeriod = resolvePeriod(previousMes, previousAnio);
    const historicasPrevias =
      await this.grossProfitService.getHistoricasSalesInRange(
        previousPeriod.desde,
        previousPeriod.hasta,
      );

    return {
      previousMes,
      previousAnio,
      salesChangePercent: this.calcChangePercent(
        salesTotal,
        this.roundMoney(Number(snapshot.ventasTotal) + historicasPrevias.salesTotal),
      ),
      profitChangePercent: this.calcChangePercent(
        grossProfit,
        this.roundMoney(
          Number(snapshot.gananciaBruta) + historicasPrevias.grossProfit,
        ),
      ),
      accountsReceivableChangePercent: this.calcChangePercent(
        accountsReceivable,
        Number(snapshot.cuentasPorCobrar),
      ),
    };
  }

  private calcChangePercent(current: number, previous: number): number | null {
    if (previous === 0) {
      return current > 0 ? 100 : null;
    }

    return this.roundRatio(((current - previous) / previous) * 100);
  }

  private formatMonthLabel(mes: number, anio: number): string {
    const date = new Date(Date.UTC(anio, mes - 1, 1));
    return new Intl.DateTimeFormat('es-AR', {
      month: 'short',
      year: '2-digit',
      timeZone: 'UTC',
    }).format(date);
  }

  private roundMoney(value: number): number {
    return Math.round(value * 100) / 100;
  }

  private formatDateKey(date: Date): string {
    return date.toISOString().slice(0, 10);
  }

  /** Contexto para el resumen diario de alertas por email. */
  async getAlertDigestContext() {
    const [stockMetrics, overdueCustomers, accountsPayable, accountsReceivable] =
      await Promise.all([
        this.getStockMetrics(),
        this.getOverdueCustomers(),
        this.getAccountsPayable(),
        this.getAccountsReceivable(),
      ]);

    return {
      lowStock: stockMetrics.lowStock,
      overdueCustomers,
      accountsPayable,
      accountsReceivable,
    };
  }
}
