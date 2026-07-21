import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { MailService } from '../notifications/mail.service';
import { DashboardSnapshotService } from './dashboard-snapshot.service';

@Injectable()
export class DashboardSnapshotScheduler {
  private readonly logger = new Logger(DashboardSnapshotScheduler.name);

  constructor(
    private readonly snapshotService: DashboardSnapshotService,
    private readonly mailService: MailService,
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
      const message =
        error instanceof Error ? error.message : 'Error desconocido';

      this.logger.error(
        'Error en el cierre mensual programado',
        error instanceof Error ? error.stack : undefined,
      );

      if (this.mailService.canSend()) {
        const fechaLabel = new Intl.DateTimeFormat('es-AR').format(new Date());

        try {
          await this.mailService.sendInstant(
            `[Error] Cierre mensual dashboard — ${fechaLabel}`,
            `<p>No se pudo ejecutar el cierre mensual del dashboard (${fechaLabel}).</p><pre>${message}</pre>`,
            `Error en cierre mensual ${fechaLabel}: ${message}`,
          );
        } catch (notifyError) {
          this.logger.error(
            'No se pudo notificar el fallo del cierre mensual',
            notifyError instanceof Error ? notifyError.stack : undefined,
          );
        }
      }
    }
  }
}
