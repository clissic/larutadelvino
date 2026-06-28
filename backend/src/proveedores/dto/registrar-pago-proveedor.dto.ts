import {
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateIf,
} from 'class-validator';
import { MedioPago } from '../../generated/prisma/client';

export class RegistrarPagoProveedorDto {
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  monto: number;

  @IsEnum(MedioPago)
  medioPago: MedioPago;

  @IsOptional()
  @IsDateString()
  fecha?: string;

  @ValidateIf((dto: RegistrarPagoProveedorDto) => dto.medioPago === MedioPago.CHEQUE)
  @IsNotEmpty({ message: 'La fecha de cobro del cheque es obligatoria' })
  @IsDateString()
  fechaCobroCheque?: string;

  @IsOptional()
  @IsString()
  observaciones?: string;
}
