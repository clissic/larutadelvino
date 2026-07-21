import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import {
  AccionActividad,
  EntidadActividad,
} from '../../generated/prisma/client';

export class ActividadLogQueryDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page?: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  limit?: number;

  @IsOptional()
  @IsString()
  desde?: string;

  @IsOptional()
  @IsString()
  hasta?: string;

  @IsOptional()
  @IsUUID()
  usuarioId?: string;

  @IsOptional()
  @IsEnum(EntidadActividad)
  entidad?: EntidadActividad;

  @IsOptional()
  @IsEnum(AccionActividad)
  accion?: AccionActividad;

  @IsOptional()
  @IsString()
  busqueda?: string;
}
