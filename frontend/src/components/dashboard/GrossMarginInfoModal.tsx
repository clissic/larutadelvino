import {
  formatMoneda,
  formatPorcentaje,
  type PeriodComparison,
} from '../../types/dashboard';
import { indicadorLabel } from '../../utils/indicador-iva';


interface GrossMarginInfoModalProps {
  show: boolean;
  merchandiseNetSales: number;
  grossProfit: number;
  costOfGoodsSold: number;
  grossMarginPercent: number;
  periodComparison: PeriodComparison;
  onClose: () => void;
}

export function GrossMarginInfoModal({
  show,
  merchandiseNetSales,
  grossProfit,
  costOfGoodsSold,
  grossMarginPercent,
  periodComparison,
  onClose,
}: GrossMarginInfoModalProps) {
  if (!show) {
    return null;
  }

  return (
    <>
      <div className="modal fade show d-block" tabIndex={-1} role="dialog">
        <div className="modal-dialog modal-lg modal-dialog-scrollable">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Margen bruto del mes</h5>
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
                  {formatPorcentaje(grossMarginPercent)}
                </span>
              </div>

              <section className="mb-4">
                <h6 className="text-uppercase text-muted small fw-semibold mb-2">
                  Qué mide este indicador
                </h6>
                <p className="mb-0">
                  El <strong>margen bruto %</strong> expresa qué proporción de las
                  ventas netas de mercadería queda como ganancia después de
                  descontar el costo de los productos vendidos (CPV). A diferencia
                  de la relación compra–venta del catálogo, este margen se calcula
                  con las ventas y costos reales del mes.
                </p>
              </section>

              <section className="mb-4">
                <h6 className="text-uppercase text-muted small fw-semibold mb-2">
                  Cómo se calcula
                </h6>
                <div className="card border-0 app-data-table-card mb-0">
                  <div className="card-body py-3">
                    <p className="font-monospace small mb-2">
                      Margen bruto % = (Ganancia bruta ÷ Ventas netas de mercadería) × 100
                    </p>
                    <p className="font-monospace small mb-0">
                      Ganancia bruta = Ventas netas de mercadería − CPV
                    </p>
                  </div>
                </div>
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
                      <dd className="col-sm-7 text-end">
                        {formatMoneda(costOfGoodsSold)}
                      </dd>
                      <dt className="col-sm-5">
                        {indicadorLabel('Ganancia bruta', 'sin')}
                      </dt>
                      <dd className="col-sm-7 text-end">
                        {formatMoneda(grossProfit)}
                      </dd>
                      <dt className="col-sm-5">Margen bruto</dt>
                      <dd className="col-sm-7 text-end fw-medium">
                        {formatPorcentaje(grossMarginPercent)}
                      </dd>
                      {periodComparison.profitChangePercent !== null ? (
                        <>
                          <dt className="col-sm-5">
                            Variación ganancia vs mes anterior
                          </dt>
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
