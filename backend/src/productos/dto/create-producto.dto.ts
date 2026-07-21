import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  EmbalajeProducto,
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

  @IsUUID()
  proveedorId: string;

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

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  precioDeposito?: number;

  @IsBoolean()
  @IsOptional()
  envaseRetornable?: boolean;

  @IsBoolean()
  @IsOptional()
  activo?: boolean;

  @IsUUID()
  categoriaId: string;
}
