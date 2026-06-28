import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseEnumPipe,
  ParseIntPipe,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser, Roles } from '../auth/decorators/auth.decorators';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { ROLES_WRITE_CATALOGO } from '../auth/permissions';
import { RepartoDestino } from '../generated/prisma/client';
import { CajaService } from './caja.service';
import { CreateRepartoLineaDto } from './dto/create-reparto-linea.dto';

@Controller('caja')
export class CajaController {
  constructor(private readonly cajaService: CajaService) {}

  @Get('resumen')
  getResumen(
    @Query('mes', ParseIntPipe) mes: number,
    @Query('anio', ParseIntPipe) anio: number,
  ) {
    return this.cajaService.getResumen(mes, anio);
  }

  @Get('movimientos')
  getMovimientos(
    @Query('mes', ParseIntPipe) mes: number,
    @Query('anio', ParseIntPipe) anio: number,
  ) {
    return this.cajaService.getMovimientos(mes, anio);
  }

  @Get('pagos')
  getPagos(
    @Query('mes', ParseIntPipe) mes: number,
    @Query('anio', ParseIntPipe) anio: number,
    @Query('proveedorId') proveedorId?: string,
  ) {
    return this.cajaService.getPagos(mes, anio, proveedorId);
  }

  @Get('cobranzas')
  getCobranzas(
    @Query('mes', ParseIntPipe) mes: number,
    @Query('anio', ParseIntPipe) anio: number,
    @Query('clienteId') clienteId?: string,
  ) {
    return this.cajaService.getCobranzas(mes, anio, clienteId);
  }

  @Get('reparto/resumen')
  getRepartoResumen(
    @Query('anio', ParseIntPipe) anio: number,
    @Query('semana', ParseIntPipe) semana: number,
  ) {
    return this.cajaService.getRepartoResumen(anio, semana);
  }

  @Get('reparto/lineas')
  getRepartoLineas(
    @Query('anio', ParseIntPipe) anio: number,
    @Query('semana', ParseIntPipe) semana: number,
    @Query('destino', new ParseEnumPipe(RepartoDestino)) destino: RepartoDestino,
  ) {
    return this.cajaService.getRepartoLineas(anio, semana, destino);
  }

  @Roles(...ROLES_WRITE_CATALOGO)
  @Post('reparto/lineas')
  createRepartoLinea(
    @Body() dto: CreateRepartoLineaDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.cajaService.createRepartoLinea(dto, user.sub);
  }

  @Roles(...ROLES_WRITE_CATALOGO)
  @Delete('reparto/lineas/:id')
  deleteRepartoLinea(@Param('id') id: string) {
    return this.cajaService.deleteRepartoLinea(id);
  }
}
