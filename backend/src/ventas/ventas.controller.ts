import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { CurrentUser, Roles } from '../auth/decorators/auth.decorators';
import { ROLES_WRITE_VENTAS } from '../auth/permissions';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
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
  create(
    @Body() dto: CreateVentaDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.ventasService.create(dto, user.sub);
  }

  @Roles(...ROLES_WRITE_VENTAS)
  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateVentaDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.ventasService.update(id, dto, user.sub);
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
    @CurrentUser() user: JwtPayload,
    @Headers('x-confirmar-credito') confirmarCreditoHeader?: string,
  ) {
    return this.ventasService.confirmar(
      id,
      dto,
      user.sub,
      confirmarCreditoHeader === 'true',
    );
  }

  @Roles(...ROLES_WRITE_VENTAS)
  @Post(':id/cancelar')
  cancelar(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.ventasService.cancelar(id, user.sub);
  }

  @Roles(...ROLES_WRITE_VENTAS)
  @Post(':id/anular')
  anular(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.ventasService.anular(id, user.sub);
  }
}
