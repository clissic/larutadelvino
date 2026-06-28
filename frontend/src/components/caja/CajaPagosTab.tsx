import { useCallback, useEffect, useMemo, useState } from 'react';
import { RegistrarPagoProveedorModal } from '../proveedores/RegistrarPagoProveedorModal';
import { useAuth } from '../../context/AuthContext';
import { canWriteCatalogo } from '../../lib/permissions';
import {
  buildPeriodOptions,
  currentPeriod,
  parsePeriodValue,
  periodValue,
} from '../../lib/caja-periodo';
import { ApiError } from '../../services/api';
import { cajaService } from '../../services/caja.service';
import { proveedoresService } from '../../services/proveedores.service';
import type { CajaPagoItem } from '../../types/caja';
import { labelMedioPagoCaja } from '../../types/caja';
import type { Proveedor, RegistrarPagoProveedorPayload } from '../../services/proveedores.service';
import { formatFecha, formatMoneda } from '../../types/compra';

export function CajaPagosTab() {
  const { user } = useAuth();
  const canEdit = canWriteCatalogo(user?.rol);
  const periodOptions = useMemo(() => buildPeriodOptions(), []);
  const [periodo, setPeriodo] = useState(currentPeriod);
  const [pagos, setPagos] = useState<CajaPagoItem[]>([]);
  const [proveedores, setProveedores] = useState<Proveedor[]>([]);
  const [proveedorId, setProveedorId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagoModalOpen, setPagoModalOpen] = useState(false);
  const [registrandoPago, setRegistrandoPago] = useState(false);

  const loadPagos = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await cajaService.getPagos(
        periodo.mes,
        periodo.anio,
        proveedorId || undefined,
      );
      setPagos(data);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudieron cargar los pagos',
      );
    } finally {
      setLoading(false);
    }
  }, [periodo.anio, periodo.mes, proveedorId]);

  const loadProveedores = useCallback(async () => {
    try {
      const data = await proveedoresService.list();
      setProveedores(data);
    } catch {
      setProveedores([]);
    }
  }, []);

  useEffect(() => {
    void loadPagos();
  }, [loadPagos]);

  useEffect(() => {
    void loadProveedores();
  }, [loadProveedores]);

  const proveedorSeleccionado = proveedores.find((p) => p.id === proveedorId);

  async function handleRegistrarPago(payload: RegistrarPagoProveedorPayload) {
    if (!proveedorId) {
      return;
    }

    setRegistrandoPago(true);
    setError(null);

    try {
      await proveedoresService.registrarPago(proveedorId, payload);
      setPagoModalOpen(false);
      await Promise.all([loadPagos(), loadProveedores()]);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo registrar el pago',
      );
    } finally {
      setRegistrandoPago(false);
    }
  }

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
        <div className="d-flex flex-wrap gap-3 align-items-end">
          <div style={{ minWidth: 220 }}>
            <label htmlFor="periodo-pagos" className="form-label">
              Período
            </label>
            <select
              id="periodo-pagos"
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
            <label htmlFor="proveedor-pago" className="form-label">
              Proveedor
            </label>
            <select
              id="proveedor-pago"
              className="form-select"
              value={proveedorId}
              onChange={(e) => setProveedorId(e.target.value)}
            >
              <option value="">Todos los proveedores</option>
              {proveedores.map((proveedor) => (
                <option key={proveedor.id} value={proveedor.id}>
                  {proveedor.codigo} — {proveedor.razonSocial}
                </option>
              ))}
            </select>
          </div>

          {canEdit ? (
            <div style={{ minWidth: 200 }}>
              <label htmlFor="proveedor-monto-adeudado" className="form-label">
                Monto adeudado
              </label>
              <input
                id="proveedor-monto-adeudado"
                type="text"
                className="form-control"
                disabled
                placeholder="Seleccionar proveedor"
                value={
                  proveedorSeleccionado
                    ? formatMoneda(proveedorSeleccionado.montoAdeudado)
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
            onClick={() => setPagoModalOpen(true)}
            disabled={!proveedorId || registrandoPago}
          >
            <i className="bi bi-plus-lg me-2" />
            Registrar pago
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
      ) : pagos.length === 0 ? (
        <p className="text-muted mb-0">
          No hay pagos con fecha efectiva en este período.
        </p>
      ) : (
        <div className="card border-0 shadow-sm app-data-table-card">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Recibo</th>
                  <th>Proveedor</th>
                  <th>Fecha</th>
                  <th>Fecha efectiva</th>
                  <th>Medio</th>
                  <th className="text-end">Monto</th>
                </tr>
              </thead>
              <tbody>
                {pagos.map((pago) => (
                  <tr key={pago.id}>
                    <td className="fw-medium">{pago.numeroRecibo}</td>
                    <td>
                      {pago.proveedorCodigo} — {pago.proveedorNombre}
                    </td>
                    <td>{formatFecha(pago.fecha)}</td>
                    <td>{formatFecha(pago.fechaEfectiva)}</td>
                    <td>{labelMedioPagoCaja(pago.medioPago)}</td>
                    <td className="text-end">{formatMoneda(pago.monto)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <RegistrarPagoProveedorModal
        show={pagoModalOpen}
        proveedorNombre={proveedorSeleccionado?.razonSocial ?? ''}
        montoSugerido={proveedorSeleccionado?.montoAdeudado ?? 0}
        saving={registrandoPago}
        onClose={() => setPagoModalOpen(false)}
        onSubmit={handleRegistrarPago}
      />
    </>
  );
}
