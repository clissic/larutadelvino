import { MedioPago } from '../generated/prisma/client';
import {
  COMPRA_EMAIL_CSS,
  escapeHtml,
  formatDate,
  formatMoney,
} from './compra-email.shared';

export { escapeHtml, formatDate, formatMoney, COMPRA_EMAIL_CSS as TESORERIA_EMAIL_CSS };

export const MEDIO_PAGO_LABEL: Record<MedioPago, string> = {
  EFECTIVO: 'Efectivo',
  TRANSFERENCIA: 'Transferencia',
  CHEQUE: 'Cheque',
};

export function medioPagoLabel(medioPago: MedioPago | string): string {
  return MEDIO_PAGO_LABEL[medioPago as MedioPago] ?? String(medioPago);
}

export function renderMetaRow(label: string, value: string): string {
  return `<div class="meta"><strong>${escapeHtml(label)}:</strong> ${escapeHtml(value)}</div>`;
}

export function renderAplicacionesTable(
  rows: { documento: string; monto: number }[],
  documentoHeader: string,
): string {
  if (rows.length === 0) {
    return '';
  }

  const body = rows
    .map(
      (row) => `
      <tr>
        <td>${escapeHtml(row.documento)}</td>
        <td class="num">${formatMoney(row.monto)}</td>
      </tr>`,
    )
    .join('');

  return `
    <div class="section">
      <div class="section-title">Aplicaciones</div>
      <table>
        <thead>
          <tr>
            <th>${escapeHtml(documentoHeader)}</th>
            <th class="num">Monto</th>
          </tr>
        </thead>
        <tbody>${body}</tbody>
      </table>
    </div>`;
}

export function wrapTesoreriaEmail(
  titulo: string,
  badge: string,
  body: string,
  footer: string,
): string {
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <style>${COMPRA_EMAIL_CSS}</style>
</head>
<body>
  <div class="container">
    <h1>${escapeHtml(titulo)}</h1>
    <div class="badge">${escapeHtml(badge)}</div>
    ${body}
    <div class="footer">${escapeHtml(footer)}</div>
  </div>
</body>
</html>`;
}
