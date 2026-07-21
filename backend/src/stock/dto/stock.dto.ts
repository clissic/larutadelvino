import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  NotEquals,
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
  @IsInt()
  @ValidateIf(
    (dto: CreateMovimientoStockDto) =>
      dto.tipo === TipoMovimientoStock.COMPRA ||
      dto.tipo === TipoMovimientoStock.VENTA,
  )
  @Min(1, { message: 'La cantidad debe ser mayor a cero' })
  @ValidateIf(
    (dto: CreateMovimientoStockDto) => dto.tipo === TipoMovimientoStock.AJUSTE,
  )
  @NotEquals(0, { message: 'El ajuste debe tener una cantidad distinta de cero' })
  cantidad?: number;

  @ValidateIf(
    (dto: CreateMovimientoStockDto) => dto.tipo === TipoMovimientoStock.INVENTARIO,
  )
  @Type(() => Number)
  @IsInt()
  @Min(0)
  cantidadContada?: number;

  @ValidateIf(
    (dto: CreateMovimientoStockDto) => dto.tipo === TipoMovimientoStock.AJUSTE,
  )
  @IsString()
  @IsNotEmpty()
  motivo?: string;

  @IsOptional()
  @IsDateString()
  fecha?: string;
}

export class UpdateMovimientoStockDto extends CreateMovimientoStockDto {}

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
