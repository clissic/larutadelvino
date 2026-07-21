import {
  formatDate,
  formatMoney,
  renderMetaRow,
  wrapTesoreriaEmail,
} from './tesoreria-email.shared';

export interface ChequeClienteAcreditadoPayload {
  clienteNombre: string;
  numeroRecibo: string;
  monto: number;
  fechaEfectiva: string;
}

export interface ChequeProveedorDebitadoPayload {
  proveedorNombre: string;
  numeroRecibo: string;
  monto: number;
  fechaEfectiva: string;
}

export function buildChequeClienteAcreditadoEmail(
  payload: ChequeClienteAcreditadoPayload,
): { subject: string; html: string; text: string } {
  const html = wrapTesoreriaEmail(
    `Cheque acreditado — ${payload.numeroRecibo}`,
    'Cobro en cheque efectivizado',
    `
    ${renderMetaRow('Cliente', payload.clienteNombre)}
    ${renderMetaRow('Recibo', payload.numeroRecibo)}
    ${renderMetaRow('Monto', formatMoney(payload.monto))}
    ${renderMetaRow('Fecha efectiva', formatDate(payload.fechaEfectiva))}
  `,
    'La Ruta del Vino — el cheque del cliente se acreditó en la fecha indicada',
  );

  const text = [
    `Cheque de cliente acreditado — ${payload.clienteNombre}`,
    `Recibo: ${payload.numeroRecibo}`,
    `Monto: ${formatMoney(payload.monto)}`,
    `Fecha efectiva: ${formatDate(payload.fechaEfectiva)}`,
  ].join('\n');

  return {
    subject: `Cheque acreditado — ${payload.numeroRecibo} (${payload.clienteNombre})`,
    html,
    text,
  };
}

export function buildChequeProveedorDebitadoEmail(
  payload: ChequeProveedorDebitadoPayload,
): { subject: string; html: string; text: string } {
  const html = wrapTesoreriaEmail(
    `Cheque debitado — ${payload.numeroRecibo}`,
    'Pago en cheque efectivizado',
    `
    ${renderMetaRow('Proveedor', payload.proveedorNombre)}
    ${renderMetaRow('Recibo', payload.numeroRecibo)}
    ${renderMetaRow('Monto', formatMoney(payload.monto))}
    ${renderMetaRow('Fecha efectiva', formatDate(payload.fechaEfectiva))}
  `,
    'La Ruta del Vino — el cheque al proveedor se debitó en la fecha indicada',
  );

  const text = [
    `Cheque a proveedor debitado — ${payload.proveedorNombre}`,
    `Recibo: ${payload.numeroRecibo}`,
    `Monto: ${formatMoney(payload.monto)}`,
    `Fecha efectiva: ${formatDate(payload.fechaEfectiva)}`,
  ].join('\n');

  return {
    subject: `Cheque debitado — ${payload.numeroRecibo} (${payload.proveedorNombre})`,
    html,
    text,
  };
}
