import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  EmbalajeProducto,
  BodegaProducto,
  PresentacionProducto,
} from '../../generated/prisma/client';

export class CreateProductoDto {
  @IsString()
  @IsNotEmpty()
  codigo: string;

  @IsString()
  @IsNotEmpty()
  linea: string;

  @IsString()
  @IsNotEmpty()
  sigla: string;

  @IsEnum(BodegaProducto)
  bodega: BodegaProducto;

  @IsString()
  @IsOptional()
  codigoBarra?: string;

  @IsString()
  @IsOptional()
  descripcion?: string;

  @IsEnum(PresentacionProducto)
  presentacion: PresentacionProducto;

  @IsEnum(EmbalajeProducto)
  embalaje: EmbalajeProducto;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  precioCompra: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  precioVenta: number;

  @IsBoolean()
  @IsOptional()
  activo?: boolean;
}
