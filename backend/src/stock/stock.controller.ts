import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Roles, CurrentUser } from '../auth/decorators/auth.decorators';
import { ROLES_WRITE_CATALOGO } from '../auth/permissions';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import {
  CreateMovimientoStockDto,
  MovimientosQueryDto,
  StockQueryDto,
  UpdateMovimientoStockDto,
} from './dto/stock.dto';
import { StockService } from './stock.service';

@Controller('stock')
export class StockController {
  constructor(private readonly stockService: StockService) {}

  @Get()
  getStockActual(@Query() query: StockQueryDto) {
    return this.stockService.getStockActual(query);
  }

  @Get('movimientos')
  listMovimientos(@Query() query: MovimientosQueryDto) {
    return this.stockService.listMovimientos(query);
  }

  @Get('ubicaciones')
  listUbicaciones() {
    return this.stockService.listUbicaciones();
  }

  @Roles(...ROLES_WRITE_CATALOGO)
  @Post('movimientos')
  createMovimiento(
    @Body() dto: CreateMovimientoStockDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.stockService.createMovimiento(dto, user.sub);
  }

  @Roles(...ROLES_WRITE_CATALOGO)
  @Patch('movimientos/:id')
  updateMovimiento(
    @Param('id') id: string,
    @Body() dto: UpdateMovimientoStockDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.stockService.updateMovimiento(id, dto, user.sub);
  }

  @Roles(...ROLES_WRITE_CATALOGO)
  @Delete('movimientos/:id')
  deleteMovimiento(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.stockService.deleteMovimiento(id, user.sub);
  }
}
