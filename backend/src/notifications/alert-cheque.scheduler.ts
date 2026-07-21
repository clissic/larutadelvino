import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SchedulerRegistry } from '@nestjs/schedule';
import { CronJob } from 'cron';
import { AlertChequeService } from './alert-cheque.service';

@Injectable()
export class AlertChequeScheduler implements OnModuleInit {
  private readonly logger = new Logger(AlertChequeScheduler.name);

  constructor(
    private readonly alertChequeService: AlertChequeService,
    private readonly configService: ConfigService,
    private readonly schedulerRegistry: SchedulerRegistry,
  ) {}

  onModuleInit(): void {
    const cronExpression = this.configService.get<string>(
      'alerts.chequeCron',
      '0 7 * * *',
    );

    const job = new CronJob(cronExpression, () => {
      void this.handleDailyCheques();
    });

    this.schedulerRegistry.addCronJob('daily-cheque-alerts', job);
    job.start();

    this.logger.log(`Cron de cheques registrado: ${cronExpression}`);
  }

  async handleDailyCheques(): Promise<void> {
    if (!this.configService.get<boolean>('alerts.enabled', false)) {
      return;
    }

    this.logger.log('Procesando alertas de cheques del día');

    try {
      await this.alertChequeService.processChequesForDate();
    } catch (error) {
      this.logger.error(
        'Error en cron de cheques',
        error instanceof Error ? error.stack : undefined,
      );
    }
  }
}
