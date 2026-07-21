import type { CobranzaMapped } from '../cobranzas/cobranzas.mapper';
import { MedioPago } from '../generated/prisma/client';
import {
  formatDate,
  formatMoney,
  medioPagoLabel,
  renderAplicacionesTable,
  renderMetaRow,
  wrapTesoreriaEmail,
} from './tesoreria-email.shared';

export interface CobranzaAlertPayload {
  numeroRecibo: string;
  clienteCodigo: string;
  clienteNombre: string;
  fecha: string;
  montoTotal: number;
  medioPago: string;
  medioPagoLabel: string;
  fechaCobroCheque: string | null;
  observaciones: string | null;
  aplicaciones: Array<{
    ventaNumero: string;
    montoAplicado: number;
  }>;
}

export function buildCobranzaAlertPayload(
  cobranza: CobranzaMapped,
): CobranzaAlertPayload {
  return {
    numeroRecibo: cobranza.numeroRecibo,
    clienteCodigo: cobranza.clienteCodigo,
    clienteNombre: cobranza.clienteNombre,
    fecha: cobranza.fecha.toISOString(),
    montoTotal: cobranza.montoTotal,
    medioPago: cobranza.medioPago,
    medioPagoLabel: medioPagoLabel(cobranza.medioPago),
    fechaCobroCheque: cobranza.fechaCobroCheque
      ? cobranza.fechaCobroCheque.toISOString()
      : null,
    observaciones: cobranza.observaciones,
    aplicaciones: cobranza.aplicaciones.map((aplicacion) => ({
      ventaNumero: aplicacion.ventaNumero,
      montoAplicado: aplicacion.montoAplicado,
    })),
  };
}

export function buildCobranzaEmail(payload: CobranzaAlertPayload): {
  subject: string;
  html: string;
  text: string;
} {
  const chequeInfo =
    payload.medioPago === MedioPago.CHEQUE && payload.fechaCobroCheque
      ? renderMetaRow(
          'Fecha de cobro del cheque',
          formatDate(payload.fechaCobroCheque),
        )
      : '';

  const html = wrapTesoreriaEmail(
    `Cobro ${payload.numeroRecibo}`,
    'Cobranza registrada',
    `
    ${renderMetaRow('Cliente', `${payload.clienteCodigo} — ${payload.clienteNombre}`)}
    ${renderMetaRow('Fecha', formatDate(payload.fecha))}
    ${renderMetaRow('Medio de pago', payload.medioPagoLabel)}
    ${renderMetaRow('Monto total', formatMoney(payload.montoTotal))}
    ${chequeInfo}
    ${payload.observaciones ? renderMetaRow('Observaciones', payload.observaciones) : ''}
    ${renderAplicacionesTable(
      payload.aplicaciones.map((aplicacion) => ({
        documento: aplicacion.ventaNumero,
        monto: aplicacion.montoAplicado,
      })),
      'Venta',
    )}
    `,
    'La Ruta del Vino — cobranza registrada automáticamente',
  );

  const aplicacionesText = payload.aplicaciones
    .map(
      (aplicacion) =>
        `  ${aplicacion.ventaNumero}: ${formatMoney(aplicacion.montoAplicado)}`,
    )
    .join('\n');

  const text = [
    `Cobro ${payload.numeroRecibo} — ${payload.clienteNombre}`,
    `Fecha: ${formatDate(payload.fecha)}`,
    `Medio: ${payload.medioPagoLabel}`,
    `Monto: ${formatMoney(payload.montoTotal)}`,
    payload.fechaCobroCheque
      ? `Cobro cheque: ${formatDate(payload.fechaCobroCheque)}`
      : '',
    payload.observaciones ? `Observaciones: ${payload.observaciones}` : '',
    payload.aplicaciones.length > 0 ? 'Aplicaciones:' : '',
    aplicacionesText,
  ]
    .filter(Boolean)
    .join('\n');

  return {
    subject: `Cobro ${payload.numeroRecibo} — ${payload.clienteNombre}`,
    html,
    text,
  };
}
