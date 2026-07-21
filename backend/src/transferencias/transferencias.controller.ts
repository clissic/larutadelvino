import { Body, Controller, Get, Post } from '@nestjs/common';
import { CurrentUser, Roles } from '../auth/decorators/auth.decorators';
import { ROLES_WRITE_CATALOGO } from '../auth/permissions';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { CreateTransferenciaDto } from './dto/transferencia.dto';
import { TransferenciasService } from './transferencias.service';

@Controller('transferencias')
export class TransferenciasController {
  constructor(private readonly transferenciasService: TransferenciasService) {}

  @Get()
  findAll() {
    return this.transferenciasService.findAll();
  }

  @Roles(...ROLES_WRITE_CATALOGO)
  @Post()
  create(
    @Body() dto: CreateTransferenciaDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.transferenciasService.create(dto, user.sub);
  }
}
