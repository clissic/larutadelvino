import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  MedioPago,
  MotivoCompraDiferencia,
  TipoLineaDetalle,
} from '../../generated/prisma/client';

export class CompraDetalleDto {
  @IsUUID()
  productoId: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  cantidad: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  precioUnitario: number;

  @IsEnum(TipoLineaDetalle)
  @IsOptional()
  tipoLinea?: TipoLineaDetalle;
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

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  descuentoPorcentaje?: number;

  @IsString()
  @IsOptional()
  observaciones?: string;

  @IsBoolean()
  @IsOptional()
  usarCredito?: boolean;

  @IsBoolean()
  @IsOptional()
  compraHistorica?: boolean;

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

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  descuentoPorcentaje?: number;

  @IsString()
  @IsOptional()
  observaciones?: string;

  @IsBoolean()
  @IsOptional()
  usarCredito?: boolean;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CompraDetalleDto)
  @IsOptional()
  detalles?: CompraDetalleDto[];
}

export class CompraDiferenciaDto {
  @IsUUID()
  productoId: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0.0001)
  cantidad: number;

  @IsEnum(MotivoCompraDiferencia)
  motivo: MotivoCompraDiferencia;

  @IsString()
  @IsOptional()
  observaciones?: string;
}

export class RecibirCompraDto {
  @IsDateString()
  @IsOptional()
  fechaRecepcion?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CompraDiferenciaDto)
  @IsOptional()
  diferencias?: CompraDiferenciaDto[];
}

export class RegistrarPagoCompraDto {
  @IsEnum(MedioPago)
  medioPago: MedioPago;

  @IsDateString()
  @IsOptional()
  fecha?: string;

  @IsString()
  @IsOptional()
  observaciones?: string;
}
