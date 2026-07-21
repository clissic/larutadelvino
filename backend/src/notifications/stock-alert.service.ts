import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TipoMovimientoStock } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AlertInstantService } from './alert-instant.service';
import { ALERTA_TIPOS } from './notifications.types';

@Injectable()
export class StockAlertService {
  private readonly logger = new Logger(StockAlertService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly alertInstantService: AlertInstantService,
  ) {}

  async getCantidadActual(
    productoId: string,
    ubicacionId: string,
  ): Promise<number> {
    const result = await this.prisma.movimientoStock.aggregate({
      where: {
        productoId,
        ubicacionId,
        tipo: { not: TipoMovimientoStock.NOTA_CREDITO_PROVEEDOR },
      },
      _sum: { cantidad: true },
    });

    return Number(result._sum.cantidad ?? 0);
  }

  async evaluateThresholdCrossing(
    productoId: string,
    ubicacionId: string,
    cantidadAntes: number,
    cantidadDespues: number,
  ): Promise<void> {
    const umbral = this.configService.get<number>('dashboard.stockUmbral', 12);

    if (
      cantidadAntes < umbral ||
      cantidadDespues >= umbral ||
      cantidadDespues <= 0
    ) {
      return;
    }

    const referenciaId = `${productoId}:${ubicacionId}`;

    if (await this.alertInstantService.wasAlreadySent(ALERTA_TIPOS.STOCK_BAJO, referenciaId)) {
      return;
    }

    const [producto, ubicacion] = await Promise.all([
      this.prisma.producto.findUnique({
        where: { id: productoId },
        select: { linea: true, descripcion: true },
      }),
      this.prisma.ubicacion.findUnique({
        where: { id: ubicacionId },
        select: { nombre: true },
      }),
    ]);

    if (!producto || !ubicacion) {
      this.logger.warn(
        `No se pudo armar alerta de stock para ${productoId} / ${ubicacionId}`,
      );
      return;
    }

    const productoNombre = `${producto.linea} ${producto.descripcion ?? ''}`.trim();

    void this.alertInstantService.send(
      ALERTA_TIPOS.STOCK_BAJO,
      {
        productoNombre,
        ubicacionNombre: ubicacion.nombre,
        cantidad: cantidadDespues,
        umbral,
      },
      referenciaId,
    );
  }

  async clearLowStockAlertIfRecovered(
    productoId: string,
    ubicacionId: string,
    cantidadDespues: number,
  ): Promise<void> {
    const umbral = this.configService.get<number>('dashboard.stockUmbral', 12);

    if (cantidadDespues < umbral) {
      return;
    }

    const referenciaId = `${productoId}:${ubicacionId}`;

    await this.prisma.alertaEvento.deleteMany({
      where: { tipo: ALERTA_TIPOS.STOCK_BAJO, referenciaId },
    });
  }

  async checkAfterMovement(
    productoId: string,
    ubicacionId: string,
    cantidadAntes: number,
  ): Promise<void> {
    const cantidadDespues = await this.getCantidadActual(productoId, ubicacionId);

    await this.clearLowStockAlertIfRecovered(
      productoId,
      ubicacionId,
      cantidadDespues,
    );

    await this.evaluateThresholdCrossing(
      productoId,
      ubicacionId,
      cantidadAntes,
      cantidadDespues,
    );
  }
}
