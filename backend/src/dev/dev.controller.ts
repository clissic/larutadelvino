import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { CurrentUser, Roles } from '../auth/decorators/auth.decorators';
import { ROLES_DEV_TOOLS } from '../auth/permissions';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { ActividadLogService } from '../common/actividad-log.service';
import { DevDocumentacionService } from './dev-documentacion.service';
import { ActividadLogQueryDto } from './dto/actividad-log-query.dto';
import { DevResetDto } from './dto/dev-reset.dto';
import { DevResetService } from './dev-reset.service';

@Controller('dev')
export class DevController {
  constructor(
    private readonly devResetService: DevResetService,
    private readonly actividadLogService: ActividadLogService,
    private readonly devDocumentacionService: DevDocumentacionService,
  ) {}

  @Roles(...ROLES_DEV_TOOLS)
  @Get('documentacion')
  listDocumentacion() {
    return this.devDocumentacionService.list();
  }

  @Roles(...ROLES_DEV_TOOLS)
  @Get('documentacion/:slug')
  getDocumentacion(@Param('slug') slug: string) {
    return this.devDocumentacionService.getBySlug(slug);
  }

  @Roles(...ROLES_DEV_TOOLS)
  @Get('actividad')
  listActividad(@Query() query: ActividadLogQueryDto) {
    return this.actividadLogService.findPaginated(query);
  }

  @Roles(...ROLES_DEV_TOOLS)
  @Post('reset')
  reset(
    @Body() dto: DevResetDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.devResetService.reset(dto.modulos, dto.confirmacion, user.sub);
  }
}
