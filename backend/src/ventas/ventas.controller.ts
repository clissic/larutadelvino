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
import { Roles } from '../auth/decorators/auth.decorators';
import { ROLES_WRITE_VENTAS } from '../auth/permissions';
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

  @Roles(...ROLES_WRITE_VENTAS)
  @Post()
  create(@Body() dto: CreateVentaDto) {
    return this.ventasService.create(dto);
  }

  @Roles(...ROLES_WRITE_VENTAS)
  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateVentaDto,
  ) {
    return this.ventasService.update(id, dto);
  }

  @Roles(...ROLES_WRITE_VENTAS)
  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.ventasService.remove(id);
  }

  @Roles(...ROLES_WRITE_VENTAS)
  @Post(':id/confirmar')
  confirmar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ConfirmarVentaDto,
  ) {
    return this.ventasService.confirmar(id, dto);
  }

  @Roles(...ROLES_WRITE_VENTAS)
  @Post(':id/cancelar')
  cancelar(@Param('id', ParseUUIDPipe) id: string) {
    return this.ventasService.cancelar(id);
  }
}
