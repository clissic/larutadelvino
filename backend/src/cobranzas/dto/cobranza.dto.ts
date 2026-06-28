import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateIf,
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

  @ValidateIf((dto: CreateCobranzaDto) => dto.medioPago === MedioPago.CHEQUE)
  @IsNotEmpty({ message: 'La fecha de cobro del cheque es obligatoria' })
  @IsDateString()
  fechaCobroCheque?: string;

  @IsString()
  @IsOptional()
  observaciones?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CobranzaAplicacionDto)
  aplicaciones: CobranzaAplicacionDto[];
}
