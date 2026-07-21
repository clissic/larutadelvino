import { Module } from '@nestjs/common';
import { GrossProfitModule } from '../common/gross-profit.module';
import { MailModule } from '../notifications/mail.module';
import { DashboardController } from './dashboard.controller';
import { DashboardSnapshotScheduler } from './dashboard-snapshot.scheduler';
import { DashboardSnapshotService } from './dashboard-snapshot.service';
import { DashboardService } from './dashboard.service';

@Module({
  imports: [GrossProfitModule, MailModule],
  controllers: [DashboardController],
  providers: [
    DashboardService,
    DashboardSnapshotService,
    DashboardSnapshotScheduler,
  ],
  exports: [DashboardService],
})
export class DashboardModule {}