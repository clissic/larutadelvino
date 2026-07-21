import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser, Roles } from '../auth/decorators/auth.decorators';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { ROLES_WRITE_CATALOGO } from '../auth/permissions';
import { TipoNotaCreditoProveedor } from '../generated/prisma/client';
import {
  CreateNotaCreditoProveedorDto,
  UpdateNotaCreditoProveedorDto,
} from './dto/nota-credito-proveedor.dto';
import { NotasCreditoProveedorService } from './notas-credito-proveedor.service';

@Controller('notas-credito-proveedor')
export class NotasCreditoProveedorController {
  constructor(
    private readonly notasCreditoProveedorService: NotasCreditoProveedorService,
  ) {}

  @Get()
  findAll(
    @Query('tipo') tipo?: TipoNotaCreditoProveedor,
    @Query('proveedorId') proveedorId?: string,
  ) {
    return this.notasCreditoProveedorService.findAll(tipo, proveedorId);
  }

  @Get('movimientos')
  listMovimientos(
    @Query('proveedorId', ParseUUIDPipe) proveedorId: string,
  ) {
    return this.notasCreditoProveedorService.listMovimientosCredito(proveedorId);
  }

  @Get('proveedores')
  listProveedores() {
    return this.notasCreditoProveedorService.listProveedores();
  }

  @Get('ubicaciones')
  listUbicaciones() {
    return this.notasCreditoProveedorService.listUbicaciones();
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.notasCreditoProveedorService.findOne(id);
  }

  @Roles(...ROLES_WRITE_CATALOGO)
  @Post()
  create(
    @Body() dto: CreateNotaCreditoProveedorDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.notasCreditoProveedorService.create(dto, user.sub);
  }

  @Roles(...ROLES_WRITE_CATALOGO)
  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateNotaCreditoProveedorDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.notasCreditoProveedorService.update(id, dto, user.sub);
  }

  @Roles(...ROLES_WRITE_CATALOGO)
  @Post(':id/confirmar')
  confirmar(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.notasCreditoProveedorService.confirmar(id, user.sub);
  }

  @Roles(...ROLES_WRITE_CATALOGO)
  @Delete(':id')
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.notasCreditoProveedorService.remove(id, user.sub);
  }
}
