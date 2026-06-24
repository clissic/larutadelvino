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
import { RolUsuario } from '../generated/prisma/client';
import { Roles } from '../auth/decorators/auth.decorators';
import { ComprasService } from './compras.service';
import { CreateCompraDto, UpdateCompraDto } from './dto/compra.dto';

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

  @Roles(RolUsuario.ADMIN, RolUsuario.DEPOSITO)
  @Post()
  create(@Body() dto: CreateCompraDto) {
    return this.comprasService.create(dto);
  }

  @Roles(RolUsuario.ADMIN, RolUsuario.DEPOSITO)
  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCompraDto,
  ) {
    return this.comprasService.update(id, dto);
  }

  @Roles(RolUsuario.ADMIN, RolUsuario.DEPOSITO)
  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.comprasService.remove(id);
  }

  @Roles(RolUsuario.ADMIN, RolUsuario.DEPOSITO)
  @Post(':id/confirmar')
  confirmar(@Param('id', ParseUUIDPipe) id: string) {
    return this.comprasService.confirmar(id);
  }

  @Roles(RolUsuario.ADMIN, RolUsuario.DEPOSITO)
  @Post(':id/cancelar')
  cancelar(@Param('id', ParseUUIDPipe) id: string) {
    return this.comprasService.cancelar(id);
  }
}
