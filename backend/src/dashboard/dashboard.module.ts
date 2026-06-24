import { Module } from '@nestjs/common';
import { DashboardController } from './dashboard.controller';
import { DashboardSnapshotScheduler } from './dashboard-snapshot.scheduler';
import { DashboardSnapshotService } from './dashboard-snapshot.service';
import { DashboardService } from './dashboard.service';

@Module({
  controllers: [DashboardController],
  providers: [
    DashboardService,
    DashboardSnapshotService,
    DashboardSnapshotScheduler,
  ],
  exports: [DashboardService],
})
export class DashboardModule {}