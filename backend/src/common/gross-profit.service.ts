import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  EstadoCompra,
  Prisma,
  TipoLineaDetalle,
} from '../generated/prisma/client';
import { costoUnitarioCatalogoSinIva } from './impuestos.utils';
import { PrismaService } from '../prisma/prisma.service';
import type {
  GrossProfitResult,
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
