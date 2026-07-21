import { MotivoCompraDiferencia, TipoLineaDetalle } from '../generated/prisma/client';
import type { CompraMapped } from '../compras/compras.mapper';
import {
  calcularMontoIva,
  precioSinIva,
  subtotalLineaNeto,
  totalConIvaDesdeNeto,
} from '../common/impuestos.utils';
import { redondearMoneda, redondearTotalPagar } from '../common/moneda.utils';

export const MOTIVO_DIFERENCIA_LABELS: Record<MotivoCompraDiferencia, string> = {
  FALTANTE: 'Faltante',
  ROTURA: 'Rotura',
  SOBRANTE: 'Sobrante',
  OTRO: 'Otro',
};

export interface CompraLineaEmail {
  codigo: string;
  nombre: string;
  cantidad: number;
  precioUnitarioSinIva: number;
  subtotal: number;
}

export interface CompraTotalesEmail {
  subtotalProductos: number;
  subtotalEnvasesComprados: number;
  creditoNotas: number;
  proveedorCreditoDisponible: number;
  subtotal: number;
  descuentoPorcentaje: number;
  descuentoPorcentajeMonto: number;
  descuentoMonto: number;
  subtotalNetoConDescuento: number;
  montoIva: number;
  total: number;
}

export interface CompraDiferenciaEmail {
  codigo: string;
  nombre: string;
  cantidad: number;
  motivo: string;
  observaciones: string | null;
}

export interface CompraDocumentoEmailPayload {
  numero: string;
  proveedorNombre: string;
  proveedorCodigo: string;
  ubicacionDestinoNombre: string;
  observaciones: string | null;
  ivaPorcentaje: number;
  lineasMercaderia: CompraLineaEmail[];
  lineasEnvasesComprados: CompraLineaEmail[];
  totales: CompraTotalesEmail;
}

export const COMPRA_EMAIL_STYLES = `
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #1a1a1a; background: #f6f6f6; margin: 0; padding: 24px; line-height: 1.5; }
    .container { max-width: 640px; margin: 0 auto; background: #ffffff; padding: 32px; border-radius: 10px; }
    h1 { font-size: 22px; font-weight: 600; margin: 0 0 4px; letter-spacing: -0.02em; }
    .badge { display: inline-block; font-size: 12px; font-weight: 500; color: #666; background: #f0f0f0; padding: 4px 10px; border-radius: 999px; margin-bottom: 20px; }
    .meta { color: #555; font-size: 14px; margin-bottom: 8px; }
    .meta strong { color: #1a1a1a; font-weight: 500; }
    .section { margin-top: 28px; }
    .section-title { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; color: #999; margin-bottom: 12px; }
    table { width: 100%; border-collapse: collapse; font-size: 14px; }
    th { text-align: left; font-weight: 500; color: #999; font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; padding: 0 0 10px; border-bottom: 1px solid #ebebeb; }
    td { padding: 12px 0; border-bottom: 1px solid #f3f3f3; vertical-align: top; }
    tr:last-child td { border-bottom: none; }
    .num { text-align: right; white-space: nowrap; }
    .totals { margin-top: 8px; padding-top: 4px; }
    .totals-row { display: flex; justify-content: space-between; gap: 16px; padding: 5px 0; font-size: 14px; color: #444; }
    .totals-row.credit { color: #1a7f4b; }
    .totals-row.total { font-weight: 600; font-size: 18px; color: #1a1a1a; margin-top: 10px; padding-top: 14px; border-top: 1px solid #ebebeb; }
    .footer { margin-top: 32px; font-size: 12px; color: #aaa; text-align: center; }
`;

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function formatMoney(value: number): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
  }).format(value);
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }

  return new Intl.DateTimeFormat('es-AR').format(date);
}

