import { MedioPago, RepartoDestino, RepartoModoLinea } from '../generated/prisma/client';

export interface CajaResumen {
  mes: number;
  anio: number;
  cobrosTotal: number;
  cobrosCount: number;
  pagosTotal: number;
  pagosCount: number;
  gananciaLiquida: number;
  gananciaBruta: number;
  merchandiseNetSales: number;
  costOfGoodsSold: number;
}

export interface RepartoDestinoTotal {
  total: number;
  count: number;
}

export interface RepartoResumenSemanal {
  anio: number;
  semana: number;
  fechaDesde: Date;
  fechaHasta: Date;
  gananciaBruta: number;
  gananciaBrutaBase: number;
  merchandiseNetSales: number;
  costOfGoodsSold: number;
  montoRepartido: number;
  montoDisponible: number;
  empresa: RepartoDestinoTotal;
  vendedor: RepartoDestinoTotal;
  propietario: RepartoDestinoTotal;
}

export interface RepartoLineaItem {
  id: string;
  anio: number;
  semana: number;
  destino: RepartoDestino;
  modo: RepartoModoLinea;
  valor: number;
  monto: number;
  observaciones: string | null;
  createdAt: Date;
  createdByNombre: string | null;
}

export interface CajaMovimiento {
  id: string;
  fecha: Date;
  tipo: 'COBRO' | 'PAGO';
  descripcion: string;
  referenciaId: string;
  medioPago: MedioPago;
  monto: number;
  ingreso: number;
  egreso: number;
}

export interface CajaPagoItem {
  id: string;
  numeroRecibo: string;
  proveedorId: string;
  proveedorCodigo: string;
  proveedorNombre: string;
  fecha: Date;
  fechaCobroCheque: Date | null;
  fechaEfectiva: Date;
  monto: number;
  medioPago: MedioPago;
  observaciones: string | null;
}

export interface CajaCobroItem {
  id: string;
  numeroRecibo: string;
  clienteId: string;
  clienteCodigo: string;
  clienteNombre: string;
  fecha: Date;
  fechaCobroCheque: Date | null;
  fechaEfectiva: Date;
  monto: number;
  medioPago: MedioPago;
  observaciones: string | null;
}
