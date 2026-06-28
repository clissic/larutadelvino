import { type FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { ApiError } from '../../services/api';
import { cajaService } from '../../services/caja.service';
import { resolveMontoLinea } from '../../lib/week';
import type {
  RepartoDestino,
  RepartoLinea,
  RepartoModoLinea,
  RepartoResumenSemanal,
} from '../../types/caja';
import {
  labelRepartoDestino,
  labelRepartoModo,
  REPARTO_MODO_LABELS,
} from '../../types/caja';
import { formatFecha, formatMoneda } from '../../types/compra';
import { indicadorLabel } from '../../utils/indicador-iva';

interface RepartoDestinoModalProps {
  show: boolean;
  destino: RepartoDestino;
  semana: { anio: number; semana: number };
  resumen: RepartoResumenSemanal | null;
  canEdit: boolean;
  onClose: () => void;
  onChanged: () => Promise<void>;
}

export function RepartoDestinoModal({
  show,
  destino,
  semana,
  resumen,
  canEdit,
  onClose,
  onChanged,
}: RepartoDestinoModalProps) {
  const [lineas, setLineas] = useState<RepartoLinea[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [modo, setModo] = useState<RepartoModoLinea>('PORCENTAJE');
  const [valor, setValor] = useState('');
  const [observaciones, setObservaciones] = useState('');

  const loadLineas = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await cajaService.getRepartoLineas(
        semana.anio,
        semana.semana,
        destino,
      );
      setLineas(data);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudieron cargar las líneas de reparto',
      );
    } finally {
      setLoading(false);
    }
  }, [destino, semana.anio, semana.semana]);

  useEffect(() => {
    if (show) {
      setModo('PORCENTAJE');
      setValor('');
      setObservaciones('');
      void loadLineas();
    }
  }, [show, loadLineas]);

  const montoPreview = useMemo(() => {
    if (!resumen || !valor) {
      return 0;
    }

    const numero = Number(valor);
    if (Number.isNaN(numero) || numero <= 0) {
      return 0;
    }

    return resolveMontoLinea(modo, numero, resumen.gananciaBruta);
  }, [modo, resumen, valor]);

  const disponible = resumen?.montoDisponible ?? 0;
  const excedeDisponible = montoPreview > disponible + 0.01;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    if (!resumen || !canEdit || excedeDisponible || montoPreview <= 0) {
      return;
    }

    const numero = Number(valor);
    if (Number.isNaN(numero) || numero <= 0) {
      return;
    }

    if (modo === 'PORCENTAJE' && (numero <= 0 || numero > 100)) {
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await cajaService.createRepartoLinea({
        anio: semana.anio,
        semana: semana.semana,
        destino,
        modo,
        valor: numero,
        observaciones: observaciones.trim() || undefined,
      });
      setValor('');
      setObservaciones('');
      await Promise.all([loadLineas(), onChanged()]);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo guardar la línea',
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    setError(null);

    try {
      await cajaService.deleteRepartoLinea(id);
      await Promise.all([loadLineas(), onChanged()]);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo eliminar la línea',
      );
    } finally {
      setDeletingId(null);
    }
  }

  if (!show) {
    return null;
  }

  return (
    <>
      <div className="modal fade show d-block" tabIndex={-1} role="dialog">
        <div className="modal-dialog modal-lg">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">{labelRepartoDestino(destino)}</h5>
              <button
                type="button"
                className="btn-close"
                onClick={onClose}
                disabled={saving || Boolean(deletingId)}
                aria-label="Cerrar"
              />
            </div>

            <div className="modal-body">
              {resumen ? (
                <div className="row g-3 mb-4">
                  <div className="col-md-4">
                    <div className="small text-muted">
                      {indicadorLabel('Ganancia bruta semana', 'sin')}
                    </div>
                    <div className="fw-medium">
                      {formatMoneda(resumen.gananciaBruta)}
                    </div>
                  </div>
                  <div className="col-md-4">
                    <div className="small text-muted">
                      {indicadorLabel('Ya repartido (semana)', 'sin')}
                    </div>
                    <div className="fw-medium">
                      {formatMoneda(resumen.montoRepartido)}
                    </div>
                  </div>
                  <div className="col-md-4">
                    <div className="small text-muted">
                      {indicadorLabel('Disponible', 'sin')}
                    </div>
                    <div className="fw-medium text-primary">
                      {formatMoneda(resumen.montoDisponible)}
                    </div>
                  </div>
                </div>
              ) : null}

              {error ? (
                <div className="alert alert-danger" role="alert">
                  {error}
                </div>
              ) : null}

              {loading ? (
                <div className="text-center py-4">
                  <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Cargando...</span>
                  </div>
                </div>
              ) : (
                <div className="table-responsive mb-4">
                  <table className="table table-sm align-middle mb-0">
                    <thead>
                      <tr>
                        <th>Fecha</th>
                        <th>Modo</th>
                        <th>Valor</th>
                        <th className="text-end">{indicadorLabel('Monto', 'sin')}</th>
                        <th>Obs.</th>
                        {canEdit ? <th className="text-end">Acciones</th> : null}
                      </tr>
                    </thead>
                    <tbody>
                      {lineas.length === 0 ? (
                        <tr>
                          <td
                            colSpan={canEdit ? 6 : 5}
                            className="text-muted text-center py-3"
                          >
                            Sin líneas de reparto en esta semana.
                          </td>
                        </tr>
                      ) : (
                        lineas.map((linea) => (
                          <tr key={linea.id}>
                            <td>{formatFecha(linea.createdAt)}</td>
                            <td>{labelRepartoModo(linea.modo)}</td>
                            <td>
                              {linea.modo === 'PORCENTAJE'
                                ? `${linea.valor}%`
                                : formatMoneda(linea.valor)}
                            </td>
                            <td className="text-end">{formatMoneda(linea.monto)}</td>
                            <td className="text-truncate" style={{ maxWidth: 160 }}>
                              {linea.observaciones ?? '—'}
                            </td>
                            {canEdit ? (
                              <td className="text-end">
                                <button
                                  type="button"
                                  className="btn btn-sm btn-outline-danger"
                                  onClick={() => void handleDelete(linea.id)}
                                  disabled={
                                    saving || deletingId === linea.id
                                  }
                                >
                                  {deletingId === linea.id ? '...' : 'Eliminar'}
                                </button>
                              </td>
                            ) : null}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {canEdit && resumen ? (
                <form onSubmit={(e) => void handleSubmit(e)}>
                  <h6 className="mb-3">Agregar línea</h6>
                  <div className="row g-3 align-items-end">
                    <div className="col-md-4">
                      <label htmlFor="reparto-modo" className="form-label">
                        Modo
                      </label>
                      <select
                        id="reparto-modo"
                        className="form-select"
                        value={modo}
                        onChange={(event) =>
                          setModo(event.target.value as RepartoModoLinea)
                        }
                        disabled={saving || loading}
                      >
                        {Object.entries(REPARTO_MODO_LABELS).map(
                          ([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ),
                        )}
                      </select>
                    </div>
                    <div className="col-md-3">
                      <label htmlFor="reparto-valor" className="form-label">
                        {modo === 'PORCENTAJE' ? 'Porcentaje' : 'Monto'}
                      </label>
                      <div className="input-group">
                        {modo === 'MONTO_FIJO' ? (
                          <span className="input-group-text">$</span>
                        ) : null}
                        <input
                          id="reparto-valor"
                          type="number"
                          min="0.01"
                          max={modo === 'PORCENTAJE' ? '100' : undefined}
                          step="0.01"
                          className="form-control"
                          value={valor}
                          onChange={(event) => setValor(event.target.value)}
                          disabled={saving || loading}
                          required
                        />
                        {modo === 'PORCENTAJE' ? (
                          <span className="input-group-text">%</span>
                        ) : null}
                      </div>
                    </div>
                    <div className="col-md-3">
                      <label className="form-label">
                        {indicadorLabel('Monto calculado', 'sin')}
                      </label>
                      <input
                        type="text"
                        className={`form-control ${excedeDisponible ? 'is-invalid' : ''}`}
                        value={montoPreview > 0 ? formatMoneda(montoPreview) : '—'}
                        disabled
                        readOnly
                      />
                      {excedeDisponible ? (
                        <div className="invalid-feedback d-block">
                          Supera lo disponible ({formatMoneda(disponible)})
                        </div>
                      ) : null}
                    </div>
                    <div className="col-md-2">
                      <button
                        type="submit"
                        className="btn btn-primary w-100"
                        disabled={
                          saving ||
                          loading ||
                          excedeDisponible ||
                          montoPreview <= 0
                        }
                      >
                        {saving ? 'Guardando...' : 'Agregar'}
                      </button>
                    </div>
                    <div className="col-12">
                      <label htmlFor="reparto-obs" className="form-label">
                        Observaciones
                      </label>
                      <input
                        id="reparto-obs"
                        type="text"
                        className="form-control"
                        value={observaciones}
                        onChange={(event) => setObservaciones(event.target.value)}
                        disabled={saving || loading}
                      />
                    </div>
                  </div>
                </form>
              ) : null}
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={onClose}
                disabled={saving || Boolean(deletingId)}
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="modal-backdrop fade show" />
    </>
  );
}
