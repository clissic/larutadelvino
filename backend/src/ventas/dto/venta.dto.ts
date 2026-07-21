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
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { FormaPagoVenta, MedioPago, TipoLineaDetalle } from '../../generated/prisma/client';

export class VentaDetalleDto {
  @IsUUID()
  productoId: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  cantidad: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  precioUnitario: number;

  @IsEnum(TipoLineaDetalle)
  @IsOptional()
  tipoLinea?: TipoLineaDetalle;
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

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  descuentoPorcentaje?: number;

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

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  descuentoPorcentaje?: number;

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

  @ValidateIf(
    (dto: ConfirmarVentaDto) =>
      dto.formaPago === FormaPagoVenta.CONTADO && dto.medioPago === MedioPago.CHEQUE,
  )
  @IsDateString()
  @IsOptional()
  fechaCobroCheque?: string;

  @IsOptional()
  confirmarExcesoCredito?: boolean;
}
