import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { CurrentUser, Roles } from '../auth/decorators/auth.decorators';
import { ROLES_WRITE_CATALOGO } from '../auth/permissions';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { ComprasService } from './compras.service';
import { CreateCompraDto, RecibirCompraDto, UpdateCompraDto } from './dto/compra.dto';

@Controller('compras')
export class ComprasController {
  constructor(private readonly comprasService: ComprasService) {}

  @Get()
  findAll() {
    return this.comprasService.findAll();
  }

  @Get('proveedores')
  listProveedores() {
    return this.comprasService.listProveedores();
  }

  @Get('ubicaciones')
  listUbicaciones() {
    return this.comprasService.listUbicaciones();
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.comprasService.findOne(id);
  }

  @Roles(...ROLES_WRITE_CATALOGO)
  @Post()
  create(
    @Body() dto: CreateCompraDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.comprasService.create(dto, user.sub);
  }

  @Roles(...ROLES_WRITE_CATALOGO)
  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCompraDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.comprasService.update(id, dto, user.sub);
  }

  @Roles(...ROLES_WRITE_CATALOGO)
  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.comprasService.remove(id);
  }

  @Roles(...ROLES_WRITE_CATALOGO)
  @Post(':id/solicitar')
  solicitar(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.comprasService.solicitar(id, user.sub);
  }

  @Roles(...ROLES_WRITE_CATALOGO)
  @Post(':id/recibir')
  recibir(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RecibirCompraDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.comprasService.recibir(id, dto, user.sub);
  }

  @Roles(...ROLES_WRITE_CATALOGO)
  @Post(':id/confirmar')
  confirmar(@Param('id', ParseUUIDPipe) id: string) {
    return this.comprasService.confirmar(id);
  }

  @Roles(...ROLES_WRITE_CATALOGO)
  @Post(':id/cancelar')
  cancelar(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.comprasService.cancelar(id, user.sub);
  }

  @Roles(...ROLES_WRITE_CATALOGO)
  @Post(':id/anular')
  anular(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.comprasService.anularRecibida(id, user.sub);
  }

  @Roles(...ROLES_WRITE_CATALOGO)
  @Post(':id/restaurar-recibida')
  restaurarRecibida(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.comprasService.restaurarRecibida(id, user.sub);
  }
}
