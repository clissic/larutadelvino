import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';
import { MedioPago } from '../../generated/prisma/client';

export class CobranzaAplicacionDto {
  @IsUUID()
  ventaId: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  montoAplicado: number;
}

export class CreateCobranzaDto {
  @IsUUID()
  clienteId: string;

  @IsDateString()
  fecha: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  montoTotal: number;

  @IsEnum(MedioPago)
  medioPago: MedioPago;

  @IsString()
  @IsOptional()
  observaciones?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CobranzaAplicacionDto)
  aplicaciones: CobranzaAplicacionDto[];
}
