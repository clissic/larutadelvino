import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { DashboardService } from './dashboard.service';

@Injectable()
export class DashboardSnapshotService implements OnModuleInit {
  private readonly logger = new Logger(DashboardSnapshotService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly dashboardService: DashboardService,
  ) {}

  async onModuleInit(): Promise<void> {
    try {
      const captured = await this.ensurePreviousMonthSnapshot();
      if (captured) {
        this.logger.log('Snapshot mensual pendiente guardado al iniciar');
      }
    } catch (error) {
      this.logger.error(
        'No se pudo verificar el snapshot mensual al iniciar',
        error instanceof Error ? error.stack : undefined,
      );
    }
  }

  /**
   * Cierra el mes anterior si aún no tiene registro histórico.
   * @returns true si se creó un nuevo snapshot
   */
  async ensurePreviousMonthSnapshot(): Promise<boolean> {
    const { mes, anio } = this.getPreviousMonth(new Date());
    return this.captureIfMissing(mes, anio);
  }

  /**
   * Persiste ventas, ganancia bruta y cuentas por cobrar de un mes.
   * No sobrescribe si ya existe un cierre para ese período.
   */
  async captureIfMissing(mes: number, anio: number): Promise<boolean> {
    const existing = await this.prisma.resumenMensual.findUnique({
      where: { mes_anio: { mes, anio } },
    });

    if (existing) {
      return false;
    }

    const metrics = await this.dashboardService.getMonthlyFinancialSummary(
      mes,
      anio,
    );

    await this.prisma.resumenMensual.create({
      data: {
        mes,
        anio,
        ventasTotal: metrics.ventasTotal,
        gananciaBruta: metrics.gananciaBruta,
        cuentasPorCobrar: metrics.cuentasPorCobrar,
      },
    });

    this.logger.log(
      `Snapshot mensual guardado: ${mes}/${anio} — ventas ${metrics.ventasTotal}, ganancia ${metrics.gananciaBruta}, deudas ${metrics.cuentasPorCobrar}`,
    );

    return true;
  }

  private getPreviousMonth(reference: Date): { mes: number; anio: number } {
    const anchor = new Date(
      Date.UTC(reference.getUTCFullYear(), reference.getUTCMonth(), 1),
    );
    anchor.setUTCMonth(anchor.getUTCMonth() - 1);

    return {
      mes: anchor.getUTCMonth() + 1,
      anio: anchor.getUTCFullYear(),
    };
  }
}
