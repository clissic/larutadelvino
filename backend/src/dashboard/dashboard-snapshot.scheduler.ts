import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { DashboardSnapshotService } from './dashboard-snapshot.service';

@Injectable()
export class DashboardSnapshotScheduler {
  private readonly logger = new Logger(DashboardSnapshotScheduler.name);

  constructor(
    private readonly snapshotService: DashboardSnapshotService,
  ) {}

  /** Día 1 de cada mes a las 05:00 — cierra el mes anterior. */
  @Cron('0 5 1 * *', { name: 'monthly-dashboard-snapshot' })
  async handleMonthlySnapshot(): Promise<void> {
    this.logger.log('Ejecutando cierre mensual programado del dashboard');

    try {
      const captured = await this.snapshotService.ensurePreviousMonthSnapshot();
      if (!captured) {
        this.logger.log('El mes anterior ya tenía snapshot registrado');
      }
    } catch (error) {
      this.logger.error(
        'Error en el cierre mensual programado',
        error instanceof Error ? error.stack : undefined,
      );
    }
  }
}
