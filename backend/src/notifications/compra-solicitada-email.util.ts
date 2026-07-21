import type { CompraMapped } from '../compras/compras.mapper';
import {
  buildCompraDocumentoPayload,
  COMPRA_EMAIL_CSS,
  escapeHtml,
  formatDate,
  formatMoney,
  renderCreditoBlock,
  renderProductosSections,
  renderTotalesBlock,
  type CompraDocumentoEmailPayload,
} from './compra-email.shared';

export type CompraSolicitadaAlertPayload = CompraDocumentoEmailPayload & {
  fecha: string;
};

export function buildCompraSolicitadaAlertPayload(
  compra: CompraMapped,
  ivaPorcentaje: number,
): CompraSolicitadaAlertPayload {
  return {
    ...buildCompraDocumentoPayload(compra, ivaPorcentaje),
    fecha: compra.fecha.toISOString(),
  };
}

export function buildCompraSolicitadaEmail(payload: CompraSolicitadaAlertPayload): {
  subject: string;
  html: string;
  text: string;
} {
  const { totales, ivaPorcentaje } = payload;

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <style>${COMPRA_EMAIL_CSS}</style>
</head>
<body>
  <div class="container">
    <h1>Pedido ${escapeHtml(payload.numero)}</h1>
    <div class="badge">Compra solicitada</div>
    <div class="meta"><strong>Proveedor:</strong> ${escapeHtml(payload.proveedorCodigo)} — ${escapeHtml(payload.proveedorNombre)}</div>
    <div class="meta"><strong>Ubicación destino:</strong> ${escapeHtml(payload.ubicacionDestinoNombre)}</div>
    <div class="meta"><strong>Fecha:</strong> ${escapeHtml(formatDate(payload.fecha))}</div>
    ${payload.observaciones ? `<div class="meta"><strong>Observaciones:</strong> ${escapeHtml(payload.observaciones)}</div>` : ''}

    ${renderProductosSections(payload)}
    ${renderCreditoBlock(totales)}

    <div class="section totals">
      ${renderTotalesBlock(totales, ivaPorcentaje)}
    </div>

    <div class="footer">La Ruta del Vino — pedido generado automáticamente</div>
  </div>
</body>
</html>`;

  const textLineas = [
    ...payload.lineasMercaderia.map(
      (l) =>
        `  ${l.codigo} ${l.nombre} x${l.cantidad} @ ${formatMoney(l.precioUnitarioSinIva)} = ${formatMoney(l.subtotal)}`,
    ),
    ...payload.lineasEnvasesComprados.map(
      (l) =>
        `  [envase] ${l.codigo} ${l.nombre} x${l.cantidad} = ${formatMoney(l.subtotal)}`,
    ),
  ].join('\n');

  const text = [
    `Pedido ${payload.numero} — ${payload.proveedorNombre}`,
    `Ubicación: ${payload.ubicacionDestinoNombre}`,
    `Fecha: ${formatDate(payload.fecha)}`,
    '',
    'Productos:',
    textLineas,
    '',
    `Total a pagar: ${formatMoney(totales.total)}`,
  ].join('\n');

  return {
    subject: `Pedido ${payload.numero} — ${payload.proveedorNombre}`,
    html,
    text,
  };
}
