import { ALERTA_TIPOS, type AlertaTipo } from './notifications.types';
import {
  buildCompraSolicitadaEmail,
  type CompraSolicitadaAlertPayload,
} from './compra-solicitada-email.util';
import {
  buildCompraRecibidaEmail,
  type CompraRecibidaAlertPayload,
} from './compra-recibida-email.util';
import {
  buildCobranzaEmail,
  type CobranzaAlertPayload,
} from './cobranza-email.util';
import {
  buildPagoProveedorEmail,
  type PagoProveedorAlertPayload,
} from './pago-proveedor-email.util';
import {
  buildVentaEmail,
  type VentaAlertPayload,
} from './venta-email.util';
import {
  buildChequeClienteAcreditadoEmail,
  buildChequeProveedorDebitadoEmail,
  type ChequeClienteAcreditadoPayload,
  type ChequeProveedorDebitadoPayload,
} from './cheque-efectivizado-email.util';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatMoney(value: unknown): string {
  const num = Number(value);
  if (!Number.isFinite(num)) {
    return '—';
  }

  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
  }).format(num);
}

function formatDate(value: unknown): string {
  if (!value) {
    return '—';
  }

  const date = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return new Intl.DateTimeFormat('es-AR').format(date);
}

function str(payload: Record<string, unknown>, key: string): string {
  const value = payload[key];
  return value === undefined || value === null ? '—' : String(value);
}

function wrapHtml(title: string, body: string): string {
  return `<!DOCTYPE html>
<html lang="es">
<head><meta charset="utf-8" />
<style>
  body { font-family: Arial, sans-serif; color: #222; line-height: 1.5; }
  h1 { font-size: 1.1rem; }
  table { border-collapse: collapse; margin-top: 0.75rem; }
  th, td { border: 1px solid #ddd; padding: 0.35rem 0.5rem; text-align: left; }
  th { background: #f5f5f5; }
</style>
</head>
<body>
  <h1>${escapeHtml(title)}</h1>
  ${body}
</body>
</html>`;
}

export function buildInstantEmail(
  tipo: AlertaTipo,
  payload: Record<string, unknown>,
): { subject: string; html: string; text: string } {
  switch (tipo) {
    case ALERTA_TIPOS.VENTA_CONFIRMADA: {
      const email = buildVentaEmail(payload as unknown as VentaAlertPayload);
      return email;
    }

    case ALERTA_TIPOS.COMPRA_SOLICITADA: {
      const email = buildCompraSolicitadaEmail(
        payload as unknown as CompraSolicitadaAlertPayload,
      );
      return email;
    }

    case ALERTA_TIPOS.COMPRA_RECIBIDA: {
      const email = buildCompraRecibidaEmail(
        payload as unknown as CompraRecibidaAlertPayload,
      );
      return email;
    }

    case ALERTA_TIPOS.COMPRA_CANCELADA:
      return {
        subject: `Compra cancelada — ${str(payload, 'numero')}`,
        html: wrapHtml(
          'Compra cancelada',
          `<p><strong>Proveedor:</strong> ${escapeHtml(str(payload, 'proveedorNombre'))}</p>
           <p>${escapeHtml(str(payload, 'detalle'))}</p>`,
        ),
        text: `Compra ${str(payload, 'numero')} cancelada`,
      };

    case ALERTA_TIPOS.NC_CONFIRMADA:
      return {
        subject: `Nota de crédito confirmada — ${str(payload, 'numero')}`,
        html: wrapHtml(
          'Nota de crédito confirmada',
          `<p><strong>Proveedor:</strong> ${escapeHtml(str(payload, 'proveedorNombre'))}</p>
           <p><strong>Subtotal s/IVA:</strong> ${formatMoney(payload.subtotal)}</p>`,
        ),
        text: `NC ${str(payload, 'numero')} confirmada — ${str(payload, 'proveedorNombre')}`,
      };

    case ALERTA_TIPOS.STOCK_BAJO:
      return {
        subject: `Bajo stock — ${str(payload, 'productoNombre')}`,
        html: wrapHtml(
          'Producto con bajo stock',
          `<p><strong>Producto:</strong> ${escapeHtml(str(payload, 'productoNombre'))}</p>
           <p><strong>Ubicación:</strong> ${escapeHtml(str(payload, 'ubicacionNombre'))}</p>
           <p><strong>Cantidad actual:</strong> ${escapeHtml(str(payload, 'cantidad'))}</p>
           <p><strong>Umbral:</strong> ${escapeHtml(str(payload, 'umbral'))}</p>`,
        ),
        text: `Bajo stock: ${str(payload, 'productoNombre')} en ${str(payload, 'ubicacionNombre')} (${str(payload, 'cantidad')} u.)`,
      };

    case ALERTA_TIPOS.COBRANZA_REGISTRADA: {
      const email = buildCobranzaEmail(
        payload as unknown as CobranzaAlertPayload,
      );
      return email;
    }

    case ALERTA_TIPOS.PAGO_PROVEEDOR_REGISTRADO: {
      const email = buildPagoProveedorEmail(
        payload as unknown as PagoProveedorAlertPayload,
      );
      return email;
    }

    case ALERTA_TIPOS.CHEQUE_CLIENTE_ACREDITADO: {
      const email = buildChequeClienteAcreditadoEmail(
        payload as unknown as ChequeClienteAcreditadoPayload,
      );
      return email;
    }

    case ALERTA_TIPOS.CHEQUE_PROVEEDOR_DEBITADO: {
      const email = buildChequeProveedorDebitadoEmail(
        payload as unknown as ChequeProveedorDebitadoPayload,
      );
      return email;
    }

    default:
      return {
        subject: `Alerta — ${tipo}`,
        html: wrapHtml('Alerta', `<pre>${escapeHtml(JSON.stringify(payload, null, 2))}</pre>`),
        text: `Alerta ${tipo}: ${JSON.stringify(payload)}`,
      };
  }
}
