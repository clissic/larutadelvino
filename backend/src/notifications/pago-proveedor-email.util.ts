import { MedioPago } from '../generated/prisma/client';
import {
  formatDate,
  formatMoney,
  medioPagoLabel,
  renderMetaRow,
  wrapTesoreriaEmail,
} from './tesoreria-email.shared';

export interface PagoProveedorAlertPayload {
  numeroRecibo: string;
  proveedorCodigo: string;
  proveedorNombre: string;
  fecha: string;
  monto: number;
  medioPago: string;
  medioPagoLabel: string;
  fechaCobroCheque: string | null;
  observaciones: string | null;
}

export function buildPagoProveedorAlertPayload(input: {
  id: string;
  numeroRecibo: string;
  proveedorCodigo: string;
  proveedorNombre: string;
  fecha: Date;
  monto: number;
  medioPago: MedioPago;
  fechaCobroCheque: Date | null;
  observaciones: string | null;
}): PagoProveedorAlertPayload {
  return {
    numeroRecibo: input.numeroRecibo,
    proveedorCodigo: input.proveedorCodigo,
    proveedorNombre: input.proveedorNombre,
    fecha: input.fecha.toISOString(),
    monto: input.monto,
    medioPago: input.medioPago,
    medioPagoLabel: medioPagoLabel(input.medioPago),
    fechaCobroCheque: input.fechaCobroCheque
      ? input.fechaCobroCheque.toISOString()
      : null,
    observaciones: input.observaciones,
  };
}

export function buildPagoProveedorEmail(payload: PagoProveedorAlertPayload): {
  subject: string;
  html: string;
  text: string;
} {
  const chequeInfo =
    payload.medioPago === MedioPago.CHEQUE && payload.fechaCobroCheque
      ? renderMetaRow(
          'Fecha de débito del cheque',
          formatDate(payload.fechaCobroCheque),
        )
      : '';

  const html = wrapTesoreriaEmail(
    `Pago ${payload.numeroRecibo}`,
    'Pago a proveedor registrado',
    `
    ${renderMetaRow('Proveedor', `${payload.proveedorCodigo} — ${payload.proveedorNombre}`)}
    ${renderMetaRow('Fecha', formatDate(payload.fecha))}
    ${renderMetaRow('Medio de pago', payload.medioPagoLabel)}
    ${renderMetaRow('Monto', formatMoney(payload.monto))}
    ${chequeInfo}
    ${payload.observaciones ? renderMetaRow('Observaciones', payload.observaciones) : ''}
    `,
    'La Ruta del Vino — pago registrado automáticamente',
  );

  const text = [
    `Pago ${payload.numeroRecibo} — ${payload.proveedorNombre}`,
    `Fecha: ${formatDate(payload.fecha)}`,
    `Medio: ${payload.medioPagoLabel}`,
    `Monto: ${formatMoney(payload.monto)}`,
    payload.fechaCobroCheque
      ? `Débito cheque: ${formatDate(payload.fechaCobroCheque)}`
      : '',
    payload.observaciones ? `Observaciones: ${payload.observaciones}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  return {
    subject: `Pago ${payload.numeroRecibo} — ${payload.proveedorNombre}`,
    html,
    text,
  };
}