export function calcularTotalesCompraEmail(
  compra: CompraMapped,
  ivaPorcentaje: number,
): CompraTotalesEmail {
  const netoLinea = (cantidad: number, precioConIva: number) =>
    subtotalLineaNeto(cantidad, precioConIva, ivaPorcentaje);

  const mercaderia = compra.detalles.filter(
    (d) => d.tipoLinea === TipoLineaDetalle.MERCADERIA,
  );
  const envasesComprados = compra.detalles.filter(
    (d) => d.tipoLinea === TipoLineaDetalle.ENVASE_COMPRADO,
  );

  const subtotalProductos = redondearMoneda(
    mercaderia.reduce(
      (acc, d) => acc + netoLinea(d.cantidad, d.precioUnitario),
      0,
    ),
  );
  const subtotalEnvasesComprados = redondearMoneda(
    envasesComprados.reduce(
      (acc, d) => acc + netoLinea(d.cantidad, d.precioUnitario),
      0,
    ),
  );

  const subtotalMercaderia = redondearMoneda(
    subtotalProductos + subtotalEnvasesComprados,
  );
  const creditoNotas = redondearMoneda(compra.creditoNotas ?? 0);
  const subtotalNeto = redondearMoneda(
    Math.max(0, subtotalMercaderia - (compra.creditoEnvases ?? 0) - creditoNotas),
  );
  const descuentoPorcentajeMonto = redondearMoneda(
    subtotalProductos * (compra.descuentoPorcentaje / 100),
  );
  const descuentoMonto = redondearMoneda(compra.descuento);
  const descuentoTotal = redondearMoneda(
    Math.min(subtotalNeto, descuentoMonto + descuentoPorcentajeMonto),
  );
  const subtotalNetoConDescuento = redondearMoneda(
    Math.max(0, subtotalNeto - descuentoTotal),
  );
  const montoIva = calcularMontoIva(subtotalNetoConDescuento, ivaPorcentaje);
  const total = redondearTotalPagar(
    totalConIvaDesdeNeto(subtotalNetoConDescuento, ivaPorcentaje),
  );

  return {
    subtotalProductos,
    subtotalEnvasesComprados,
    creditoNotas,
    proveedorCreditoDisponible: redondearMoneda(compra.proveedorCredito ?? 0),
    subtotal: subtotalNeto,
    descuentoPorcentaje: compra.descuentoPorcentaje,
    descuentoPorcentajeMonto,
    descuentoMonto,
    subtotalNetoConDescuento,
    montoIva,
    total,
  };
}

function mapLineaEmail(
  detalle: CompraMapped['detalles'][number],
  ivaPorcentaje: number,
): CompraLineaEmail {
  return {
    codigo: detalle.productoCodigo,
    nombre: detalle.productoNombre,
    cantidad: detalle.cantidad,
    precioUnitarioSinIva: precioSinIva(detalle.precioUnitario, ivaPorcentaje),
    subtotal: detalle.subtotal,
  };
}

export function buildCompraDocumentoPayload(
  compra: CompraMapped,
  ivaPorcentaje: number,
): CompraDocumentoEmailPayload {
  return {
    numero: compra.numero,
    proveedorNombre: compra.proveedorNombre,
    proveedorCodigo: compra.proveedorCodigo,
    ubicacionDestinoNombre: compra.ubicacionDestinoNombre,
    observaciones: compra.observaciones,
    ivaPorcentaje,
    lineasMercaderia: compra.detalles
      .filter((d) => d.tipoLinea === TipoLineaDetalle.MERCADERIA)
      .map((d) => mapLineaEmail(d, ivaPorcentaje)),
    lineasEnvasesComprados: compra.detalles
      .filter((d) => d.tipoLinea === TipoLineaDetalle.ENVASE_COMPRADO)
      .map((d) => mapLineaEmail(d, ivaPorcentaje)),
    totales: calcularTotalesCompraEmail(compra, ivaPorcentaje),
  };
}

export function mapDiferenciasEmail(
  compra: CompraMapped,
): CompraDiferenciaEmail[] {
  return compra.diferencias.map((diferencia) => ({
    codigo: diferencia.productoCodigo,
    nombre: diferencia.productoNombre,
    cantidad: diferencia.cantidad,
    motivo:
      MOTIVO_DIFERENCIA_LABELS[diferencia.motivo as MotivoCompraDiferencia] ??
      diferencia.motivo,
    observaciones: diferencia.observaciones,
  }));
}

