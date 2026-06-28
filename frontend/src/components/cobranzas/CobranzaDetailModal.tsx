import type { Cobranza } from '../../types/cobranza';
import {
  formatFecha,
  formatMoneda,
  labelMedioPago,
} from '../../types/cobranza';

interface CobranzaDetailModalProps {
  show: boolean;
  cobranza: Cobranza | null;
  onClose: () => void;
}

export function CobranzaDetailModal({
  show,
  cobranza,
  onClose,
}: CobranzaDetailModalProps) {
  if (!show || !cobranza) {
    return null;
  }

  return (
    <>
      <div className="modal fade show d-block" tabIndex={-1} role="dialog">
        <div className="modal-dialog modal-lg">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Recibo {cobranza.numeroRecibo}</h5>
              <button
                type="button"
                className="btn-close"
                onClick={onClose}
                aria-label="Cerrar"
              />
            </div>

            <div className="modal-body">
              <div className="row g-3 mb-4">
                <div className="col-md-6">
                  <div className="text-muted small">Cliente</div>
                  <div>
                    {cobranza.clienteCodigo} — {cobranza.clienteNombre}
                  </div>
                </div>
                <div className="col-md-3">
                  <div className="text-muted small">Fecha</div>
                  <div>{formatFecha(cobranza.fecha)}</div>
                </div>
                <div className="col-md-3">
                  <div className="text-muted small">Medio de pago</div>
                  <div>{labelMedioPago(cobranza.medioPago)}</div>
                </div>
                {cobranza.medioPago === 'CHEQUE' && cobranza.fechaCobroCheque ? (
                  <div className="col-md-3">
                    <div className="text-muted small">Fecha cobro cheque</div>
                    <div>{formatFecha(cobranza.fechaCobroCheque)}</div>
                  </div>
                ) : null}
                <div className="col-md-6">
                  <div className="text-muted small">Monto total</div>
                  <div className="fs-5 fw-semibold">
                    {formatMoneda(cobranza.montoTotal)}
                  </div>
                </div>
                {cobranza.observaciones ? (
                  <div className="col-12">
                    <div className="text-muted small">Observaciones</div>
                    <div>{cobranza.observaciones}</div>
                  </div>
                ) : null}
              </div>

              <h6 className="fw-semibold mb-2">Aplicaciones</h6>
              <div className="card border-0 app-data-table-card">
                <div className="table-responsive">
                  <table className="table table-sm align-middle mb-0">
                    <thead>
                      <tr>
                        <th>Venta</th>
                        <th>Fecha</th>
                        <th className="text-end">Total venta</th>
                        <th className="text-end">Monto aplicado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cobranza.aplicaciones.map((aplicacion) => (
                        <tr key={aplicacion.id}>
                          <td>{aplicacion.ventaNumero}</td>
                          <td>{formatFecha(aplicacion.ventaFecha)}</td>
                          <td className="text-end">
                            {formatMoneda(aplicacion.ventaTotal)}
                          </td>
                          <td className="text-end">
                            {formatMoneda(aplicacion.montoAplicado)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onClose}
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
