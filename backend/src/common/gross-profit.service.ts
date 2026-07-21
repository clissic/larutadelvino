import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  EstadoCompra,
  Prisma,
  TipoLineaDetalle,
} from '../generated/prisma/client';
import {
  costoUnitarioCatalogoSinIva,
  subtotalLineaNeto,
} from './impuestos.utils';
import { PrismaService } from '../prisma/prisma.service';
import type {
  GrossProfitResult,
  HistoricasSalesInRange,
  PurchaseCumulativePoint,
} from './gross-profit.types';
import { toDateOnlyMs } from './period.utils';

const TIPOS_SUBTOTAL_POSITIVO_COMPRA: TipoLineaDetalle[] = [
  TipoLineaDetalle.MERCADERIA,
  TipoLineaDetalle.ENVASE_COMPRADO,
  TipoLineaDetalle.ENVASE_VENDIDO,
];

@Injectable()
export class GrossProfitService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  getCatalogUnitCostSinIva(precioCompraConIva: number): number {
    const iva = this.configService.get<number>('impuestos.iva', 22);

    return costoUnitarioCatalogoSinIva(precioCompraConIva, iva);
  }

  /**
   * Compras históricas en el rango: se tratan como vendidas en efectivo el mismo
   * día (`fechaRecepcion`), a `precioVenta` de catálogo, para KPIs y gráficas.
   */
  async getHistoricasSalesInRange(
    desde: Date,
    hasta: Date,
  ): Promise<HistoricasSalesInRange> {
    const iva = this.configService.get<number>('impuestos.iva', 22);

    const compras = await this.prisma.compra.findMany({
      where: {
        esHistorica: true,
        estado: EstadoCompra.RECIBIDA,
        fechaRecepcion: { gte: desde, lte: hasta },
      },
      select: {
        id: true,
        subtotal: true,
        fechaRecepcion: true,
        detalles: {
          select: {
            tipoLinea: true,
            cantidad: true,
            subtotal: true,
            producto: {
              select: { precioVenta: true },
            },
          },
        },
      },
    });

    const byDay = new Map<string, { total: number; count: number }>();
    let salesTotal = 0;
    let merchandiseNetSales = 0;
    let costOfGoodsSold = 0;

    for (const compra of compras) {
      const positiveSum = compra.detalles
        .filter((detalle) =>
          TIPOS_SUBTOTAL_POSITIVO_COMPRA.includes(detalle.tipoLinea),
        )
        .reduce((acc, detalle) => acc + Number(detalle.subtotal), 0);
      const compraSubtotal = Number(compra.subtotal);

      let compraSalesConIva = 0;

      for (const detalle of compra.detalles) {
        if (detalle.tipoLinea !== TipoLineaDetalle.MERCADERIA) {
          continue;
        }

        const cantidad = Number(detalle.cantidad);
        const lineSubtotal = Number(detalle.subtotal);
        let adjustedCost = lineSubtotal;
        if (positiveSum > 0) {
          adjustedCost = lineSubtotal * (compraSubtotal / positiveSum);
        }

        const precioVentaConIva = Number(detalle.producto.precioVenta);
        const ventaNetaLinea = subtotalLineaNeto(
          cantidad,
          precioVentaConIva,
          iva,
        );
        const ventaConIvaLinea = this.roundMoney(cantidad * precioVentaConIva);

        merchandiseNetSales += ventaNetaLinea;
        costOfGoodsSold += adjustedCost;
        compraSalesConIva += ventaConIvaLinea;
      }

      salesTotal += compraSalesConIva;

      if (!compra.fechaRecepcion) {
        continue;
      }

      const key = this.formatDateKey(compra.fechaRecepcion);
      const existing = byDay.get(key) ?? { total: 0, count: 0 };
      existing.total += compraSalesConIva;
      existing.count += 1;
      byDay.set(key, existing);
    }

    const roundedMerchandise = this.roundMoney(merchandiseNetSales);
    const roundedCogs = this.roundMoney(costOfGoodsSold);

    return {
      salesTotal: this.roundMoney(salesTotal),
      merchandiseNetSales: roundedMerchandise,
      costOfGoodsSold: roundedCogs,
      grossProfit: this.roundMoney(roundedMerchandise - roundedCogs),
      count: compras.length,
      byDay,
    };
  }

  async calculateGrossProfit(
    ventaWhere: Prisma.VentaWhereInput,
  ): Promise<GrossProfitResult> {
    const ventas = await this.prisma.venta.findMany({
      where: ventaWhere,
      select: {
        subtotal: true,
        total: true,
        fecha: true,
        detalles: {
          select: {
            tipoLinea: true,
            productoId: true,
            cantidad: true,
            subtotal: true,
            producto: { select: { precioCompra: true } },
          },
        },
      },
    });

    const productoIds = new Set<string>();
    let invoicedTotal = 0;
    let merchandiseNetSales = 0;
    let costOfGoodsSold = 0;

    for (const venta of ventas) {
      invoicedTotal += Number(venta.total);

      let mercaderiaSubtotal = 0;
      let subtotalPositivo = 0;

      for (const detalle of venta.detalles) {
        const subtotal = Number(detalle.subtotal);

        if (detalle.tipoLinea === TipoLineaDetalle.MERCADERIA) {
          mercaderiaSubtotal += subtotal;
          subtotalPositivo += subtotal;
          productoIds.add(detalle.productoId);
        } else if (detalle.tipoLinea === TipoLineaDetalle.ENVASE_VENDIDO) {
          subtotalPositivo += subtotal;
        }
      }

      if (subtotalPositivo > 0 && mercaderiaSubtotal > 0) {
        merchandiseNetSales +=
          Number(venta.subtotal) * (mercaderiaSubtotal / subtotalPositivo);
      }
    }

    const purchaseHistory = await this.buildPurchaseCumulativeHistory([
      ...productoIds,
    ]);

    for (const venta of ventas) {
      for (const detalle of venta.detalles) {
        if (detalle.tipoLinea !== TipoLineaDetalle.MERCADERIA) {
          continue;
        }

        const history = purchaseHistory.get(detalle.productoId) ?? [];
        const averageCost = this.resolveAverageCostAtDate(
          history,
          venta.fecha,
          Number(detalle.producto.precioCompra),
        );

        costOfGoodsSold += Number(detalle.cantidad) * averageCost;
      }
    }

    const fechaRange = this.extractFechaRange(ventaWhere);
    if (fechaRange) {
      const historicas = await this.getHistoricasSalesInRange(
        fechaRange.gte,
        fechaRange.lte,
      );
      invoicedTotal += historicas.salesTotal;
      merchandiseNetSales += historicas.merchandiseNetSales;
      costOfGoodsSold += historicas.costOfGoodsSold;
    }

    const roundedMerchandiseNetSales = this.roundMoney(merchandiseNetSales);
    const roundedCostOfGoodsSold = this.roundMoney(costOfGoodsSold);

    return {
      grossProfit: this.roundMoney(
        roundedMerchandiseNetSales - roundedCostOfGoodsSold,
      ),
      salesTotal: this.roundMoney(invoicedTotal),
      merchandiseNetSales: roundedMerchandiseNetSales,
      costOfGoodsSold: roundedCostOfGoodsSold,
    };
  }

  private extractFechaRange(
    ventaWhere: Prisma.VentaWhereInput,
  ): { gte: Date; lte: Date } | null {
    const fecha = ventaWhere.fecha;
    if (!fecha || typeof fecha !== 'object' || Array.isArray(fecha)) {
      return null;
    }

    const gte = 'gte' in fecha ? fecha.gte : undefined;
    const lte = 'lte' in fecha ? fecha.lte : undefined;

    if (gte instanceof Date && lte instanceof Date) {
      return { gte, lte };
    }

    return null;
  }

  private formatDateKey(date: Date): string {
    return date.toISOString().slice(0, 10);
  }

  private async buildPurchaseCumulativeHistory(
    productoIds: string[],
  ): Promise<Map<string, PurchaseCumulativePoint[]>> {
    const historyByProduct = new Map<string, PurchaseCumulativePoint[]>();

    if (productoIds.length === 0) {
      return historyByProduct;
    }

    const detallesMercaderia = await this.prisma.compraDetalle.findMany({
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
        compraId: true,
        cantidad: true,
        subtotal: true,
        compra: { select: { fechaRecepcion: true, subtotal: true } },
      },
    });

    if (detallesMercaderia.length === 0) {
      return historyByProduct;
    }

    const compraIds = [
      ...new Set(detallesMercaderia.map((detalle) => detalle.compraId)),
    ];

    const detallesPorCompra = await this.prisma.compraDetalle.findMany({
      where: { compraId: { in: compraIds } },
      select: {
        compraId: true,
        tipoLinea: true,
        subtotal: true,
      },
    });

    const positiveSumByCompra = new Map<string, number>();
    const subtotalByCompra = new Map<string, number>();

    for (const detalle of detallesMercaderia) {
      if (!subtotalByCompra.has(detalle.compraId)) {
        subtotalByCompra.set(detalle.compraId, Number(detalle.compra.subtotal));
      }
    }

    for (const compraId of compraIds) {
      const lineas = detallesPorCompra.filter(
        (detalle) => detalle.compraId === compraId,
      );
      const positiveSum = lineas
        .filter((detalle) =>
          TIPOS_SUBTOTAL_POSITIVO_COMPRA.includes(detalle.tipoLinea),
        )
        .reduce((acc, detalle) => acc + Number(detalle.subtotal), 0);

      positiveSumByCompra.set(compraId, positiveSum);
    }

    const totalsByProductDate = new Map<
      string,
      Map<number, { cantidad: number; subtotal: number }>
    >();

    for (const detalle of detallesMercaderia) {
      const fechaRecepcion = detalle.compra.fechaRecepcion;
      if (!fechaRecepcion) {
        continue;
      }

      const fechaMs = toDateOnlyMs(fechaRecepcion);
      const positiveSum = positiveSumByCompra.get(detalle.compraId) ?? 0;
      const compraSubtotal = subtotalByCompra.get(detalle.compraId) ?? 0;
      const lineSubtotal = Number(detalle.subtotal);

      let adjustedSubtotal = lineSubtotal;
      if (positiveSum > 0) {
        adjustedSubtotal = lineSubtotal * (compraSubtotal / positiveSum);
      }

      let byDate = totalsByProductDate.get(detalle.productoId);

      if (!byDate) {
        byDate = new Map();
        totalsByProductDate.set(detalle.productoId, byDate);
      }

      const existing = byDate.get(fechaMs) ?? { cantidad: 0, subtotal: 0 };
      existing.cantidad += Number(detalle.cantidad);
      existing.subtotal += adjustedSubtotal;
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

  async getPurchaseHistoryForProducts(
    productoIds: string[],
  ): Promise<Map<string, PurchaseCumulativePoint[]>> {
    return this.buildPurchaseCumulativeHistory(productoIds);
  }

  getAverageCostAtDate(
    history: PurchaseCumulativePoint[],
    saleDate: Date,
    precioCompraConIva: number,
  ): number {
    return this.resolveAverageCostAtDate(
      history,
      saleDate,
      precioCompraConIva,
    );
  }

  private resolveAverageCostAtDate(
    history: PurchaseCumulativePoint[],
    saleDate: Date,
    precioCompraConIva: number,
  ): number {
    const saleMs = toDateOnlyMs(saleDate);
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

    const firstWithStock = history.find((point) => point.cantidadAcumulada > 0);
    if (firstWithStock) {
      return firstWithStock.costoAcumulado / firstWithStock.cantidadAcumulada;
    }

    return this.getCatalogUnitCostSinIva(precioCompraConIva);
  }

  private roundMoney(value: number): number {
    return Math.round(value * 100) / 100;
  }
}
