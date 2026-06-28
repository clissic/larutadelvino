import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { Roles } from '../auth/decorators/auth.decorators';
import { ROLES_WRITE_CATALOGO } from '../auth/permissions';
import {
  CreateMovimientoStockDto,
  MovimientosQueryDto,
  StockQueryDto,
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
  createMovimiento(@Body() dto: CreateMovimientoStockDto) {
    return this.stockService.createMovimiento(dto);
  }
}
