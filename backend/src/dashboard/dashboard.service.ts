import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  EstadoCompra,
  EstadoPago,
  EstadoVenta,
  FormaPagoVenta,
  Prisma,
  TipoLineaDetalle,
} from '../generated/prisma/client';
import { isCategoriaBotellas } from '../categorias/categoria.constants';
import { buildNombreProducto } from '../productos/producto.constants';
import { PrismaService } from '../prisma/prisma.service';
import {
  DashboardResponse,
  GrossProfitResult,
  MonthlyFinancialSummary,
  SalesByCategoryItem,
  SalesByDayItem,
  StockValueItem,
  StockValueByProduct,
  StockValueResult,
  StockRotationKpi,
  StockRotationLevel,
  LowStockKpi,
  OverdueCustomersKpi,
  TopProductItem,
} from './dashboard.types';

const VENTA_ESTADOS_VALIDOS: EstadoVenta[] = [
  EstadoVenta.CONFIRMADA,
  EstadoVenta.DESPACHADA,
  EstadoVenta.ENTREGADA,
];

interface PeriodRange {
  mes: number;
  anio: number;
  desde: Date;
  hasta: Date;
  daysInMonth: number;
}

/** Costo promedio acumulado hasta una fecha de recepción. */
interface PurchaseCumulativePoint {
  fechaMs: number;
  cantidadAcumulada: number;
  costoAcumulado: number;
}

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

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  async getDashboard(mes?: number, anio?: number): Promise<DashboardResponse> {
    const period = this.resolvePeriod(mes, anio);
    const ventaWhere = this.buildVentaWhere(period);

    const [
      ventaMetrics,
      detallesMes,
      grossProfit,
      accountsReceivable,
      stockMetrics,
      overdueCustomers,
      monthlyOrders,
    ] = await Promise.all([
      this.getVentaMetrics(ventaWhere, period),
      this.getDetallesMes(ventaWhere),
      this.calculateGrossProfit(ventaWhere),
      this.getAccountsReceivable(),
      this.getStockMetrics(),
      this.getOverdueCustomers(),
      this.getMonthlyOrders(ventaWhere),
    ]);

    const { topProducts, salesByCategory } =
      this.aggregateDetallesMes(detallesMes);

    const stockRotation = await this.calculateStockRotation(
      period,
      grossProfit.costOfGoodsSold,
    );

    return {
      salesCurrentMonth: ventaMetrics.salesCurrentMonth,
      salesByDay: ventaMetrics.salesByDay,
      profitCurrentMonth: grossProfit.grossProfit,
      accountsReceivable,
      stockValue: stockMetrics.stockValue,
      lowStock: stockMetrics.lowStock,
      overdueCustomers,
      monthlyOrders,
      stockRotation,
      topProducts,
      salesByCategory,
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
    const period = this.resolvePeriod(mes, anio);
    const ventaWhere = this.buildVentaWhere(period);

    const [grossProfit, accountsReceivable] = await Promise.all([
      this.calculateGrossProfit(ventaWhere),
      this.getAccountsReceivable(),
    ]);

    return {
      ventasTotal: grossProfit.salesTotal,
      gananciaBruta: grossProfit.grossProfit,
      cuentasPorCobrar: accountsReceivable,
    };
  }

  private resolvePeriod(mes?: number, anio?: number): PeriodRange {
    const now = new Date();
    const resolvedMes = mes ?? now.getMonth() + 1;
    const resolvedAnio = anio ?? now.getFullYear();
    const desde = new Date(Date.UTC(resolvedAnio, resolvedMes - 1, 1));
    const hasta = new Date(Date.UTC(resolvedAnio, resolvedMes, 0));
    const daysInMonth = hasta.getUTCDate();

    return {
      mes: resolvedMes,
      anio: resolvedAnio,
      desde,
      hasta,
      daysInMonth,
    };
  }

  private buildVentaWhere(period: PeriodRange): Prisma.VentaWhereInput {
    return {
      fecha: { gte: period.desde, lte: period.hasta },
      estado: { in: VENTA_ESTADOS_VALIDOS },
    };
  }

  private async getVentaMetrics(
    ventaWhere: Prisma.VentaWhereInput,
    period: PeriodRange,
  ) {
    const [aggregate, porFecha] = await Promise.all([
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

    const salesByDay: SalesByDayItem[] = [];

    for (let day = 1; day <= period.daysInMonth; day += 1) {
      const date = new Date(Date.UTC(period.anio, period.mes - 1, day));
      const dateKey = this.formatDateKey(date);
      const values = totalsByDay.get(dateKey) ?? { total: 0, orders: 0 };

      salesByDay.push({
        date: dateKey,
        day,
        total: values.total,
        orders: values.orders,
      });
    }

    return {
      salesCurrentMonth: Number(aggregate._sum.total ?? 0),
      ordersCurrentMonth: aggregate._count,
      salesByDay,
    };
  }

  private async getDetallesMes(
    ventaWhere: Prisma.VentaWhereInput,
  ): Promise<DetalleMesRow[]> {
    return this.prisma.ventaDetalle.findMany({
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
    });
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

  /**
   * Calcula la ganancia bruta de un período de ventas.
   *
   * ## Fórmula
   *
   * ```
   * Ganancia Bruta = Suma ventas del período − Costo de productos vendidos (CPV)
   *
   * Suma ventas = Σ venta.total   (incluye descuentos de cabecera)
   *
   * CPV = Σ [ cantidadVendida × costoPromedio(p, fechaVenta) ]
   *
   * costoPromedio(p, T) = Σ compraDetalle.subtotal | fechaRecepción ≤ T
   *                       ─────────────────────────────────────────────
   *                       Σ compraDetalle.cantidad | fechaRecepción ≤ T
   * ```
   * Solo compras en estado `RECIBIDA`. Es el costo promedio ponderado **vigente**
   * al momento de cada venta (promedio móvil por ingresos de compra, sin FIFO).
   *
   * ## Precisión — limitaciones conocidas
   *
   * 1. **Sin costo congelado en `VentaDetalle`**: el CPV se reconstruye desde
   *    compras históricas; no refleja el costo exacto si el dato no estaba en el
   *    sistema al confirmar la venta.
   * 2. **Fallback `precioCompra`**: ventas anteriores a la primera compra
   *    recibida usan el precio de compra **actual** del catálogo, no el de esa fecha.
   * 3. **Compras manuales de stock** (`MovimientoStock` tipo COMPRA sin `Compra`)
   *    no actualizan el costo promedio; solo entran compras formales recibidas.
   * 4. **Descuentos de cabecera**: la suma de ventas usa `venta.total` (neto), pero
   *    el CPV se calcula sobre cantidades vendidas al costo unitario; la ganancia
   *    absorbe descuentos comerciales en el ingreso, no en el costo.
   * 5. **Redondeo**: montos `Decimal` se convierten a `number`; operaciones en
   *    coma flotante pueden generar diferencias de centavos en totales grandes.
   * 6. **Granularidad de fecha**: se compara solo la fecha (sin hora); una compra
   *    y una venta el mismo día se consideran simultáneas según el orden acumulado.
   */
  async calculateGrossProfit(
    ventaWhere: Prisma.VentaWhereInput,
  ): Promise<GrossProfitResult> {
    const [salesAggregate, detalles] = await Promise.all([
      this.prisma.venta.aggregate({
        where: ventaWhere,
        _sum: { total: true },
      }),
      this.prisma.ventaDetalle.findMany({
        where: {
          venta: ventaWhere,
          tipoLinea: TipoLineaDetalle.MERCADERIA,
        },
        select: {
          productoId: true,
          cantidad: true,
          venta: { select: { fecha: true } },
          producto: { select: { precioCompra: true } },
        },
      }),
    ]);

    const productoIds = [
      ...new Set(detalles.map((detalle) => detalle.productoId)),
    ];
    const purchaseHistory =
      await this.buildPurchaseCumulativeHistory(productoIds);

    let costOfGoodsSold = 0;

    for (const detalle of detalles) {
      const history = purchaseHistory.get(detalle.productoId) ?? [];
      const averageCost = this.getAverageCostAtDate(
        history,
        detalle.venta.fecha,
        Number(detalle.producto.precioCompra),
      );

      costOfGoodsSold += Number(detalle.cantidad) * averageCost;
    }

    const salesTotal = Number(salesAggregate._sum.total ?? 0);
    const grossProfit = salesTotal - costOfGoodsSold;

    return {
      grossProfit: this.roundMoney(grossProfit),
      salesTotal: this.roundMoney(salesTotal),
      costOfGoodsSold: this.roundMoney(costOfGoodsSold),
    };
  }

  /**
   * Construye, por producto, la serie acumulada de costo promedio según compras
   * recibidas ordenadas por `fechaRecepcion`.
   */
  private async buildPurchaseCumulativeHistory(
    productoIds: string[],
  ): Promise<Map<string, PurchaseCumulativePoint[]>> {
    const historyByProduct = new Map<string, PurchaseCumulativePoint[]>();

    if (productoIds.length === 0) {
      return historyByProduct;
    }

    const detalles = await this.prisma.compraDetalle.findMany({
      where: {
        productoId: { in: productoIds },
        tipoLinea: TipoLineaDetalle.MERCADERIA,
        compra: {
          estado: EstadoCompra.RECIBIDA,
          fechaRecepcion: { not: null },
        },
      },
      select: {
        productoId: true,
        cantidad: true,
        subtotal: true,
        compra: { select: { fechaRecepcion: true } },
      },
    });

    const totalsByProductDate = new Map<
      string,
      Map<number, { cantidad: number; subtotal: number }>
    >();

    for (const detalle of detalles) {
      const fechaRecepcion = detalle.compra.fechaRecepcion;
      if (!fechaRecepcion) {
        continue;
      }

      const fechaMs = this.toDateOnlyMs(fechaRecepcion);
      let byDate = totalsByProductDate.get(detalle.productoId);

      if (!byDate) {
        byDate = new Map();
        totalsByProductDate.set(detalle.productoId, byDate);
      }

      const existing = byDate.get(fechaMs) ?? { cantidad: 0, subtotal: 0 };
      existing.cantidad += Number(detalle.cantidad);
      existing.subtotal += Number(detalle.subtotal);
      byDate.set(fechaMs, existing);
    }

    for (const [productoId, byDate] of totalsByProductDate) {
      const sortedDates = [...byDate.keys()].sort((a, b) => a - b);
      const points: PurchaseCumulativePoint[] = [];
      let cantidadAcumulada = 0;
      let costoAcumulado = 0;

      for (const fechaMs of sortedDates) {
        const dayTotals = byDate.get(fechaMs)!;
        cantidadAcumulada += dayTotals.cantidad;
        costoAcumulado += dayTotals.subtotal;

        points.push({
          fechaMs,
          cantidadAcumulada,
          costoAcumulado,
        });
      }

      historyByProduct.set(productoId, points);
    }

    return historyByProduct;
  }

  /**
   * Obtiene el costo promedio ponderado vigente en la fecha de la venta.
   */
  private getAverageCostAtDate(
    history: PurchaseCumulativePoint[],
    saleDate: Date,
    fallbackCost: number,
  ): number {
    const saleMs = this.toDateOnlyMs(saleDate);
    let lastPoint: PurchaseCumulativePoint | null = null;

    for (const point of history) {
      if (point.fechaMs <= saleMs && point.cantidadAcumulada > 0) {
        lastPoint = point;
        continue;
      }

      if (point.fechaMs > saleMs) {
        break;
      }
    }

    if (lastPoint) {
      return lastPoint.costoAcumulado / lastPoint.cantidadAcumulada;
    }

    return fallbackCost;
  }

  private toDateOnlyMs(date: Date): number {
    return Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate(),
    );
  }

  private roundMoney(value: number): number {
    return Math.round(value * 100) / 100;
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
   * costoPromedio(p) = Σ (cantidadᵢ × precioUnitarioᵢ) / Σ cantidadᵢ
   *                    = Σ compraDetalle.subtotal / Σ compraDetalle.cantidad
   * ```
   * Solo se consideran líneas de compras en estado `RECIBIDA`.
   * Si el producto no tiene compras recibidas, se usa `Producto.precioCompra`
   * como costo de referencia.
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

    const [costGrouped, productos] = await Promise.all([
      this.prisma.compraDetalle.groupBy({
        by: ['productoId'],
        where: {
          productoId: { in: productoIds },
          tipoLinea: TipoLineaDetalle.MERCADERIA,
          compra: { estado: EstadoCompra.RECIBIDA },
        },
        _sum: { cantidad: true, subtotal: true },
      }),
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

    const averageCostByProduct = this.buildAverageCostMap(
      costGrouped,
      productos,
    );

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

      const averageCost =
        averageCostByProduct.get(item.productoId) ??
        Number(producto.precioCompra);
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
   * Arma el mapa de costo promedio ponderado por producto a partir de
   * compras recibidas. Productos sin compras no se incluyen (fallback en
   * `calculateStockValue` con `precioCompra`).
   */
  private buildAverageCostMap(
    costGrouped: {
      productoId: string;
      _sum: { cantidad: Prisma.Decimal | null; subtotal: Prisma.Decimal | null };
    }[],
    productos: { id: string; precioCompra: Prisma.Decimal }[],
  ): Map<string, number> {
    const fallbackByProduct = new Map(
      productos.map((producto) => [producto.id, Number(producto.precioCompra)]),
    );

    const averageCostByProduct = new Map<string, number>();

    for (const row of costGrouped) {
      const totalCantidad = Number(row._sum.cantidad ?? 0);
      const totalSubtotal = Number(row._sum.subtotal ?? 0);

      if (totalCantidad > 0) {
        averageCostByProduct.set(
          row.productoId,
          totalSubtotal / totalCantidad,
        );
      } else {
        const fallback = fallbackByProduct.get(row.productoId);
        if (fallback !== undefined) {
          averageCostByProduct.set(row.productoId, fallback);
        }
      }
    }

    return averageCostByProduct;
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
      this.toDateOnlyMs(now) <= this.toDateOnlyMs(period.hasta)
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
      this.buildPurchaseCumulativeHistory(productoIds),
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
      const averageCost = this.getAverageCostAtDate(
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

  private formatDateKey(date: Date): string {
    return date.toISOString().slice(0, 10);
  }
}
