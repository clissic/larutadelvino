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
import { FormaPagoVenta, MedioPago } from '../../generated/prisma/client';

export class VentaDetalleDto {
  @IsUUID()
  productoId: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0.0001)
  cantidad: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  precioUnitario: number;
}

export class CreateVentaDto {
  @IsUUID()
  clienteId: string;

  @IsUUID()
  ubicacionOrigenId: string;

  @IsDateString()
  fecha: string;

  @IsDateString()
  @IsOptional()
  fechaEntrega?: string;

  @IsEnum(FormaPagoVenta)
  formaPago: FormaPagoVenta;

  @ValidateIf((dto: CreateVentaDto) => dto.formaPago === FormaPagoVenta.CONTADO)
  @IsEnum(MedioPago)
  medioPago?: MedioPago;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  descuento?: number;

  @IsString()
  @IsOptional()
  observaciones?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => VentaDetalleDto)
  detalles: VentaDetalleDto[];
}

export class UpdateVentaDto {
  @IsUUID()
  @IsOptional()
  clienteId?: string;

  @IsUUID()
  @IsOptional()
  ubicacionOrigenId?: string;

  @IsDateString()
  @IsOptional()
  fecha?: string;

  @IsDateString()
  @IsOptional()
  fechaEntrega?: string;

  @IsEnum(FormaPagoVenta)
  @IsOptional()
  formaPago?: FormaPagoVenta;

  @ValidateIf((dto: UpdateVentaDto) => dto.formaPago === FormaPagoVenta.CONTADO)
  @IsEnum(MedioPago)
  @IsOptional()
  medioPago?: MedioPago;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  descuento?: number;

  @IsString()
  @IsOptional()
  observaciones?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => VentaDetalleDto)
  @IsOptional()
  detalles?: VentaDetalleDto[];
}

export class ConfirmarVentaDto {
  @IsEnum(FormaPagoVenta)
  @IsOptional()
  formaPago?: FormaPagoVenta;

  @ValidateIf((dto: ConfirmarVentaDto) => dto.formaPago === FormaPagoVenta.CONTADO)
  @IsEnum(MedioPago)
  @IsOptional()
  medioPago?: MedioPago;
}
