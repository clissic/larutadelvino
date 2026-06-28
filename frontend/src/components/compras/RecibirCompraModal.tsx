import { useEffect, useState } from 'react';
import type {
  Compra,
  CompraDiferenciaPayload,
  MotivoCompraDiferencia,
} from '../../types/compra';
import { MOTIVO_DIFERENCIA_OPTIONS } from '../../types/compra';
import { parseCantidadEntera, sanitizeCantidadEntera } from '../../utils/cantidad';

interface DiferenciaRow {
  key: string;
  productoId: string;
  cantidad: string;
  motivo: MotivoCompraDiferencia;
  observaciones: string;
}

interface RecibirCompraModalProps {
  show: boolean;
  compra: Compra;
  submitting: boolean;
  onClose: () => void;
  onConfirm: (payload: {
    fechaRecepcion: string;
    diferencias: CompraDiferenciaPayload[];
  }) => void;
}

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function emptyDiferencia(productoId: string): DiferenciaRow {
  return {
    key: crypto.randomUUID(),
    productoId,
    cantidad: '1',
    motivo: 'FALTANTE',
    observaciones: '',
  };
}

export function RecibirCompraModal({
  show,
  compra,
  submitting,
  onClose,
  onConfirm,
}: RecibirCompraModalProps) {
  const productosPedido = compra.detalles.filter(
    (detalle) => detalle.tipoLinea === 'MERCADERIA' || !detalle.tipoLinea,
  );
  const [fechaRecepcion, setFechaRecepcion] = useState(todayIsoDate());
  const [diferencias, setDiferencias] = useState<DiferenciaRow[]>([]);

  useEffect(() => {
    if (show) {
      setFechaRecepcion(todayIsoDate());
      setDiferencias([]);
    }
  }, [show]);

  if (!show) {
    return null;
  }

  function addDiferencia() {
    const productoId = productosPedido[0]?.productoId ?? '';
    setDiferencias((current) => [...current, emptyDiferencia(productoId)]);
  }

  function updateDiferencia(key: string, patch: Partial<DiferenciaRow>) {
    setDiferencias((current) =>
      current.map((row) => (row.key === key ? { ...row, ...patch } : row)),
    );
  }

  function removeDiferencia(key: string) {
    setDiferencias((current) => current.filter((row) => row.key !== key));
  }

  function handleSubmit() {
    const payloadDiferencias: CompraDiferenciaPayload[] = diferencias.map(
      (row) => ({
        productoId: row.productoId,
        cantidad: parseCantidadEntera(row.cantidad),
        motivo: row.motivo,
        observaciones: row.observaciones.trim() || undefined,
      }),
    );

    onConfirm({
      fechaRecepcion,
      diferencias: payloadDiferencias,
    });
  }

  return (
    <>
      <div className="modal fade show d-block" tabIndex={-1} role="dialog">
        <div className="modal-dialog modal-lg modal-dialog-scrollable">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Recibir compra {compra.numero}</h5>
              <button
                type="button"
                className="btn-close"
                onClick={onClose}
                disabled={submitting}
                aria-label="Cerrar"
              />
            </div>

            <div className="modal-body">
              <p className="text-muted small">
                Confirmá la llegada de la mercadería al depósito. Si hubo
                diferencias respecto al pedido, registrálas abajo para su
                seguimiento.
              </p>

              <div className="mb-4">
                <label htmlFor="fecha-recepcion" className="form-label">
                  Fecha de recepción
                </label>
                <input
                  id="fecha-recepcion"
                  type="date"
                  className="form-control"
                  value={fechaRecepcion}
                  onChange={(event) => setFechaRecepcion(event.target.value)}
                  disabled={submitting}
                  required
                />
              </div>

              <div className="d-flex justify-content-between align-items-center mb-2">
                <h6 className="text-uppercase text-muted small fw-semibold mb-0">
                  Diferencias
                </h6>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-primary"
                  onClick={addDiferencia}
                  disabled={submitting || productosPedido.length === 0}
                >
                  <i className="bi bi-plus-lg me-1" />
                  Agregar diferencia
                </button>
              </div>

              {diferencias.length === 0 ? (
                <p className="text-muted small mb-0">
                  Si el pedido llegó completo y sin roturas, podés confirmar sin
                  agregar diferencias.
                </p>
              ) : (
                <div className="card border-0 app-data-table-card">
                  <div className="table-responsive">
                    <table className="table table-sm align-middle mb-0">
                      <thead>
                        <tr>
                          <th>Producto</th>
                          <th style={{ width: 100 }}>Cantidad</th>
                          <th style={{ width: 140 }}>Motivo</th>
                          <th>Observaciones</th>
                          <th style={{ width: 48 }} />
                        </tr>
                      </thead>
                      <tbody>
                        {diferencias.map((row) => (
                          <tr key={row.key}>
                            <td>
                              <select
                                className="form-select form-select-sm"
                                value={row.productoId}
                                onChange={(event) =>
                                  updateDiferencia(row.key, {
                                    productoId: event.target.value,
                                  })
                                }
                                disabled={submitting}
                              >
                                {productosPedido.map((detalle) => (
                                  <option
                                    key={detalle.productoId}
                                    value={detalle.productoId}
                                  >
                                    {detalle.productoCodigo} —{' '}
                                    {detalle.productoNombre}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td>
                              <input
                                type="number"
                                min="1"
                                step="1"
                                className="form-control form-control-sm"
                                value={row.cantidad}
                                onChange={(event) =>
                                  updateDiferencia(row.key, {
                                    cantidad: sanitizeCantidadEntera(
                                      event.target.value,
                                    ),
                                  })
                                }
                                disabled={submitting}
                              />
                            </td>
                            <td>
                              <select
                                className="form-select form-select-sm"
                                value={row.motivo}
                                onChange={(event) =>
                                  updateDiferencia(row.key, {
                                    motivo: event.target
                                      .value as MotivoCompraDiferencia,
                                  })
                                }
                                disabled={submitting}
                              >
                                {MOTIVO_DIFERENCIA_OPTIONS.map((option) => (
                                  <option key={option.value} value={option.value}>
                                    {option.label}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td>
                              <input
                                type="text"
                                className="form-control form-control-sm"
                                value={row.observaciones}
                                onChange={(event) =>
                                  updateDiferencia(row.key, {
                                    observaciones: event.target.value,
                                  })
                                }
                                disabled={submitting}
                                placeholder="Opcional"
                              />
                            </td>
                            <td>
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-danger"
                                onClick={() => removeDiferencia(row.key)}
                                disabled={submitting}
                                title="Quitar"
                              >
                                <i className="bi bi-trash" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onClose}
                disabled={submitting}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn-success"
                onClick={handleSubmit}
                disabled={submitting}
              >
                {submitting ? 'Registrando...' : 'Confirmar recepción'}
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="modal-backdrop fade show" />
    </>
  );
}
