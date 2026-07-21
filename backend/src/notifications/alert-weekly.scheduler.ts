import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SchedulerRegistry } from '@nestjs/schedule';
import { CronJob } from 'cron';
import { AlertWeeklyDigestService } from './alert-weekly-digest.service';

@Injectable()
export class AlertWeeklyScheduler implements OnModuleInit {
  private readonly logger = new Logger(AlertWeeklyScheduler.name);

  constructor(
    private readonly weeklyDigestService: AlertWeeklyDigestService,
    private readonly configService: ConfigService,
    private readonly schedulerRegistry: SchedulerRegistry,
  ) {}

  onModuleInit(): void {
    const cronExpression = this.configService.get<string>(
      'alerts.weeklyCron',
      '0 20 * * 0',
    );

    const job = new CronJob(cronExpression, () => {
      void this.handleWeeklyDigest();
    });

    this.schedulerRegistry.addCronJob('weekly-alert-digest', job);
    job.start();

    this.logger.log(`Cron de resumen semanal registrado: ${cronExpression}`);
  }

  async handleWeeklyDigest(): Promise<void> {
    if (!this.configService.get<boolean>('alerts.enabled', false)) {
      return;
    }

    this.logger.log('Ejecutando resumen semanal de alertas');

    try {
      await this.weeklyDigestService.sendWeeklyDigest();
    } catch (error) {
      this.logger.error(
        'Error inesperado en el cron semanal',
        error instanceof Error ? error.stack : undefined,
      );
    }
  }
}
