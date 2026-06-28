export interface CuentaCorrienteMovimiento {
  id: string;
  fecha: Date;
  tipo: 'SALDO_ANTERIOR' | 'COMPRA' | 'PAGO';
  descripcion: string;
  referenciaId?: string;
  debe: number;
  haber: number;
  saldo: number;
}

export interface MesDisponibleCuentaCorriente {
  mes: number;
  anio: number;
  label: string;
}

export interface ProveedorCuentaCorriente {
  proveedorId: string;
  proveedorCodigo: string;
  proveedorNombre: string;
  mes: number;
  anio: number;
  saldoActual: number;
  montoAdeudado: number;
  movimientos: CuentaCorrienteMovimiento[];
}
