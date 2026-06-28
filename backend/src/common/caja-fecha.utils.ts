import { MedioPago } from '../generated/prisma/client';

export function getFechaEfectivaCobranza(cobro: {
  fecha: Date;
  medioPago: MedioPago;
  fechaCobroCheque: Date | null;
}): Date {
  if (cobro.medioPago === MedioPago.CHEQUE && cobro.fechaCobroCheque) {
    return cobro.fechaCobroCheque;
  }

  return cobro.fecha;
}

export function getFechaEfectivaPago(pago: {
  fecha: Date;
  medioPago: MedioPago;
  fechaCobroCheque: Date | null;
}): Date {
  if (pago.medioPago === MedioPago.CHEQUE && pago.fechaCobroCheque) {
    return pago.fechaCobroCheque;
  }

  return pago.fecha;
}
