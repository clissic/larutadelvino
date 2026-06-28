import { useCallback, useEffect, useMemo, useState } from 'react';
import { KpiSecondaryCard } from '../dashboard/KpiSecondaryCard';
import { RepartoDestinoModal } from './RepartoDestinoModal';
import { useAuth } from '../../context/AuthContext';
import { canWriteCatalogo } from '../../lib/permissions';
import {
  buildPeriodOptions,
  currentPeriod,
} from '../../lib/caja-periodo';
import { buildWeekOptions, getCurrentISOWeek } from '../../lib/week';
import { ApiError } from '../../services/api';
import { cajaService } from '../../services/caja.service';
import type {
  CajaMovimiento,
  CajaResumen,
  RepartoDestino,
  RepartoResumenSemanal,
} from '../../types/caja';
import { labelMedioPagoCaja } from '../../types/caja';
import { formatFecha, formatMoneda } from '../../types/compra';

export function CajaResumenTab() {
  const { user } = useAuth();
  const canEditReparto = canWriteCatalogo(user?.rol);
  const periodOptions = useMemo(() => buildPeriodOptions(), []);
  const weekOptions = useMemo(() => buildWeekOptions(), []);
  const [periodo, setPeriodo] = useState(currentPeriod);
  const [semana, setSemana] = useState(getCurrentISOWeek);
  const [resumen, setResumen] = useState<CajaResumen | null>(null);
  const [repartoResumen, setRepartoResumen] = useState<RepartoResumenSemanal | null>(
    null,
  );
  const [movimientos, setMovimientos] = useState<CajaMovimiento[]>([]);
  const [loadingMensual, setLoadingMensual] = useState(true);
  const [loadingReparto, setLoadingReparto] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalDestino, setModalDestino] = useState<RepartoDestino | null>(null);

  const loadMensual = useCallback(async () => {
    setLoadingMensual(true);
    setError(null);

    try {
      const [resumenData, movimientosData] = await Promise.all([
        cajaService.getResumen(periodo.mes, periodo.anio),
        cajaService.getMovimientos(periodo.mes, periodo.anio),
      ]);
      setResumen(resumenData);
      setMovimientos(movimientosData);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo cargar el resumen de caja',
      );
    } finally {
      setLoadingMensual(false);
    }
  }, [periodo.anio, periodo.mes]);

  const loadReparto = useCallback(async () => {
    setLoadingReparto(true);

    try {
      const data = await cajaService.getRepartoResumen(semana.anio, semana.semana);
      setRepartoResumen(data);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo cargar el reparto semanal',
      );
    } finally {
      setLoadingReparto(false);
    }
  }, [semana.anio, semana.semana]);

  useEffect(() => {
    void loadMensual();
  }, [loadMensual]);

  useEffect(() => {
    void loadReparto();
  }, [loadReparto]);

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
        <div style={{ minWidth: 220 }}>
          <label htmlFor="periodo-caja" className="form-label">
            Período mensual
          </label>
          <select
            id="periodo-caja"
            className="form-select"
            value={`${periodo.anio}-${periodo.mes}`}
            onChange={(event) => {
              const [anio, mes] = event.target.value.split('-').map(Number);
              setPeriodo({ mes, anio });
            }}
            disabled={loadingMensual}
          >
            {periodOptions.map((option) => (
              <option
                key={`${option.anio}-${option.mes}`}
                value={`${option.anio}-${option.mes}`}
              >
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error ? (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      ) : null}

      {loadingMensual ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Cargando...</span>
          </div>
        </div>
      ) : resumen ? (
        <>
          <div className="row row-cols-1 row-cols-md-2 row-cols-xl-4 g-3 mb-4">
            <div className="col">
              <KpiSecondaryCard
                label="Cobros del mes"
                ivaBase="con"
                value={formatMoneda(resumen.cobrosTotal)}
                icon="bi-arrow-down-circle"
                variant="success"
                subtitle={`${resumen.cobrosCount} movimientos`}
              />
            </div>
            <div className="col">
              <KpiSecondaryCard
                label="Pagos del mes"
                ivaBase="con"
                value={formatMoneda(resumen.pagosTotal)}
                icon="bi-arrow-up-circle"
                variant="danger"
                subtitle={`${resumen.pagosCount} movimientos (fecha efectiva)`}
              />
            </div>
            <div className="col">
              <KpiSecondaryCard
                label="Ganancia líquida"
                ivaBase="con"
                value={formatMoneda(resumen.gananciaLiquida)}
                icon="bi-cash-stack"
                variant="info"
                subtitle="Cobros − pagos del período"
              />
            </div>
            <div className="col">
              <KpiSecondaryCard
                label="Ganancia bruta (ventas)"
                ivaBase="sin"
                value={formatMoneda(resumen.gananciaBruta)}
                icon="bi-graph-up-arrow"
                variant="success"
                subtitle={`CPV (s/IVA) ${formatMoneda(resumen.costOfGoodsSold)}`}
              />
            </div>
          </div>

          <h5 className="mb-3">Movimientos del período</h5>

          {movimientos.length === 0 ? (
            <p className="text-muted">No hay movimientos en este período.</p>
          ) : (
            <div className="card border-0 shadow-sm app-data-table-card mb-5">
              <div className="table-responsive">
                <table className="table table-sm table-hover align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Tipo</th>
                      <th>Concepto</th>
                      <th>Medio</th>
                      <th className="text-end">Ingreso (c/IVA)</th>
                      <th className="text-end">Egreso (c/IVA)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {movimientos.map((movimiento) => (
                      <tr key={movimiento.id}>
                        <td>{formatFecha(movimiento.fecha)}</td>
                        <td>
                          <span
                            className={`badge ${
                              movimiento.tipo === 'COBRO'
                                ? 'text-bg-success'
                                : 'text-bg-danger'
                            }`}
                          >
                            {movimiento.tipo === 'COBRO' ? 'Cobro' : 'Pago'}
                          </span>
                        </td>
                        <td>{movimiento.descripcion}</td>
                        <td>{labelMedioPagoCaja(movimiento.medioPago)}</td>
                        <td className="text-end">
                          {movimiento.ingreso > 0
                            ? formatMoneda(movimiento.ingreso)
                            : '—'}
                        </td>
                        <td className="text-end">
                          {movimiento.egreso > 0
                            ? formatMoneda(movimiento.egreso)
                            : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      ) : null}

      <hr className="my-4" />

      <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-3">
        <div>
          <h5 className="mb-1">Reparto semanal</h5>
          <p className="text-muted small mb-0">
            Reparto manual sobre la ganancia bruta de la semana (lun–dom, ISO).
          </p>
        </div>
        <div style={{ minWidth: 280 }}>
          <label htmlFor="semana-reparto" className="form-label">
            Semana
          </label>
          <select
            id="semana-reparto"
            className="form-select"
            value={`${semana.anio}-${semana.semana}`}
            onChange={(event) => {
              const [anio, semanaNum] = event.target.value.split('-').map(Number);
              setSemana({ anio, semana: semanaNum });
            }}
            disabled={loadingReparto}
          >
            {weekOptions.map((option) => (
              <option
                key={`${option.anio}-${option.semana}`}
                value={`${option.anio}-${option.semana}`}
              >
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loadingReparto ? (
        <div className="text-center py-4">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Cargando reparto...</span>
          </div>
        </div>
      ) : repartoResumen ? (
        <>
          <div className="d-flex flex-wrap gap-4 mb-3 small text-muted">
            <span>
              Ganancia bruta semana (s/IVA):{' '}
              <strong className="text-body">
                {formatMoneda(repartoResumen.gananciaBruta)}
              </strong>
            </span>
            <span>
              Disponible para repartir (s/IVA):{' '}
              <strong className="text-primary">
                {formatMoneda(repartoResumen.montoDisponible)}
              </strong>
            </span>
          </div>

          {repartoResumen.gananciaBruta < 0 ? (
            <div className="alert alert-warning" role="alert">
              La ganancia bruta de la semana es negativa; no hay base para
              repartir hasta que sea positiva.
            </div>
          ) : null}

          <div className="row row-cols-1 row-cols-md-3 g-3 mb-4">
            <div className="col">
              <KpiSecondaryCard
                label="Reparto vendedor"
                ivaBase="sin"
                value={formatMoneda(repartoResumen.vendedor.total)}
                icon="bi-person-badge"
                variant="warning"
                subtitle={`${repartoResumen.vendedor.count} líneas`}
                onClick={() => setModalDestino('VENDEDOR')}
              />
            </div>
            <div className="col">
              <KpiSecondaryCard
                label="Reparto empresa"
                ivaBase="sin"
                value={formatMoneda(repartoResumen.empresa.total)}
                icon="bi-building"
                variant="default"
                subtitle={`${repartoResumen.empresa.count} líneas`}
                onClick={() => setModalDestino('EMPRESA')}
              />
            </div>
            <div className="col">
              <KpiSecondaryCard
                label="Mi reparto"
                ivaBase="sin"
                value={formatMoneda(repartoResumen.propietario.total)}
                icon="bi-person-circle"
                variant="info"
                subtitle={`${repartoResumen.propietario.count} líneas`}
                onClick={() => setModalDestino('PROPIETARIO')}
              />
            </div>
          </div>
        </>
      ) : null}

      {modalDestino ? (
        <RepartoDestinoModal
          show={Boolean(modalDestino)}
          destino={modalDestino}
          semana={semana}
          resumen={repartoResumen}
          canEdit={canEditReparto}
          onClose={() => setModalDestino(null)}
          onChanged={loadReparto}
        />
      ) : null}
    </>
  );
}
