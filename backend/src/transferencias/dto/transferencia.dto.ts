import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';

export class TransferenciaDetalleDto {
  @IsUUID()
  productoId: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  cantidad: number;
}

export class CreateTransferenciaDto {
  @IsUUID()
  ubicacionOrigenId: string;

  @IsUUID()
  ubicacionDestinoId: string;

  @IsDateString()
  fecha: string;

  @IsString()
  @IsOptional()
  observaciones?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => TransferenciaDetalleDto)
  detalles: TransferenciaDetalleDto[];
}
