import { buildWeeklyDigestEmail } from './weekly-template.util';

describe('buildWeeklyDigestEmail', () => {
  const baseReparto = {
    anio: 2026,
    semana: 25,
    fechaDesde: new Date('2026-06-15T00:00:00.000Z'),
    fechaHasta: new Date('2026-06-21T00:00:00.000Z'),
    gananciaBruta: 100000,
    gananciaBrutaBase: 100000,
    merchandiseNetSales: 200000,
    costOfGoodsSold: 100000,
    montoRepartido: 0,
    montoDisponible: 100000,
    empresa: { total: 0, count: 0 },
    vendedor: { total: 0, count: 0 },
    propietario: { total: 0, count: 0 },
  };

  it('muestra recordatorio si no hay reparto', () => {
    const email = buildWeeklyDigestEmail({
      weekLabel: 'Semana 25',
      stats: {
        ventasCount: 3,
        ventasTotal: 50000,
        comprasCount: 1,
        comprasTotal: 20000,
        cobranzasCount: 2,
        cobranzasTotal: 30000,
        pagosCount: 1,
        pagosTotal: 10000,
      },
      reparto: baseReparto,
      tieneReparto: false,
      frontendUrl: 'http://localhost:5173',
    });

    expect(email.html).toContain('aún no se calculó el reparto');
    expect(email.text).toContain('Pendiente');
  });

  it('muestra resumen de reparto si hay líneas', () => {
    const email = buildWeeklyDigestEmail({
      weekLabel: 'Semana 25',
      stats: {
        ventasCount: 0,
        ventasTotal: 0,
        comprasCount: 0,
        comprasTotal: 0,
        cobranzasCount: 0,
        cobranzasTotal: 0,
        pagosCount: 0,
        pagosTotal: 0,
      },
      reparto: {
        ...baseReparto,
        montoRepartido: 40000,
        empresa: { total: 20000, count: 1 },
        vendedor: { total: 10000, count: 1 },
        propietario: { total: 10000, count: 1 },
      },
      tieneReparto: true,
      frontendUrl: 'http://localhost:5173',
    });

    expect(email.html).toContain('Reparto de ganancias');
    expect(email.html).toContain('40.000');
  });
});
