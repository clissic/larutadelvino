import { FormaPagoVenta, TipoLineaDetalle } from '../generated/prisma/client';
import type { VentaMapped } from '../ventas/ventas.mapper';
import {
  calcularMontoIva,
  precioSinIva,
  subtotalLineaNeto,
  totalConIvaDesdeNeto,
} from '../common/impuestos.utils';
import { redondearMoneda, redondearTotalPagar } from '../common/moneda.utils';
import {
  COMPRA_EMAIL_CSS,
  escapeHtml,
  formatDate,
  formatMoney,
  renderLineasTable,
  renderTotalesRow,
  type CompraLineaEmail,
} from './compra-email.shared';
import { medioPagoLabel } from './tesoreria-email.shared';

export interface VentaTotalesEmail {
  subtotalProductos: number;
  subtotalEnvasesVendidos: number;
  creditoEnvases: number;
  subtotal: number;
  descuentoPorcentaje: number;
  descuentoPorcentajeMonto: number;
  descuentoMonto: number;
  subtotalNetoConDescuento: number;
  montoIva: number;
  total: number;
}

export interface VentaAlertPayload {
  numero: string;
  clienteCodigo: string;
  clienteNombre: string;
  ubicacionOrigenNombre: string;
  fecha: string;
  fechaEntrega: string | null;
  formaPago: string;
  formaPagoLabel: string;
  medioPago: string | null;
  medioPagoLabel: string | null;
  observaciones: string | null;
  ivaPorcentaje: number;
  lineasMercaderia: CompraLineaEmail[];
  lineasEnvasesVendidos: CompraLineaEmail[];
  lineasCreditoEnvases: CompraLineaEmail[];
  totales: VentaTotalesEmail;
}

const FORMA_PAGO_LABEL: Record<FormaPagoVenta, string> = {
  CONTADO: 'Contado',
  CUENTA_CORRIENTE: 'Cuenta corriente',
};

function mapLineaEmail(
  detalle: VentaMapped['detalles'][number],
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

export function calcularTotalesVentaEmail(
  venta: VentaMapped,
  ivaPorcentaje: number,
): VentaTotalesEmail {
  const netoLinea = (cantidad: number, precioConIva: number) =>
    subtotalLineaNeto(cantidad, precioConIva, ivaPorcentaje);

  const mercaderia = venta.detalles.filter(
    (d) => d.tipoLinea === TipoLineaDetalle.MERCADERIA,
  );
  const envasesVendidos = venta.detalles.filter(
    (d) => d.tipoLinea === TipoLineaDetalle.ENVASE_VENDIDO,
  );
  const creditoEnvasesLineas = venta.detalles.filter(
    (d) =>
      d.tipoLinea === TipoLineaDetalle.ENVASE_ENTREGADO ||
      d.tipoLinea === TipoLineaDetalle.ENVASE_RECIBIDO,
  );

  const subtotalProductos = redondearMoneda(
    mercaderia.reduce(
      (acc, d) => acc + netoLinea(d.cantidad, d.precioUnitario),
      0,
    ),
  );
  const subtotalEnvasesVendidos = redondearMoneda(
    envasesVendidos.reduce(
      (acc, d) => acc + netoLinea(d.cantidad, d.precioUnitario),
      0,
    ),
  );
  const creditoEnvases = redondearMoneda(
    creditoEnvasesLineas.reduce(
      (acc, d) => acc + netoLinea(d.cantidad, d.precioUnitario),
      0,
    ),
  );

  const subtotalMercaderia = redondearMoneda(
    subtotalProductos + subtotalEnvasesVendidos,
  );
  const subtotalNeto = redondearMoneda(
    Math.max(0, subtotalMercaderia - creditoEnvases),
  );
  const descuentoPorcentajeMonto = redondearMoneda(
    subtotalProductos * (venta.descuentoPorcentaje / 100),
  );
  const descuentoMonto = redondearMoneda(venta.descuento);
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
    subtotalEnvasesVendidos,
    creditoEnvases,
    subtotal: subtotalNeto,
    descuentoPorcentaje: venta.descuentoPorcentaje,
    descuentoPorcentajeMonto,
    descuentoMonto,
    subtotalNetoConDescuento,
    montoIva,
    total,
  };
}

export function buildVentaAlertPayload(
  venta: VentaMapped,
  ivaPorcentaje: number,
): VentaAlertPayload {
  const formaPago = venta.formaPago as FormaPagoVenta;

  return {
    numero: venta.numero,
    clienteCodigo: venta.clienteCodigo,
    clienteNombre: venta.clienteNombre,
    ubicacionOrigenNombre: venta.ubicacionOrigenNombre,
    fecha: venta.fecha.toISOString(),
    fechaEntrega: venta.fechaEntrega
      ? venta.fechaEntrega.toISOString()
      : null,
    formaPago,
    formaPagoLabel: formaPago ? FORMA_PAGO_LABEL[formaPago] : '—',
    medioPago: venta.medioPago,
    medioPagoLabel: venta.medioPago ? medioPagoLabel(venta.medioPago) : null,
    observaciones: venta.observaciones,
    ivaPorcentaje,
    lineasMercaderia: venta.detalles
      .filter((d) => d.tipoLinea === TipoLineaDetalle.MERCADERIA)
      .map((d) => mapLineaEmail(d, ivaPorcentaje)),
    lineasEnvasesVendidos: venta.detalles
      .filter((d) => d.tipoLinea === TipoLineaDetalle.ENVASE_VENDIDO)
      .map((d) => mapLineaEmail(d, ivaPorcentaje)),
    lineasCreditoEnvases: venta.detalles
      .filter(
        (d) =>
          d.tipoLinea === TipoLineaDetalle.ENVASE_ENTREGADO ||
          d.tipoLinea === TipoLineaDetalle.ENVASE_RECIBIDO,
      )
      .map((d) => mapLineaEmail(d, ivaPorcentaje)),
    totales: calcularTotalesVentaEmail(venta, ivaPorcentaje),
  };
}

