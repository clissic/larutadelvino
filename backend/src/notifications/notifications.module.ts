import { Module, forwardRef } from '@nestjs/common';
import { CajaModule } from '../caja/caja.module';
import { MailModule } from './mail.module';
import { AlertChequeScheduler } from './alert-cheque.scheduler';
import { AlertChequeService } from './alert-cheque.service';
import { AlertInstantService } from './alert-instant.service';
import { AlertWeeklyDigestService } from './alert-weekly-digest.service';
import { AlertWeeklyScheduler } from './alert-weekly.scheduler';
import { StockAlertService } from './stock-alert.service';

@Module({
  imports: [MailModule, forwardRef(() => CajaModule)],
  providers: [
    AlertInstantService,
    StockAlertService,
    AlertChequeService,
    AlertChequeScheduler,
    AlertWeeklyDigestService,
    AlertWeeklyScheduler,
  ],
  exports: [AlertInstantService, StockAlertService, AlertChequeService, MailModule],
})
export class NotificationsModule {}
