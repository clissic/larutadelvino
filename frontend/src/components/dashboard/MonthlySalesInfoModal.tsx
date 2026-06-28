import {
  formatCantidad,
  formatMoneda,
  type PeriodComparison,
} from '../../types/dashboard';
import { indicadorLabel } from '../../utils/indicador-iva';

interface MonthlySalesInfoModalProps {
  show: boolean;
  salesTotal: number;
  ordersCount: number;
  averageTicket: number;
  periodComparison: PeriodComparison;
  onClose: () => void;
}

export function MonthlySalesInfoModal({
  show,
  salesTotal,
  ordersCount,
  averageTicket,
  periodComparison,
  onClose,
}: MonthlySalesInfoModalProps) {
  if (!show) {
    return null;
  }

  return (
    <>
      <div className="modal fade show d-block" tabIndex={-1} role="dialog">
        <div className="modal-dialog modal-lg modal-dialog-scrollable">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Ventas del mes</h5>
              <button
                type="button"
                className="btn-close"
                onClick={onClose}
                aria-label="Cerrar"
              />
            </div>

            <div className="modal-body">
              <div className="d-flex flex-wrap align-items-center gap-2 mb-4">
                <span className="fs-4 fw-semibold mb-0">
                  {formatMoneda(salesTotal)}
                </span>
              </div>

              <section className="mb-4">
                <h6 className="text-uppercase text-muted small fw-semibold mb-2">
                  Qué mide este indicador
                </h6>
                <p className="mb-0">
                  Es el <strong>total facturado (c/IVA)</strong> en el período
                  seleccionado. Suma el monto final de cada venta confirmada,
                  despachada o entregada, incluyendo descuentos aplicados en la
                  cabecera del comprobante.
                </p>
              </section>

              <section className="mb-4">
                <h6 className="text-uppercase text-muted small fw-semibold mb-2">
                  Cómo se calcula el ticket promedio
                </h6>
                <p className="mb-3">
                  El ticket promedio indica cuánto factura, en promedio, cada venta
                  del mes. Se obtiene dividiendo el total vendido entre la cantidad
                  de ventas del período.
                </p>
                <div className="card border-0 app-data-table-card mb-3">
                  <div className="card-body py-3">
                    <p className="font-monospace small mb-2">
                      Ventas del mes = Σ total de ventas del período
                    </p>
                    <p className="font-monospace small mb-0">
                      Ticket promedio = Ventas del mes ÷ Cantidad de ventas
                    </p>
                  </div>
                </div>
                <ul className="text-muted small mb-0 ps-3">
                  <li>
                    Solo entran ventas en estado confirmada, despachada o entregada.
                  </li>
                  <li>
                    Si no hubo ventas en el mes, el ticket promedio se muestra en
                    cero.
                  </li>
                  <li>
                    La variación porcentual compara el total del mes con el mes
                    anterior.
                  </li>
                </ul>
              </section>

              <section>
                <h6 className="text-uppercase text-muted small fw-semibold mb-2">
                  Valores del período actual
                </h6>
                <div className="card border-0 app-data-table-card">
                  <div className="card-body py-3">
                    <dl className="row mb-0 small">
                      <dt className="col-sm-5">
                        {indicadorLabel('Total vendido', 'con')}
                      </dt>
                      <dd className="col-sm-7 text-end fw-medium">
                        {formatMoneda(salesTotal)}
                      </dd>
                      <dt className="col-sm-5">Cantidad de ventas</dt>
                      <dd className="col-sm-7 text-end">
                        {formatCantidad(ordersCount)}
                      </dd>
                      <dt className="col-sm-5">
                        {indicadorLabel('Ticket promedio', 'con')}
                      </dt>
                      <dd className="col-sm-7 text-end fw-medium">
                        {formatMoneda(averageTicket)}
                      </dd>
                      {periodComparison.salesChangePercent !== null ? (
                        <>
                          <dt className="col-sm-5">Variación vs mes anterior</dt>
                          <dd className="col-sm-7 text-end">
                            {periodComparison.salesChangePercent > 0 ? '+' : ''}
                            {periodComparison.salesChangePercent.toFixed(1)}%
                          </dd>
                        </>
                      ) : null}
                    </dl>
                  </div>
                </div>
              </section>
            </div>

            <div className="modal-footer">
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
