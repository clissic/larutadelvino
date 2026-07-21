import type { RepartoResumenSemanal } from '../caja/caja.types';
import { formatWeekLabel } from '../common/week.utils';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatMoney(value: number): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
  }).format(value);
}

export interface WeeklyDigestStats {
  ventasCount: number;
  ventasTotal: number;
  comprasCount: number;
  comprasTotal: number;
  cobranzasCount: number;
  cobranzasTotal: number;
  pagosCount: number;
  pagosTotal: number;
}

export interface WeeklyDigestInput {
  weekLabel: string;
  stats: WeeklyDigestStats;
  reparto: RepartoResumenSemanal;
  tieneReparto: boolean;
  frontendUrl: string;
}

export function buildWeeklyDigestEmail(input: WeeklyDigestInput): {
  subject: string;
  html: string;
  text: string;
} {
  const repartoSection = input.tieneReparto
    ? `<h2>Reparto de ganancias</h2>
       <p><strong>Ganancia bruta:</strong> ${formatMoney(input.reparto.gananciaBruta)}</p>
       <p><strong>Repartido:</strong> ${formatMoney(input.reparto.montoRepartido)} ·
          <strong>Disponible:</strong> ${formatMoney(input.reparto.montoDisponible)}</p>
       <table>
         <thead><tr><th>Destino</th><th>Monto</th><th>Líneas</th></tr></thead>
         <tbody>
           <tr><td>Empresa</td><td>${formatMoney(input.reparto.empresa.total)}</td><td>${input.reparto.empresa.count}</td></tr>
           <tr><td>Vendedor</td><td>${formatMoney(input.reparto.vendedor.total)}</td><td>${input.reparto.vendedor.count}</td></tr>
           <tr><td>Propietario</td><td>${formatMoney(input.reparto.propietario.total)}</td><td>${input.reparto.propietario.count}</td></tr>
         </tbody>
       </table>`
    : `<h2>Reparto de ganancias</h2>
       <p style="color:#a00;"><strong>Recordatorio:</strong> aún no se calculó el reparto de ${escapeHtml(input.weekLabel)}.</p>
       <p>Ingresá a Caja → Resumen para cargar las líneas de reparto de esta semana.</p>`;

  const html = `<!DOCTYPE html>
<html lang="es">
<head><meta charset="utf-8" />
<style>
  body { font-family: Arial, sans-serif; color: #222; line-height: 1.4; }
  h1 { font-size: 1.2rem; }
  h2 { font-size: 1rem; margin-top: 1.5rem; border-bottom: 1px solid #ddd; }
  table { border-collapse: collapse; width: 100%; margin: 0.5rem 0; font-size: 0.875rem; }
  th, td { border: 1px solid #ddd; padding: 0.35rem 0.5rem; text-align: left; }
  th { background: #f5f5f5; }
</style>
</head>
<body>
  <h1>Resumen semanal — ${escapeHtml(input.weekLabel)}</h1>
  <p><a href="${escapeHtml(input.frontendUrl)}">${escapeHtml(input.frontendUrl)}</a></p>
  <h2>Operaciones de la semana</h2>
  <table>
    <thead><tr><th>Concepto</th><th>Cantidad</th><th>Total</th></tr></thead>
    <tbody>
      <tr><td>Ventas confirmadas</td><td>${input.stats.ventasCount}</td><td>${formatMoney(input.stats.ventasTotal)}</td></tr>
      <tr><td>Compras recibidas</td><td>${input.stats.comprasCount}</td><td>${formatMoney(input.stats.comprasTotal)}</td></tr>
      <tr><td>Cobranzas (fecha efectiva)</td><td>${input.stats.cobranzasCount}</td><td>${formatMoney(input.stats.cobranzasTotal)}</td></tr>
      <tr><td>Pagos a proveedores (fecha efectiva)</td><td>${input.stats.pagosCount}</td><td>${formatMoney(input.stats.pagosTotal)}</td></tr>
    </tbody>
  </table>
  ${repartoSection}
</body>
</html>`;

  const text = [
    `Resumen semanal — ${input.weekLabel}`,
    `Ventas: ${input.stats.ventasCount} (${formatMoney(input.stats.ventasTotal)})`,
    `Compras: ${input.stats.comprasCount} (${formatMoney(input.stats.comprasTotal)})`,
    input.tieneReparto
      ? `Reparto realizado: ${formatMoney(input.reparto.montoRepartido)}`
      : `Pendiente: calcular reparto de ${input.weekLabel}`,
  ].join('\n');

  return {
    subject: `Resumen semanal — ${input.weekLabel}`,
    html,
    text,
  };
}

export function buildWeeklyPeriodoKey(anio: number, semana: number): string {
  return `${anio}-${semana}`;
}

export { formatWeekLabel };
