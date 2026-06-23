import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';

export class CompraDetalleDto {
  @IsUUID()
  productoId: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0.0001)
  cantidad: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  precioUnitario: number;
}

export class CreateCompraDto {
  @IsUUID()
  proveedorId: string;

  @IsUUID()
  ubicacionDestinoId: string;

  @IsDateString()
  fecha: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  descuento?: number;

  @IsString()
  @IsOptional()
  observaciones?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CompraDetalleDto)
  detalles: CompraDetalleDto[];
}

export class UpdateCompraDto {
  @IsUUID()
  @IsOptional()
  proveedorId?: string;

  @IsUUID()
  @IsOptional()
  ubicacionDestinoId?: string;

  @IsDateString()
  @IsOptional()
  fecha?: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  descuento?: number;

  @IsString()
  @IsOptional()
  observaciones?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CompraDetalleDto)
  @IsOptional()
  detalles?: CompraDetalleDto[];
}
