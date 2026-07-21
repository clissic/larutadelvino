import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser, Roles } from '../auth/decorators/auth.decorators';
import { ROLES_WRITE_COBRANZAS } from '../auth/permissions';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { CobranzasService } from './cobranzas.service';
import { CreateCobranzaDto } from './dto/cobranza.dto';

@Controller('cobranzas')
export class CobranzasController {
  constructor(private readonly cobranzasService: CobranzasService) {}

  @Get()
  findAll(@Query('clienteId') clienteId?: string) {
    return this.cobranzasService.findAll(clienteId);
  }

  @Get('clientes')
  listClientes() {
    return this.cobranzasService.listClientes();
  }

  @Get('clientes/:clienteId/deuda')
  getClienteDeuda(@Param('clienteId', ParseUUIDPipe) clienteId: string) {
    return this.cobranzasService.getClienteDeuda(clienteId);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.cobranzasService.findOne(id);
  }

  @Roles(...ROLES_WRITE_COBRANZAS)
  @Post()
  create(
    @Body() dto: CreateCobranzaDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.cobranzasService.create(dto, user.sub);
  }

  @Roles(...ROLES_WRITE_COBRANZAS)
  @Post(':id/anular')
  anular(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.cobranzasService.anular(id, user.sub);
  }
}
