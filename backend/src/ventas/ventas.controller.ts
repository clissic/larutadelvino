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
import { ConfirmarVentaDto, CreateVentaDto, UpdateVentaDto } from './dto/venta.dto';
import { VentasService } from './ventas.service';

@Controller('ventas')
export class VentasController {
  constructor(private readonly ventasService: VentasService) {}

  @Get()
  findAll() {
    return this.ventasService.findAll();
  }

  @Get('clientes')
  listClientes() {
    return this.ventasService.listClientes();
  }

  @Get('ubicaciones')
  listUbicaciones() {
    return this.ventasService.listUbicaciones();
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.ventasService.findOne(id);
  }

  @Roles(RolUsuario.ADMIN, RolUsuario.VENDEDOR)
  @Post()
  create(@Body() dto: CreateVentaDto) {
    return this.ventasService.create(dto);
  }

  @Roles(RolUsuario.ADMIN, RolUsuario.VENDEDOR)
  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateVentaDto,
  ) {
    return this.ventasService.update(id, dto);
  }

  @Roles(RolUsuario.ADMIN, RolUsuario.VENDEDOR)
  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.ventasService.remove(id);
  }

  @Roles(RolUsuario.ADMIN, RolUsuario.VENDEDOR)
  @Post(':id/confirmar')
  confirmar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ConfirmarVentaDto,
  ) {
    return this.ventasService.confirmar(id, dto);
  }

  @Roles(RolUsuario.ADMIN, RolUsuario.VENDEDOR)
  @Post(':id/cancelar')
  cancelar(@Param('id', ParseUUIDPipe) id: string) {
    return this.ventasService.cancelar(id);
  }
}