function renderTotalesVentaBlock(
  totales: VentaTotalesEmail,
  ivaPorcentaje: number,
): string {
  return [
    renderTotalesRow(
      'Subtotal productos (s/IVA)',
      formatMoney(totales.subtotalProductos),
    ),
    ...(totales.subtotalEnvasesVendidos > 0
      ? [
          renderTotalesRow(
            'Envases vendidos (s/IVA)',
            formatMoney(totales.subtotalEnvasesVendidos),
          ),
        ]
      : []),
    ...(totales.creditoEnvases > 0
      ? [
          renderTotalesRow(
            'Crédito por envases (s/IVA)',
            `−${formatMoney(totales.creditoEnvases)}`,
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
    renderTotalesRow('Total a cobrar', formatMoney(totales.total), {
      total: true,
    }),
  ].join('');
}

function renderVentaLineasSections(payload: VentaAlertPayload): string {
  const sections = [
    payload.lineasMercaderia.length > 0
      ? `<div class="section">
          <div class="section-title">Productos</div>
          ${renderLineasTable(payload.lineasMercaderia, 'Precio unit. s/IVA')}
        </div>`
      : '',
    payload.lineasEnvasesVendidos.length > 0
      ? `<div class="section">
          <div class="section-title">Envases vendidos</div>
          ${renderLineasTable(payload.lineasEnvasesVendidos, 'Precio venta s/IVA')}
        </div>`
      : '',
    payload.lineasCreditoEnvases.length > 0
      ? `<div class="section">
          <div class="section-title">Envases devueltos (crédito)</div>
          ${renderLineasTable(payload.lineasCreditoEnvases, 'Crédito unit. s/IVA')}
        </div>`
      : '',
  ].filter(Boolean);

  return sections.join('');
}

export function buildVentaEmail(payload: VentaAlertPayload): {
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
    <h1>Venta ${escapeHtml(payload.numero)}</h1>
    <div class="badge">Venta confirmada</div>
    <div class="meta"><strong>Cliente:</strong> ${escapeHtml(payload.clienteCodigo)} — ${escapeHtml(payload.clienteNombre)}</div>
    <div class="meta"><strong>Ubicación origen:</strong> ${escapeHtml(payload.ubicacionOrigenNombre)}</div>
    <div class="meta"><strong>Fecha:</strong> ${escapeHtml(formatDate(payload.fecha))}</div>
    ${payload.fechaEntrega ? `<div class="meta"><strong>Fecha de entrega:</strong> ${escapeHtml(formatDate(payload.fechaEntrega))}</div>` : ''}
    <div class="meta"><strong>Forma de pago:</strong> ${escapeHtml(payload.formaPagoLabel)}</div>
    ${payload.medioPagoLabel ? `<div class="meta"><strong>Medio de pago:</strong> ${escapeHtml(payload.medioPagoLabel)}</div>` : ''}
    ${payload.observaciones ? `<div class="meta"><strong>Observaciones:</strong> ${escapeHtml(payload.observaciones)}</div>` : ''}

    ${renderVentaLineasSections(payload)}

    <div class="section totals">
      ${renderTotalesVentaBlock(totales, ivaPorcentaje)}
    </div>

    <div class="footer">La Ruta del Vino — venta confirmada automáticamente</div>
  </div>
</body>
</html>`;

  const textLineas = [
    ...payload.lineasMercaderia.map(
      (l) =>
        `  ${l.codigo} ${l.nombre} x${l.cantidad} @ ${formatMoney(l.precioUnitarioSinIva)} = ${formatMoney(l.subtotal)}`,
    ),
    ...payload.lineasEnvasesVendidos.map(
      (l) =>
        `  [envase vendido] ${l.codigo} ${l.nombre} x${l.cantidad} = ${formatMoney(l.subtotal)}`,
    ),
    ...payload.lineasCreditoEnvases.map(
      (l) =>
        `  [envase devuelto] ${l.codigo} ${l.nombre} x${l.cantidad} = ${formatMoney(l.subtotal)}`,
    ),
  ].join('\n');

  const text = [
    `Venta ${payload.numero} — ${payload.clienteNombre}`,
    `Ubicación: ${payload.ubicacionOrigenNombre}`,
    `Fecha: ${formatDate(payload.fecha)}`,
    `Forma de pago: ${payload.formaPagoLabel}`,
    payload.medioPagoLabel ? `Medio: ${payload.medioPagoLabel}` : '',
    '',
    'Detalle:',
    textLineas,
    '',
    `Total a cobrar: ${formatMoney(totales.total)}`,
  ]
    .filter(Boolean)
    .join('\n');

  return {
    subject: `Venta ${payload.numero} — ${payload.clienteNombre}`,
    html,
    text,
  };
}
