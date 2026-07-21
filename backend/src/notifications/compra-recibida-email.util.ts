import { MotivoCompraDiferencia } from '../generated/prisma/client';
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

const MOTIVO_DIFERENCIA_LABELS: Record<MotivoCompraDiferencia, string> = {
  FALTANTE: 'Faltante',
  ROTURA: 'Rotura',
  SOBRANTE: 'Sobrante',
  OTRO: 'Otro',
};

export interface CompraDiferenciaEmail {
  codigo: string;
  nombre: string;
  cantidad: number;
  motivo: string;
  observaciones: string | null;
}

export type CompraRecibidaAlertPayload = CompraDocumentoEmailPayload & {
  fechaRecepcion: string;
  fechaPedido: string;
  diferencias: CompraDiferenciaEmail[];
};

export function buildCompraRecibidaAlertPayload(
  compra: CompraMapped,
  ivaPorcentaje: number,
): CompraRecibidaAlertPayload {
  return {
    ...buildCompraDocumentoPayload(compra, ivaPorcentaje),
    fechaRecepcion: (compra.fechaRecepcion ?? new Date()).toISOString(),
    fechaPedido: compra.fecha.toISOString(),
    diferencias: compra.diferencias.map((diferencia) => ({
      codigo: diferencia.productoCodigo,
      nombre: diferencia.productoNombre,
      cantidad: diferencia.cantidad,
      motivo: MOTIVO_DIFERENCIA_LABELS[diferencia.motivo as MotivoCompraDiferencia] ?? diferencia.motivo,
      observaciones: diferencia.observaciones,
    })),
  };
}

function renderDiferenciasTable(diferencias: CompraDiferenciaEmail[]): string {
  if (diferencias.length === 0) {
    return '';
  }

  const rows = diferencias
    .map(
      (diferencia) => `
      <tr>
        <td>${escapeHtml(`${diferencia.codigo} — ${diferencia.nombre}`)}</td>
        <td class="num">${diferencia.cantidad}</td>
        <td>${escapeHtml(diferencia.motivo)}</td>
        <td>${escapeHtml(diferencia.observaciones ?? '—')}</td>
      </tr>`,
    )
    .join('');

  return `
    <div class="section">
      <div class="section-title">Diferencias en la recepción</div>
      <table>
        <thead>
          <tr>
            <th>Producto</th>
            <th class="num">Cant.</th>
            <th>Motivo</th>
            <th>Observaciones</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
}

export function buildCompraRecibidaEmail(payload: CompraRecibidaAlertPayload): {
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
    <h1>Recepción ${escapeHtml(payload.numero)}</h1>
    <div class="badge">Compra recibida</div>
    <div class="meta"><strong>Proveedor:</strong> ${escapeHtml(payload.proveedorCodigo)} — ${escapeHtml(payload.proveedorNombre)}</div>
    <div class="meta"><strong>Ubicación destino:</strong> ${escapeHtml(payload.ubicacionDestinoNombre)}</div>
    <div class="meta"><strong>Fecha de recepción:</strong> ${escapeHtml(formatDate(payload.fechaRecepcion))}</div>
    <div class="meta"><strong>Fecha del pedido:</strong> ${escapeHtml(formatDate(payload.fechaPedido))}</div>
    ${payload.observaciones ? `<div class="meta"><strong>Observaciones del pedido:</strong> ${escapeHtml(payload.observaciones)}</div>` : ''}

    ${renderProductosSections(payload, {
      tituloProductos: 'Productos recibidos',
      tituloEnvases: 'Envases recibidos',
    })}

    ${renderDiferenciasTable(payload.diferencias)}
    ${renderCreditoBlock(totales)}

    <div class="section totals">
      ${renderTotalesBlock(totales, ivaPorcentaje)}
    </div>

    <div class="footer">La Ruta del Vino — recepción registrada automáticamente</div>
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

  const textDiferencias =
    payload.diferencias.length > 0
      ? [
          '',
          'Diferencias:',
          ...payload.diferencias.map(
            (d) =>
              `  ${d.codigo} ${d.nombre} x${d.cantidad} — ${d.motivo}${d.observaciones ? `: ${d.observaciones}` : ''}`,
          ),
        ].join('\n')
      : '';

  const text = [
    `Recepción ${payload.numero} — ${payload.proveedorNombre}`,
    `Recibida: ${formatDate(payload.fechaRecepcion)}`,
    `Ubicación: ${payload.ubicacionDestinoNombre}`,
    payload.observaciones ? `Observaciones: ${payload.observaciones}` : '',
    '',
    'Productos recibidos:',
    textLineas,
    textDiferencias,
    '',
    `Total a pagar: ${formatMoney(totales.total)}`,
  ]
    .filter(Boolean)
    .join('\n');

  return {
    subject: `Recepción ${payload.numero} — ${payload.proveedorNombre}`,
    html,
    text,
  };
}
