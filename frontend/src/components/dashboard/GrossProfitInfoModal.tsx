import {
  formatMoneda,
  type PeriodComparison,
} from '../../types/dashboard';
import { indicadorLabel } from '../../utils/indicador-iva';

interface GrossProfitInfoModalProps {
  show: boolean;
  merchandiseNetSales: number;
  grossProfit: number;
  costOfGoodsSold: number;
  periodComparison: PeriodComparison;
  onClose: () => void;
}

export function GrossProfitInfoModal({
  show,
  merchandiseNetSales,
  grossProfit,
  costOfGoodsSold,
  periodComparison,
  onClose,
}: GrossProfitInfoModalProps) {
  if (!show) {
    return null;
  }

  return (
    <>
      <div className="modal fade show d-block" tabIndex={-1} role="dialog">
        <div className="modal-dialog modal-lg modal-dialog-scrollable">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Ganancia bruta del mes</h5>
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
                  {formatMoneda(grossProfit)}
                </span>
              </div>

              <section className="mb-4">
                <h6 className="text-uppercase text-muted small fw-semibold mb-2">
                  Qué mide este indicador
                </h6>
                <p className="mb-0">
                  La <strong>ganancia bruta</strong> (s/IVA) es la diferencia entre lo
                  facturado en mercadería sin IVA y el{' '}
                  <strong>costo de los productos vendidos (CPV)</strong>. Mide cuánto
                  queda después de cubrir el costo de la mercadería, antes de gastos
                  operativos, sueldos o impuestos.
                </p>
              </section>

              <section className="mb-4">
                <h6 className="text-uppercase text-muted small fw-semibold mb-2">
                  Cómo se calcula
                </h6>
                <div className="card border-0 app-data-table-card mb-3">
                  <div className="card-body py-3">
                    <p className="font-monospace small mb-0">
                      Ganancia bruta = Ventas netas de mercadería − CPV
                    </p>
                    <p className="font-monospace small mb-0 mt-2">
                      CPV = Σ [ cantidad vendida × costo promedio al momento de la
                      venta ]
                    </p>
                  </div>
                </div>
              </section>

              <section className="mb-4">
                <h6 className="text-uppercase text-muted small fw-semibold mb-2">
                  Qué es el CPV
                </h6>
                <p className="mb-3">
                  El <strong>costo de productos vendidos (CPV)</strong> estima
                  cuánto costó la mercadería que salió en las ventas del período.
                  Para cada línea vendida se multiplica la cantidad por el{' '}
                  <strong>costo promedio ponderado</strong> vigente a la fecha de
                  esa venta.
                </p>
                <ul className="text-muted small mb-0 ps-3">
                  <li>
                    El costo promedio se arma con las compras recibidas hasta la
                    fecha de cada venta.
                  </li>
                  <li>
                    Si un producto no tenía compras previas, se usa el precio de
                    compra del catálogo como referencia.
                  </li>
                  <li>
                    Solo se consideran líneas de mercadería; envases vendidos, IVA y
                    el total facturado no entran en la base del margen.
                  </li>
                  <li>
                    Los descuentos y créditos de cabecera se prorratean sobre la
                    mercadería; el CPV se calcula sobre las cantidades vendidas al
                    costo unitario.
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
                        {indicadorLabel('Ventas netas de mercadería', 'sin')}
                      </dt>
                      <dd className="col-sm-7 text-end">
                        {formatMoneda(merchandiseNetSales)}
                      </dd>
                      <dt className="col-sm-5">{indicadorLabel('CPV', 'sin')}</dt>
                      <dd className="col-sm-7 text-end">{formatMoneda(costOfGoodsSold)}</dd>
                      <dt className="col-sm-5">
                        {indicadorLabel('Ganancia bruta', 'sin')}
                      </dt>
                      <dd className="col-sm-7 text-end fw-medium">
                        {formatMoneda(grossProfit)}
                      </dd>
                      {periodComparison.profitChangePercent !== null ? (
                        <>
                          <dt className="col-sm-5">Variación vs mes anterior</dt>
                          <dd className="col-sm-7 text-end">
                            {periodComparison.profitChangePercent > 0 ? '+' : ''}
                            {periodComparison.profitChangePercent.toFixed(1)}%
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
