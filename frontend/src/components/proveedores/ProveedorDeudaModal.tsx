import { Link } from 'react-router-dom';
import type {
  MesDisponibleCuentaCorriente,
  ProveedorCuentaCorriente,
} from '../../services/proveedores.service';
import { formatFecha, formatMoneda } from '../../types/compra';

interface ProveedorDeudaModalProps {
  show: boolean;
  loading: boolean;
  error: string | null;
  data: ProveedorCuentaCorriente | null;
  meses: MesDisponibleCuentaCorriente[];
  mesSeleccionado: { mes: number; anio: number } | null;
  canEdit: boolean;
  registrandoPago: boolean;
  onClose: () => void;
  onMesChange: (mes: number, anio: number) => void;
  onRegistrarPago: () => void;
}

function formatSaldoCuenta(saldo: number): { texto: string; clase: string } {
  if (saldo > 0) {
    return { texto: formatMoneda(saldo), clase: 'text-danger' };
  }

  if (saldo < 0) {
    return {
      texto: `${formatMoneda(Math.abs(saldo))} a favor`,
      clase: 'text-success',
    };
  }

  return { texto: formatMoneda(0), clase: 'text-muted' };
}

export function ProveedorDeudaModal({
  show,
  loading,
  error,
  data,
  meses,
  mesSeleccionado,
  canEdit,
  registrandoPago,
  onClose,
  onMesChange,
  onRegistrarPago,
}: ProveedorDeudaModalProps) {
  if (!show) {
    return null;
  }

  const saldoResumen = data ? formatSaldoCuenta(data.saldoActual) : null;

  return (
    <>
      <div className="modal fade show d-block" tabIndex={-1} role="dialog">
        <div className="modal-dialog modal-lg modal-dialog-scrollable">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">
                Cuenta corriente
                {data ? ` — ${data.proveedorNombre}` : ''}
              </h5>
              <button
                type="button"
                className="btn-close"
                onClick={onClose}
                aria-label="Cerrar"
              />
            </div>

            <div className="modal-body">
              {meses.length > 0 && mesSeleccionado ? (
                <div className="mb-3">
                  <label htmlFor="mes-cuenta-corriente" className="form-label">
                    Período
                  </label>
                  <select
                    id="mes-cuenta-corriente"
                    className="form-select"
                    value={`${mesSeleccionado.anio}-${mesSeleccionado.mes}`}
                    onChange={(event) => {
                      const [anio, mes] = event.target.value
                        .split('-')
                        .map(Number);
                      onMesChange(mes, anio);
                    }}
                    disabled={loading || registrandoPago}
                  >
                    {meses.map((mes) => (
                      <option
                        key={`${mes.anio}-${mes.mes}`}
                        value={`${mes.anio}-${mes.mes}`}
                      >
                        {mes.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              {loading ? (
                <div className="text-center py-4">
                  <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Cargando...</span>
                  </div>
                </div>
              ) : error ? (
                <div className="alert alert-danger mb-0" role="alert">
                  {error}
                </div>
              ) : data ? (
                <>
                  <div className="d-flex flex-wrap align-items-center gap-2 mb-4">
                    <div>
                      <div className="text-muted small">Saldo actual</div>
                      <span className={`fs-4 fw-semibold mb-0 ${saldoResumen?.clase ?? ''}`}>
                        {saldoResumen?.texto}
                      </span>
                    </div>
                    {data.montoAdeudado > 0 ? (
                      <span className="badge text-bg-danger">
                        Adeudado {formatMoneda(data.montoAdeudado)}
                      </span>
                    ) : data.saldoActual < 0 ? (
                      <span className="badge text-bg-success">
                        Saldo a favor
                      </span>
                    ) : (
                      <span className="badge text-bg-secondary">Al día</span>
                    )}
                  </div>

                  {data.movimientos.length === 0 ? (
                    <p className="text-muted mb-0">
                      No hay movimientos en este período.
                    </p>
                  ) : (
                    <div className="card border-0 app-data-table-card">
                      <div className="table-responsive">
                        <table className="table table-sm align-middle mb-0">
                          <thead>
                            <tr>
                              <th>Fecha</th>
                              <th>Concepto</th>
                              <th className="text-end">Debe</th>
                              <th className="text-end">Haber</th>
                              <th className="text-end">Saldo</th>
                            </tr>
                          </thead>
                          <tbody>
                            {data.movimientos.map((movimiento) => {
                              const saldo = formatSaldoCuenta(movimiento.saldo);

                              return (
                                <tr key={movimiento.id}>
                                  <td>{formatFecha(movimiento.fecha)}</td>
                                  <td>
                                    {movimiento.tipo === 'COMPRA' &&
                                    movimiento.referenciaId ? (
                                      <Link
                                        to={`/compras/${movimiento.referenciaId}`}
                                        onClick={onClose}
                                      >
                                        {movimiento.descripcion}
                                      </Link>
                                    ) : (
                                      movimiento.descripcion
                                    )}
                                  </td>
                                  <td className="text-end">
                                    {movimiento.debe > 0
                                      ? formatMoneda(movimiento.debe)
                                      : '—'}
                                  </td>
                                  <td className="text-end">
                                    {movimiento.haber > 0
                                      ? formatMoneda(movimiento.haber)
                                      : '—'}
                                  </td>
                                  <td
                                    className={`text-end fw-medium ${saldo.clase}`}
                                  >
                                    {saldo.texto}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </>
              ) : null}
            </div>

            <div className="modal-footer">
              {canEdit && data ? (
                <button
                  type="button"
                  className="btn btn-primary me-auto"
                  onClick={onRegistrarPago}
                  disabled={loading || registrandoPago}
                >
                  Registrar pago
                </button>
              ) : null}
              <button type="button" className="btn btn-secondary" onClick={onClose}>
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
