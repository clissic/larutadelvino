import { Module } from '@nestjs/common';
import { DevController } from './dev.controller';
import { DevDocumentacionService } from './dev-documentacion.service';
import { DevResetService } from './dev-reset.service';

@Module({
  controllers: [DevController],
  providers: [DevResetService, DevDocumentacionService],
})
export class DevModule {}
