import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  TipoNotaCreditoProveedor,
} from '../../generated/prisma/client';

export class NotaCreditoProveedorDetalleDto {
  @IsUUID()
  productoId: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  cantidad: number;
}

export class CreateNotaCreditoProveedorDto {
  @IsUUID()
  proveedorId: string;

  @IsEnum(TipoNotaCreditoProveedor)
  tipo: TipoNotaCreditoProveedor;

  @IsDateString()
  fecha: string;

  @IsUUID()
  @IsOptional()
  ubicacionId?: string;

  @IsString()
  @IsOptional()
  observaciones?: string;

  @IsString()
  @IsOptional()
  numeroBodega?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => NotaCreditoProveedorDetalleDto)
  @IsOptional()
  detalles?: NotaCreditoProveedorDetalleDto[];
}

export class UpdateNotaCreditoProveedorDto {
  @IsUUID()
  @IsOptional()
  proveedorId?: string;

  @IsDateString()
  @IsOptional()
  fecha?: string;

  @IsUUID()
  @IsOptional()
  ubicacionId?: string;

  @IsString()
  @IsOptional()
  observaciones?: string;

  @IsString()
  @IsOptional()
  numeroBodega?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => NotaCreditoProveedorDetalleDto)
  @IsOptional()
  detalles?: NotaCreditoProveedorDetalleDto[];
}