export function renderLineasTable(
  lineas: CompraLineaEmail[],
  precioHeader: string,
): string {
  if (lineas.length === 0) {
    return '';
  }

  const rows = lineas
    .map(
      (linea) => `
      <tr>
        <td>${escapeHtml(`${linea.codigo} — ${linea.nombre}`)}</td>
        <td class="num">${linea.cantidad}</td>
        <td class="num">${formatMoney(linea.precioUnitarioSinIva)}</td>
        <td class="num">${formatMoney(linea.subtotal)}</td>
      </tr>`,
    )
    .join('');

  return `
    <table>
      <thead>
        <tr>
          <th>Producto</th>
          <th class="num">Cant.</th>
          <th class="num">${escapeHtml(precioHeader)}</th>
          <th class="num">Subtotal</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>`;
}

export function renderDiferenciasTable(
  diferencias: CompraDiferenciaEmail[],
): string {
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
    </table>`;
}

export function renderTotalesRow(
  label: string,
  value: string,
  options?: { credit?: boolean; total?: boolean },
): string {
  const className = [
    'totals-row',
    options?.credit ? 'credit' : '',
    options?.total ? 'total' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return `<div class="${className}"><span>${escapeHtml(label)}</span><span>${value}</span></div>`;
}

export function renderTotalesBlock(
  totales: CompraTotalesEmail,
  ivaPorcentaje: number,
): string {
  return [
    renderTotalesRow(
      'Subtotal productos (s/IVA)',
      formatMoney(totales.subtotalProductos),
    ),
    ...(totales.subtotalEnvasesComprados > 0
      ? [
          renderTotalesRow(
            'Envases comprados (s/IVA)',
            formatMoney(totales.subtotalEnvasesComprados),
          ),
        ]
      : []),
    ...(totales.creditoNotas > 0
      ? [
          renderTotalesRow(
            'Crédito por notas (s/IVA)',
            `−${formatMoney(totales.creditoNotas)}`,
            { credit: true },
          ),
        ]
      : []),
    renderTotalesRow('Subtotal (s/IVA)', formatMoney(totales.subtotal)),
    ...(totales.descuentoPorcentajeMonto > 0
      ? [
          renderTotalesRow(
            `Descuento (${totales.descuentoPorcentaje}%)`,
            formatMoney(totales.descuentoPorcentajeMonto),
          ),
        ]
      : []),
    ...(totales.descuentoMonto > 0
      ? [
          renderTotalesRow(
            'Descuento ($)',
            formatMoney(totales.descuentoMonto),
          ),
        ]
      : []),
    renderTotalesRow(
      'Subtotal neto (s/IVA)',
      formatMoney(totales.subtotalNetoConDescuento),
    ),
    renderTotalesRow(`IVA (${ivaPorcentaje}%)`, formatMoney(totales.montoIva)),
    renderTotalesRow('Total a pagar', formatMoney(totales.total), {
      total: true,
    }),
  ].join('');
}

export function renderCreditoBlock(totales: CompraTotalesEmail): string {
  if (totales.proveedorCreditoDisponible <= 0 && totales.creditoNotas <= 0) {
    return '';
  }

  return `<div class="section">
      <div class="section-title">Crédito del proveedor</div>
      <div class="meta">
        Saldo disponible (s/IVA): <strong>${formatMoney(totales.proveedorCreditoDisponible)}</strong><br />
        Crédito aplicado en esta compra (s/IVA):
        <strong class="credit">${totales.creditoNotas > 0 ? `−${formatMoney(totales.creditoNotas)}` : formatMoney(0)}</strong>
      </div>
    </div>`;
}

export function renderProductosSection(
  payload: CompraDocumentoEmailPayload,
  sectionTitle: string,
): string {
  return `
    <div class="section">
      <div class="section-title">${escapeHtml(sectionTitle)}</div>
      ${renderLineasTable(payload.lineasMercaderia, 'Precio unit. s/IVA')}
    </div>
    ${
      payload.lineasEnvasesComprados.length > 0
        ? `<div class="section">
            <div class="section-title">Envases comprados</div>
            ${renderLineasTable(payload.lineasEnvasesComprados, 'Precio compra s/IVA')}
          </div>`
        : ''
    }`;
}
