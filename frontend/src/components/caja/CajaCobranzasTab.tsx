import { useCallback, useEffect, useMemo, useState } from 'react';
import { CobranzaDetailModal } from '../cobranzas/CobranzaDetailModal';
import { CobranzaFormModal } from '../cobranzas/CobranzaFormModal';
import { useAuth } from '../../context/AuthContext';
import { canWriteCobranzas } from '../../lib/permissions';
import {
  buildPeriodOptions,
  currentPeriod,
  parsePeriodValue,
  periodValue,
} from '../../lib/caja-periodo';
import { ApiError } from '../../services/api';
import { cajaService } from '../../services/caja.service';
import { cobranzasService } from '../../services/cobranzas.service';
import type { CajaCobroItem } from '../../types/caja';
import { labelMedioPagoCaja } from '../../types/caja';
import type {
  ClienteDeuda,
  ClienteOption,
  Cobranza,
  CobranzaPayload,
} from '../../types/cobranza';
import { formatFecha, formatMoneda } from '../../types/compra';
import { solicitarPdf } from '../../utils/pdf-placeholder';

export function CajaCobranzasTab() {
  const { user } = useAuth();
  const canEdit = canWriteCobranzas(user?.rol);
  const periodOptions = useMemo(() => buildPeriodOptions(), []);
  const [periodo, setPeriodo] = useState(currentPeriod);
  const [clientes, setClientes] = useState<ClienteOption[]>([]);
  const [clienteId, setClienteId] = useState('');
  const [deuda, setDeuda] = useState<ClienteDeuda | null>(null);
  const [cobranzas, setCobranzas] = useState<CajaCobroItem[]>([]);
  const [loadingClientes, setLoadingClientes] = useState(true);
  const [loadingDeuda, setLoadingDeuda] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [detailTarget, setDetailTarget] = useState<Cobranza | null>(null);
  const [anulandoId, setAnulandoId] = useState<string | null>(null);

  const loadCobranzas = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await cajaService.getCobranzas(
        periodo.mes,
        periodo.anio,
        clienteId || undefined,
      );
      setCobranzas(data);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudieron cargar las cobranzas',
      );
    } finally {
      setLoading(false);
    }
  }, [clienteId, periodo.anio, periodo.mes]);

  const loadDeuda = useCallback(async (id: string) => {
    if (!id) {
      setDeuda(null);
      return;
    }

    setLoadingDeuda(true);

    try {
      const data = await cobranzasService.getClienteDeuda(id);
      setDeuda(data);
    } catch {
      setDeuda(null);
    } finally {
      setLoadingDeuda(false);
    }
  }, []);

  const loadClientes = useCallback(async () => {
    setLoadingClientes(true);

    try {
      const data = await cobranzasService.listClientes();
      setClientes(data);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudieron cargar los clientes',
      );
    } finally {
      setLoadingClientes(false);
    }
  }, []);

  useEffect(() => {
    void loadClientes();
  }, [loadClientes]);

  useEffect(() => {
    void loadCobranzas();
  }, [loadCobranzas]);

  useEffect(() => {
    void loadDeuda(clienteId);
  }, [clienteId, loadDeuda]);

  const clienteSeleccionado = clientes.find((cliente) => cliente.id === clienteId);

  async function handleCreate(payload: CobranzaPayload) {
    setSaving(true);
    setError(null);

    try {
      await cobranzasService.create(payload);
      setFormOpen(false);
      await Promise.all([
        loadDeuda(clienteId),
        loadCobranzas(),
        loadClientes(),
      ]);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo registrar el cobro',
      );
      throw err;
    } finally {
      setSaving(false);
    }
  }

  async function handleView(cobro: CajaCobroItem) {
    try {
      const detail = await cobranzasService.get(cobro.id);
      setDetailTarget(detail);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo cargar el detalle del cobro',
      );
    }
  }

  async function handleAnular(cobro: CajaCobroItem) {
    if (
      !window.confirm(
        `¿Anular el recibo ${cobro.numeroRecibo}? Se revertirán los movimientos de cuenta corriente.`,
      )
    ) {
      return;
    }

    setAnulandoId(cobro.id);
    setError(null);

    try {
      await cobranzasService.anular(cobro.id);
      await Promise.all([
        loadDeuda(clienteId),
        loadCobranzas(),
        loadClientes(),
      ]);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo anular el cobro',
      );
    } finally {
      setAnulandoId(null);
    }
  }

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
        <div className="d-flex flex-wrap gap-3 align-items-end">
          <div style={{ minWidth: 220 }}>
            <label htmlFor="periodo-cobranzas" className="form-label">
              Período
            </label>
            <select
              id="periodo-cobranzas"
              className="form-select"
              value={periodValue(periodo)}
              onChange={(event) => setPeriodo(parsePeriodValue(event.target.value))}
              disabled={loading}
            >
              {periodOptions.map((option) => (
                <option
                  key={periodValue(option)}
                  value={periodValue(option)}
                >
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div style={{ minWidth: 280 }}>
            <label htmlFor="cliente-cobranza" className="form-label">
              Cliente
            </label>
            <select
              id="cliente-cobranza"
              className="form-select"
              value={clienteId}
              onChange={(e) => setClienteId(e.target.value)}
              disabled={loadingClientes}
            >
              <option value="">Todos los clientes</option>
              {clientes.map((cliente) => (
                <option key={cliente.id} value={cliente.id}>
                  {cliente.codigo} — {cliente.razonSocial}
                </option>
              ))}
            </select>
          </div>

          {canEdit ? (
            <div style={{ minWidth: 200 }}>
              <label htmlFor="cliente-monto-adeudado" className="form-label">
                Monto adeudado
              </label>
              <input
                id="cliente-monto-adeudado"
                type="text"
                className="form-control"
                disabled
                placeholder="Seleccionar cliente"
                value={
                  clienteSeleccionado
                    ? formatMoneda(clienteSeleccionado.saldoCuentaCorriente)
                    : ''
                }
              />
            </div>
          ) : null}
        </div>

        {canEdit ? (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setFormOpen(true)}
            disabled={!clienteId || loadingDeuda || saving}
          >
            <i className="bi bi-plus-lg me-2" />
            Registrar cobro
          </button>
        ) : null}
      </div>

      {error ? (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Cargando...</span>
          </div>
        </div>
      ) : cobranzas.length === 0 ? (
        <p className="text-muted mb-0">
          No hay cobranzas con fecha efectiva en este período.
        </p>
      ) : (
        <div className="card border-0 shadow-sm app-data-table-card">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Recibo</th>
                  <th>Cliente</th>
                  <th>Fecha</th>
                  <th>Fecha efectiva</th>
                  <th>Medio</th>
                  <th className="text-end">Monto</th>
                  <th className="text-end">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {cobranzas.map((cobro) => (
                  <tr key={cobro.id}>
                    <td className="fw-medium">{cobro.numeroRecibo}</td>
                    <td>
                      {cobro.clienteCodigo} — {cobro.clienteNombre}
                    </td>
                    <td>{formatFecha(cobro.fecha)}</td>
                    <td>{formatFecha(cobro.fechaEfectiva)}</td>
                    <td>{labelMedioPagoCaja(cobro.medioPago)}</td>
                    <td className="text-end">{formatMoneda(cobro.monto)}</td>
                    <td className="text-end">
                      <div className="btn-group btn-group-sm">
                        <button
                          type="button"
                          className="btn btn-outline-secondary"
                          onClick={() => void handleView(cobro)}
                          title="Ver"
                        >
                          <i className="bi bi-eye" />
                        </button>
                        {(!cobro.estado || cobro.estado === 'ACTIVA') &&
                        canEdit ? (
                          <button
                            type="button"
                            className="btn btn-outline-danger"
                            title="Anular"
                            disabled={anulandoId === cobro.id}
                            onClick={() => void handleAnular(cobro)}
                          >
                            {anulandoId === cobro.id ? (
                              <span
                                className="spinner-border spinner-border-sm"
                                role="status"
                                aria-hidden="true"
                              />
                            ) : (
                              <i className="bi bi-x-circle" />
                            )}
                          </button>
                        ) : null}
                        <button
                          type="button"
                          className="btn btn-outline-secondary"
                          title="Descargar PDF"
                          onClick={() =>
                            solicitarPdf('cobranza', cobro.estado ?? 'ACTIVA')
                          }
                        >
                          <i className="bi bi-file-earmark-pdf" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <CobranzaFormModal
        show={formOpen}
        clienteId={clienteId}
        deuda={deuda}
        saving={saving}
        onClose={() => setFormOpen(false)}
        onSubmit={handleCreate}
      />

      <CobranzaDetailModal
        show={Boolean(detailTarget)}
        cobranza={detailTarget}
        onClose={() => setDetailTarget(null)}
      />
    </>
  );
}
