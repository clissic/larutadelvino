import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Roles } from '../auth/decorators/auth.decorators';
import { ROLES_WRITE_CATALOGO } from '../auth/permissions';
import { CreateProveedorDto } from './dto/create-proveedor.dto';
import { RegistrarPagoProveedorDto } from './dto/registrar-pago-proveedor.dto';
import { UpdateProveedorDto } from './dto/update-proveedor.dto';
import { ProveedoresService } from './proveedores.service';

@Controller('proveedores')
export class ProveedoresController {
  constructor(private readonly proveedoresService: ProveedoresService) {}

  @Get()
  findAll() {
    return this.proveedoresService.findAll();
  }

  @Get(':id/cuenta-corriente/meses')
  getMesesCuentaCorriente(@Param('id', ParseUUIDPipe) id: string) {
    return this.proveedoresService.getMesesCuentaCorriente(id);
  }

  @Get(':id/cuenta-corriente')
  getCuentaCorriente(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('mes', ParseIntPipe) mes: number,
    @Query('anio', ParseIntPipe) anio: number,
  ) {
    return this.proveedoresService.getCuentaCorriente(id, mes, anio);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.proveedoresService.findOne(id);
  }

  @Roles(...ROLES_WRITE_CATALOGO)
  @Post()
  create(@Body() dto: CreateProveedorDto) {
    return this.proveedoresService.create(dto);
  }

  @Roles(...ROLES_WRITE_CATALOGO)
  @Post(':id/registrar-pago')
  registrarPago(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RegistrarPagoProveedorDto,
  ) {
    return this.proveedoresService.registrarPago(id, dto);
  }

  @Roles(...ROLES_WRITE_CATALOGO)
  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProveedorDto,
  ) {
    return this.proveedoresService.update(id, dto);
  }

  @Roles(...ROLES_WRITE_CATALOGO)
  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.proveedoresService.remove(id);
  }
}
