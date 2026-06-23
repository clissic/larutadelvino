import {
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateIf,
} from 'class-validator';
import { Type } from 'class-transformer';
import { TipoMovimientoStock } from '../../generated/prisma/client';

export class CreateMovimientoStockDto {
  @IsUUID()
  productoId: string;

  @IsUUID()
  ubicacionId: string;

  @IsEnum(TipoMovimientoStock)
  tipo: TipoMovimientoStock;

  @ValidateIf(
    (dto: CreateMovimientoStockDto) => dto.tipo !== TipoMovimientoStock.INVENTARIO,
  )
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @ValidateIf(
    (dto: CreateMovimientoStockDto) =>
      dto.tipo === TipoMovimientoStock.COMPRA ||
      dto.tipo === TipoMovimientoStock.VENTA,
  )
  @Min(0.0001, { message: 'La cantidad debe ser mayor a cero' })
  cantidad?: number;

  @ValidateIf((dto: CreateMovimientoStockDto) => dto.tipo === TipoMovimientoStock.INVENTARIO)
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  cantidadContada?: number;

  @ValidateIf((dto: CreateMovimientoStockDto) => dto.tipo === TipoMovimientoStock.AJUSTE)
  @IsString()
  @IsNotEmpty()
  motivo?: string;

  @IsOptional()
  @IsDateString()
  fecha?: string;
}

export class StockQueryDto {
  @IsOptional()
  @IsUUID()
  productoId?: string;

  @IsOptional()
  @IsUUID()
  ubicacionId?: string;
}

export class MovimientosQueryDto extends StockQueryDto {
  @IsOptional()
  @IsEnum(TipoMovimientoStock)
  tipo?: TipoMovimientoStock;
}
