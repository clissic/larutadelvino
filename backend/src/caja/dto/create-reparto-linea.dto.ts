import {
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { RepartoDestino, RepartoModoLinea } from '../../generated/prisma/client';

export class CreateRepartoLineaDto {
  @IsInt()
  @Min(2000)
  anio!: number;

  @IsInt()
  @Min(1)
  @Max(53)
  semana!: number;

  @IsEnum(RepartoDestino)
  destino!: RepartoDestino;

  @IsEnum(RepartoModoLinea)
  modo!: RepartoModoLinea;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  valor!: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  observaciones?: string;
}

export type CreateRepartoLineaInput = CreateRepartoLineaDto;
