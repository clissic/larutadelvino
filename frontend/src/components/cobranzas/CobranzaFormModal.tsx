import { type FormEvent, useEffect, useMemo, useState } from 'react';
import type { ClienteDeuda, CobranzaPayload, MedioPago } from '../../types/cobranza';
import {
  MEDIO_PAGO_OPTIONS,
  formatMoneda,
  formatFecha,
} from '../../types/cobranza';

interface AplicacionForm {
  ventaId: string;
  selected: boolean;
  monto: string;
}

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

interface CobranzaFormModalProps {
  show: boolean;
  clienteId: string;
  deuda: ClienteDeuda | null;
  saving?: boolean;
  onClose: () => void;
  onSubmit: (payload: CobranzaPayload) => Promise<void>;
}

export function CobranzaFormModal({
  show,
  clienteId,
  deuda,
  saving = false,
  onClose,
  onSubmit,
}: CobranzaFormModalProps) {
  const [fecha, setFecha] = useState(todayIsoDate());
  const [fechaCobroCheque, setFechaCobroCheque] = useState(todayIsoDate());
  const [medioPago, setMedioPago] = useState<MedioPago>('EFECTIVO');
  const [observaciones, setObservaciones] = useState('');
  const [aplicaciones, setAplicaciones] = useState<AplicacionForm[]>([]);

  useEffect(() => {
    if (show && deuda) {
      const hoy = todayIsoDate();
      setFecha(hoy);
      setFechaCobroCheque(hoy);
      setMedioPago('EFECTIVO');
      setObservaciones('');
      setAplicaciones(
        deuda.ventasPendientes.map((venta) => ({
          ventaId: venta.id,
          selected: false,
          monto: String(venta.saldoPendiente),
        })),
      );
    }
  }, [show, deuda]);

  const montoTotal = useMemo(() => {
    return aplicaciones.reduce((acc, item) => {
      if (!item.selected) {
        return acc;
      }
      return acc + (Number(item.monto) || 0);
    }, 0);
  }, [aplicaciones]);

  function toggleVenta(ventaId: string, selected: boolean) {
    setAplicaciones((current) =>
      current.map((item) =>
        item.ventaId === ventaId ? { ...item, selected } : item,
      ),
    );
  }

  function updateMonto(ventaId: string, monto: string) {
    setAplicaciones((current) =>
      current.map((item) =>
        item.ventaId === ventaId ? { ...item, monto, selected: true } : item,
      ),
    );
  }

  function seleccionarTodo() {
    setAplicaciones((current) =>
      current.map((item) => {
        const venta = deuda?.ventasPendientes.find((v) => v.id === item.ventaId);
        return {
          ...item,
          selected: true,
          monto: String(venta?.saldoPendiente ?? item.monto),
        };
      }),
    );
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    const seleccionadas = aplicaciones.filter(
      (item) => item.selected && Number(item.monto) > 0,
    );

    if (medioPago === 'CHEQUE' && !fechaCobroCheque) {
      return;
    }

    try {
      await onSubmit({
        clienteId,
        fecha,
        montoTotal,
        medioPago,
        fechaCobroCheque: medioPago === 'CHEQUE' ? fechaCobroCheque : undefined,
        observaciones: observaciones.trim() || undefined,
        aplicaciones: seleccionadas.map((item) => ({
          ventaId: item.ventaId,
          montoAplicado: Number(item.monto),
        })),
      });
    } catch {
      // El error se muestra en la página principal
    }
  }

  if (!show) {
    return null;
  }

  return (
    <>
      <div className="modal fade show d-block" tabIndex={-1} role="dialog">
        <div className="modal-dialog modal-lg modal-dialog-scrollable">
        <div className="modal-content">
          <form onSubmit={(e) => void handleSubmit(e)}>
            <div className="modal-header">
              <h5 className="modal-title">Registrar cobro</h5>
              <button
                type="button"
                className="btn-close"
                onClick={onClose}
                disabled={saving}
                aria-label="Cerrar"
              />
            </div>

            <div className="modal-body">
              {deuda ? (
                <p className="text-muted mb-3">
                  Cliente: <strong>{deuda.razonSocial}</strong> — Saldo:{' '}
                  <strong className="text-danger">
                    {formatMoneda(deuda.saldoCuentaCorriente)}
                  </strong>
                </p>
              ) : null}

              <div className="row g-3 mb-4">
                <div className="col-md-4">
                  <label htmlFor="cobranza-fecha" className="form-label">
                    Fecha
                  </label>
                  <input
                    id="cobranza-fecha"
                    type="date"
                    className="form-control"
                    value={fecha}
                    onChange={(e) => setFecha(e.target.value)}
                    required
                    disabled={saving}
                  />
                </div>

                <div className="col-md-4">
                  <label htmlFor="cobranza-medio" className="form-label">
                    Medio de pago
                  </label>
                  <select
                    id="cobranza-medio"
                    className="form-select"
                    value={medioPago}
                    onChange={(e) => setMedioPago(e.target.value as MedioPago)}
                    required
                    disabled={saving}
                  >
                    {MEDIO_PAGO_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-4">
                  <label className="form-label">Monto total</label>
                  <div className="form-control bg-body-secondary text-body fw-semibold">
                    {formatMoneda(montoTotal)}
                  </div>
                </div>

                {medioPago === 'CHEQUE' ? (
                  <div className="col-md-4">
                    <label htmlFor="cobranza-fecha-cobro-cheque" className="form-label">
                      Fecha de cobro del cheque
                    </label>
                    <input
                      id="cobranza-fecha-cobro-cheque"
                      type="date"
                      className="form-control"
                      value={fechaCobroCheque}
                      onChange={(e) => setFechaCobroCheque(e.target.value)}
                      required
                      disabled={saving}
                    />
                    <div className="form-text">
                      Fecha en la que se acreditará el cheque para los indicadores de
                      caja.
                    </div>
                  </div>
                ) : null}

                <div className="col-12">
                  <label htmlFor="cobranza-obs" className="form-label">
                    Observaciones
                  </label>
                  <input
                    id="cobranza-obs"
                    className="form-control"
                    value={observaciones}
                    onChange={(e) => setObservaciones(e.target.value)}
                    disabled={saving}
                  />
                </div>
              </div>

              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="fw-semibold text-body">Aplicar a ventas</span>
                {aplicaciones.length > 0 ? (
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary"
                    onClick={seleccionarTodo}
                    disabled={saving}
                  >
                    Seleccionar todo
                  </button>
                ) : null}
              </div>

              {aplicaciones.length === 0 ? (
                <p className="text-muted">No hay ventas pendientes para cobrar.</p>
              ) : (
                <div className="card border-0 app-data-table-card">
                  <div className="table-responsive">
                  <table className="table table-sm align-middle mb-0 text-body">
                    <thead>
                      <tr>
                        <th style={{ width: 40 }} />
                        <th>Venta</th>
                        <th>Fecha</th>
                        <th className="text-end">Pendiente</th>
                        <th style={{ width: 140 }}>Monto a aplicar</th>
                      </tr>
                    </thead>
                    <tbody>
                      {aplicaciones.map((item) => {
                        const venta = deuda?.ventasPendientes.find(
                          (v) => v.id === item.ventaId,
                        );

                        if (!venta) {
                          return null;
                        }

                        return (
                          <tr key={item.ventaId}>
                            <td>
                              <input
                                type="checkbox"
                                className="form-check-input"
                                checked={item.selected}
                                onChange={(e) =>
                                  toggleVenta(item.ventaId, e.target.checked)
                                }
                                disabled={saving}
                              />
                            </td>
                            <td>{venta.numero}</td>
                            <td>{formatFecha(venta.fecha)}</td>
                            <td className="text-end">
                              {formatMoneda(venta.saldoPendiente)}
                            </td>
                            <td>
                              <input
                                type="number"
                                min="0.01"
                                step="0.01"
                                max={venta.saldoPendiente}
                                className="form-control form-control-sm"
                                value={item.monto}
                                onChange={(e) =>
                                  updateMonto(item.ventaId, e.target.value)
                                }
                                disabled={saving || !item.selected}
                                required={item.selected}
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={onClose}
                disabled={saving}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={
                  saving || montoTotal <= 0 || aplicaciones.length === 0
                }
              >
                {saving ? 'Registrando...' : 'Registrar cobro'}
              </button>
            </div>
          </form>
        </div>
      </div>
      </div>
      <div className="modal-backdrop fade show" />
    </>
  );
}
